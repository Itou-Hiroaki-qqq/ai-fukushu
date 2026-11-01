import { Hono } from "hono";
import type { Bindings } from "../types";
import { authMiddleware } from "../middleware/auth";
import { dailyLimit } from "../middleware/usageLimit";

// 画像1枚あたりの最大サイズ（ストレージの使いすぎを防ぐ）
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

type Env = { Bindings: Bindings; Variables: { userId: string; email: string } };

export const uploadRoutes = new Hono<Env>();

// POST /api/upload/image
uploadRoutes.post("/image", authMiddleware, dailyLimit("upload"), async (c) => {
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

    if (file.size > MAX_IMAGE_BYTES) {
      return c.json({ message: "画像は1枚あたり15MB以下にしてください" }, 413);
    }
    if (file.type && !file.type.startsWith("image/")) {
      return c.json({ message: "画像ファイルのみアップロードできます" }, 400);
    }

    const key = `${userId}/${timestamp}/${i}.jpg`;
    await c.env.STORAGE.put(key, file.stream(), {
      httpMetadata: { contentType: file.type || "image/jpeg" },
    });
    keys.push(key);
  }

  return c.json({ keys });
});
