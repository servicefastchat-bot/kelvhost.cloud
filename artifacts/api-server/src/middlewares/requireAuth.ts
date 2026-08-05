import { createClerkClient, getAuth } from "@clerk/express";
import type { NextFunction, Request, Response } from "express";
import { logger } from "../lib/logger";

export type AuthenticatedRequest = Request & { userId: string };

const serverClerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
  publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
});

function getAuthUserId(req: Request): string | null {
  const candidates = getClerkIdentityCandidates(req);
  return candidates.find((candidate) => /^user_[A-Za-z0-9]+$/.test(candidate)) ?? candidates[0] ?? null;
}

function getClerkUserIdForLookup(req: Request): string | null {
  const candidates = getClerkIdentityCandidates(req);
  return (
    candidates.find(
      (candidate): candidate is string =>
        typeof candidate === "string" && /^user_[A-Za-z0-9]+$/.test(candidate),
    ) ?? null
  );
}

function getClerkIdentityCandidates(req: Request): string[] {
  const auth = getAuth(req);
  return [...new Set([auth.userId, auth.sessionClaims?.sub, auth.sessionClaims?.userId])].filter(
    (candidate): candidate is string => typeof candidate === "string" && candidate.length > 0,
  );
}

export function getPrimaryEmail(user: Awaited<ReturnType<typeof serverClerkClient.users.getUser>>): string {
  const primaryEmail =
    user.primaryEmailAddress?.emailAddress ??
    user.emailAddresses.find((address) => address.id === user.primaryEmailAddressId)?.emailAddress ??
    user.emailAddresses[0]?.emailAddress;
  return primaryEmail?.trim().toLowerCase() ?? "";
}

async function findUserByEmail(email: string) {
  const result = await serverClerkClient.users.getUserList({
    emailAddress: [email],
    limit: 100,
  });
  return result.data.find((user) => getPrimaryEmail(user) === email) ?? null;
}

export async function getClerkUserForAdmin(userId: string) {
  return serverClerkClient.users.getUser(userId);
}

export async function listClerkUsersForAdmin() {
  const result = await serverClerkClient.users.getUserList({ limit: 100 });
  return result.data;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Connexion requise pour accéder à votre espace client." });
    return;
  }
  (req as AuthenticatedRequest).userId = userId;
  next();
}

export function getUserId(req: Request): string {
  return (req as AuthenticatedRequest).userId;
}

export async function getUserEmail(req: Request): Promise<string> {
  const clerkUserId = getClerkUserIdForLookup(req);
  if (!clerkUserId) {
    throw new Error("Clerk user identifier is missing or invalid.");
  }
  const user = await serverClerkClient.users.getUser(clerkUserId);
  return getPrimaryEmail(user);
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = getAuthUserId(req);
  if (!userId) {
    logger.warn(
      {
        path: req.path,
        hasAuthorization: Boolean(req.headers.authorization),
        hasCookie: Boolean(req.headers.cookie),
        host: req.headers.host,
      },
      "Clerk session missing for admin request",
    );
    res.status(401).json({ error: "Connexion requise." });
    return;
  }
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configuredEmail || configuredEmail === "admin@example.com") {
    res.status(503).json({
      error: "Le compte administrateur n'est pas configuré. Renseignez l'adresse principale du compte Clerk dans ADMIN_EMAIL.",
      code: "admin_email_not_configured",
    });
    return;
  }
  try {
    const sessionUser = await getClerkUserForAdmin(userId);
    const sessionEmailMatches = getPrimaryEmail(sessionUser) === configuredEmail;
    const sessionIdentityMatches = getClerkIdentityCandidates(req).includes(sessionUser.id);
    if (!sessionEmailMatches || !sessionIdentityMatches) {
      logger.warn(
        {
          reason: "primary_email_mismatch",
          configuredEmailPresent: true,
          adminUserFound: true,
          sessionEmailMatches,
        },
        "Admin identity rejected",
      );
      res.status(403).json({
        error: "Le compte Clerk connecté n’est pas le compte administrateur configuré.",
        code: "admin_email_mismatch",
      });
      return;
    }
    (req as AuthenticatedRequest).userId = userId;
    next();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "unknown";
    const auth = getAuth(req);
    const lookupId = getClerkUserIdForLookup(req);
    logger.error(
      {
        reason: "primary_email_lookup_failed",
        errorType: error instanceof Error ? error.name : "unknown",
        lookupIdPrefix: lookupId?.slice(0, 5) ?? null,
        lookupIdLength: lookupId?.length ?? 0,
        authUserIdPrefix: typeof auth.userId === "string" ? auth.userId.slice(0, 5) : null,
        authUserIdLength: typeof auth.userId === "string" ? auth.userId.length : 0,
        claimSubjectPrefix: typeof auth.sessionClaims?.sub === "string" ? auth.sessionClaims.sub.slice(0, 5) : null,
        claimSubjectLength: typeof auth.sessionClaims?.sub === "string" ? auth.sessionClaims.sub.length : 0,
        errorMessage: errorMessage
          .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
          .replace(/sk_(?:test|live)_[A-Za-z0-9_-]+/g, "sk_[redacted]"),
      },
      "Admin identity lookup failed",
    );
    res.status(403).json({
      error: "Impossible de vérifier l’identité Clerk du compte administrateur.",
      code: "admin_identity_lookup_failed",
    });
  }
}