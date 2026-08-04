import { clerkClient, getAuth } from "@clerk/express";
import type { NextFunction, Request, Response } from "express";

export type AuthenticatedRequest = Request & { userId: string };

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const auth = getAuth(req);
  const userId = auth.userId;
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
  const auth = getAuth(req);
  if (!auth.userId) {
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
    (req as AuthenticatedRequest).userId = auth.userId;
    next();
  } catch {
    res.status(403).json({ error: "Impossible de vérifier les droits administrateur." });
  }
}