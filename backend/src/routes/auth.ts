import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../db";
import { signToken, requireAuth } from "../auth";

export const authRouter = Router();

// Used so a wrong email takes as long to reject as a wrong password
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "email and password are required" });
  }

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });

  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !user.active || !passwordOk) {
    // Same message for every failure, so attackers learn nothing
    return res.status(401).json({ error: "Wrong email or password" });
  }

  const token = signToken({
    userId: user.id,
    companyId: user.companyId,
    role: user.role,
  });

  return res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
    },
  });
});

// A way to ask "who am I?" using the wristband
authRouter.get("/me", requireAuth, (req, res) => {
  res.json(req.user);
});