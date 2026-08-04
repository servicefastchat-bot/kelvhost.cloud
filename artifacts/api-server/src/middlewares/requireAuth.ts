import { clerkClient, getAuth } from "@clerk/express";
import type { NextFunction, Request, Response } from "express";
import { logger } from "../lib/logger";

export type AuthenticatedRequest = Request & { userId: string };

function getAuthUserId(req: Request): string | null {
  const auth = getAuth(req);
  const claimUserId = auth.sessionClaims?.userId;
  if (typeof claimUserId === "string" && claimUserId.length > 0) return claimUserId;
  return typeof auth.userId === "string" && auth.userId.length > 0 ? auth.userId : null;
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
  const user = await clerkClient.users.getUser(getUserId(req));
  return user.primaryEmailAddress?.emailAddress?.toLowerCase() ?? "";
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
  if (!configuredEmail) {
    res.status(503).json({ error: "Le compte administrateur n'est pas configuré." });
    return;
  }
  try {
    const email = await getUserEmail(req);
    if (email !== configuredEmail) {
      res.status(403).json({ error: "Accès administrateur refusé." });
      return;
    }
    (req as AuthenticatedRequest).userId = userId;
    next();
  } catch {
    res.status(403).json({ error: "Impossible de vérifier les droits administrateur." });
  }
}