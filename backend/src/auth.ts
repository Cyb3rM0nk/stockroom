import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import { prisma } from "./db";

export type AuthUser = { userId: string; companyId: string; role: Role };

// Teach TypeScript that a request can carry "user"
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return secret;
}

// Make a wristband
export function signToken(user: AuthUser): string {
  return jwt.sign(user, getSecret(), { expiresIn: "8h" });
}

// The doorman: runs before any protected route
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Not logged in" });
  }

  try {
    const decoded = jwt.verify(header.slice(7), getSecret()) as AuthUser;

    // Check the person still exists and is switched on (BRD R4)
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user || !user.active) {
      return res.status(401).json({ error: "Account is switched off" });
    }

    // Take company and role from the database, not only from the token
    req.user = { userId: user.id, companyId: user.companyId, role: user.role };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}