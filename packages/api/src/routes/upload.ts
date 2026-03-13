import { Hono } from "hono";
import type { Bindings } from "../types";
import { authMiddleware } from "../middleware/auth";

type Env = { Bindings: Bindings; Variables: { userId: string; email: string } };

export const uploadRoutes = new Hono<Env>();

// POST /api/upload/image
uploadRoutes.post("/image", authMiddleware, async (c) => {
  const userId = c.get("userId");
  const formData = await c.req.formData();
  const files = formData.getAll("image");

  if (files.length === 0) {
    return c.json({ message: "画像が選択されていません" }, 400);
  }

  if (files.length > 10) {
    return c.json({ message: "一度にアップロードできるのは最大10枚です" }, 400);
  }

  const timestamp = Date.now();
  const keys: string[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i] as unknown as File;
    if (typeof file === "string") continue;

    const key = `${userId}/${timestamp}/${i}.jpg`;
    await c.env.STORAGE.put(key, file.stream(), {
      httpMetadata: { contentType: file.type || "image/jpeg" },
    });
    keys.push(key);
  }

  return c.json({ keys });
});
