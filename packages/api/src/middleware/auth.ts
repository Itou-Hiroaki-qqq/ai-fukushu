import { createMiddleware } from "hono/factory";
import { jwtVerify } from "jose";
import type { Bindings } from "../types";

type Env = { Bindings: Bindings; Variables: { userId: string; email: string } };

export const authMiddleware = createMiddleware<Env>(async (c, next) => {
  const authHeader = c.req.header("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return c.json({ message: "認証が必要です" }, 401);
  }

  const token = authHeader.slice(7);
  try {
    const secret = new TextEncoder().encode(c.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    c.set("userId", payload.sub as string);
    c.set("email", payload.email as string);
    await next();
  } catch {
    return c.json({ message: "トークンが無効です" }, 401);
  }
});
