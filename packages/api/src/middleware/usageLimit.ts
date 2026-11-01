import { createMiddleware } from "hono/factory";
import type { Bindings } from "../types";

type Env = { Bindings: Bindings; Variables: { userId: string; email: string } };

// Gemini API やストレージの使いすぎ（費用の増加）を防ぐための1日あたりの利用上限。
// 新規登録が自由なため、アカウントを大量に作られても「全体」の上限で費用が頭打ちになる。
export type UsageKind = "gemini" | "upload";

const LIMITS: Record<UsageKind, { perUser: number; total: number }> = {
  gemini: { perUser: 150, total: 600 },
  upload: { perUser: 50, total: 300 },
};

let tableReady = false;

async function ensureTable(db: D1Database): Promise<void> {
  if (tableReady) return;
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS api_usage (day TEXT NOT NULL, scope TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, scope))"
    )
    .run();
  tableReady = true;
}

async function increment(db: D1Database, day: string, scope: string): Promise<number> {
  const row = await db
    .prepare(
      "INSERT INTO api_usage (day, scope, count) VALUES (?, ?, 1) ON CONFLICT(day, scope) DO UPDATE SET count = count + 1 RETURNING count"
    )
    .bind(day, scope)
    .first<{ count: number }>();
  return row?.count ?? 1;
}

/** authMiddleware の後に使う。上限を超えたら 429 を返す。 */
export const dailyLimit = (kind: UsageKind) =>
  createMiddleware<Env>(async (c, next) => {
    const limit = LIMITS[kind];
    try {
      await ensureTable(c.env.DB);
      const day = new Date().toISOString().slice(0, 10);

      const perUser = await increment(c.env.DB, day, `${kind}:user:${c.get("userId")}`);
      if (perUser > limit.perUser) {
        return c.json({ message: "本日の利用回数の上限に達しました。明日またお試しください" }, 429);
      }

      const total = await increment(c.env.DB, day, `${kind}:total`);
      if (total > limit.total) {
        return c.json({ message: "本日の利用が混み合っています。明日またお試しください" }, 429);
      }
    } catch (err) {
      // 回数を確認できない場合は、費用の暴走を避けるため処理しない
      console.error("usage limit error:", err);
      return c.json({ message: "現在ご利用いただけません" }, 503);
    }
    await next();
  });
