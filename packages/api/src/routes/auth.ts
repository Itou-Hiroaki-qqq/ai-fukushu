import { Hono } from "hono";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import type { Bindings } from "../types";
import { getDb } from "../db";
import { users } from "../db/schema";
import { hashPassword, verifyPassword } from "../utils/password";
import { generateId } from "../utils/id";
import { authMiddleware } from "../middleware/auth";

type Env = { Bindings: Bindings; Variables: { userId: string; email: string } };

export const authRoutes = new Hono<Env>();

async function createToken(userId: string, email: string, secret: string): Promise<string> {
  const key = new TextEncoder().encode(secret);
  return new SignJWT({ sub: userId, email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(key);
}

// POST /api/auth/register
authRoutes.post("/register", async (c) => {
  const body = await c.req.json<{ email: string; password: string; displayName: string }>();

  if (!body.email || !body.password || !body.displayName) {
    return c.json({ message: "メールアドレス、パスワード、表示名は必須です" }, 400);
  }

  if (body.password.length < 8) {
    return c.json({ message: "パスワードは8文字以上で入力してください" }, 400);
  }

  const db = getDb(c.env.DB);

  const existing = await db.select().from(users).where(eq(users.email, body.email)).get();
  if (existing) {
    return c.json({ message: "このメールアドレスは既に登録されています" }, 409);
  }

  const id = generateId();
  const passwordHash = await hashPassword(body.password);

  await db.insert(users).values({
    id,
    email: body.email,
    passwordHash,
    displayName: body.displayName,
    createdAt: new Date(),
  });

  const token = await createToken(id, body.email, c.env.JWT_SECRET);

  return c.json({
    token,
    user: { id, email: body.email, displayName: body.displayName },
  }, 201);
});

// POST /api/auth/login
authRoutes.post("/login", async (c) => {
  const body = await c.req.json<{ email: string; password: string }>();

  if (!body.email || !body.password) {
    return c.json({ message: "メールアドレスとパスワードを入力してください" }, 400);
  }

  const db = getDb(c.env.DB);
  const user = await db.select().from(users).where(eq(users.email, body.email)).get();

  if (!user) {
    return c.json({ message: "メールアドレスまたはパスワードが正しくありません" }, 401);
  }

  const valid = await verifyPassword(body.password, user.passwordHash);
  if (!valid) {
    return c.json({ message: "メールアドレスまたはパスワードが正しくありません" }, 401);
  }

  const token = await createToken(user.id, user.email, c.env.JWT_SECRET);

  return c.json({
    token,
    user: { id: user.id, email: user.email, displayName: user.displayName },
  });
});

// GET /api/auth/me
authRoutes.get("/me", authMiddleware, async (c) => {
  const userId = c.get("userId");
  const db = getDb(c.env.DB);

  const user = await db.select().from(users).where(eq(users.id, userId)).get();
  if (!user) {
    return c.json({ message: "ユーザーが見つかりません" }, 404);
  }

  return c.json({
    id: user.id,
    email: user.email,
    displayName: user.displayName,
  });
});
