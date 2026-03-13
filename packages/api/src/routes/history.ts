import { Hono } from "hono";
import { eq, and, desc, count, isNotNull } from "drizzle-orm";
import type { Bindings } from "../types";
import { authMiddleware } from "../middleware/auth";
import { getDb } from "../db";
import { studySessions } from "../db/schema";

type Env = { Bindings: Bindings; Variables: { userId: string; email: string } };

export const historyRoutes = new Hono<Env>();

historyRoutes.use("*", authMiddleware);

// POST /api/history/register
historyRoutes.post("/register", async (c) => {
  const userId = c.get("userId");
  const body = await c.req.json<{
    sessionId: string;
    textbookVolume: string | null;
    pageFrom: number;
    pageTo: number;
  }>();

  if (!body.sessionId || !body.pageFrom || !body.pageTo) {
    return c.json({ message: "セッションIDとページ範囲は必須です" }, 400);
  }

  if (body.pageFrom > body.pageTo) {
    return c.json({ message: "開始ページは終了ページ以下にしてください" }, 400);
  }

  const db = getDb(c.env.DB);

  const session = await db
    .select()
    .from(studySessions)
    .where(and(eq(studySessions.id, body.sessionId), eq(studySessions.userId, userId)))
    .get();

  if (!session) {
    return c.json({ message: "セッションが見つかりません" }, 404);
  }

  await db
    .update(studySessions)
    .set({
      textbookVolume: body.textbookVolume || null,
      pageFrom: body.pageFrom,
      pageTo: body.pageTo,
    })
    .where(eq(studySessions.id, body.sessionId));

  return c.json({ success: true });
});

// GET /api/history?subject=算数&limit=20&offset=0
historyRoutes.get("/", async (c) => {
  const userId = c.get("userId");
  const subject = c.req.query("subject");
  const limit = parseInt(c.req.query("limit") || "20", 10);
  const offset = parseInt(c.req.query("offset") || "0", 10);

  const db = getDb(c.env.DB);

  const conditions = [
    eq(studySessions.userId, userId),
    isNotNull(studySessions.pageFrom),
  ];
  if (subject) {
    conditions.push(eq(studySessions.subject, subject));
  }

  const where = and(...conditions);

  const sessions = await db
    .select()
    .from(studySessions)
    .where(where)
    .orderBy(desc(studySessions.createdAt))
    .limit(limit)
    .offset(offset)
    .all();

  const totalResult = await db
    .select({ count: count() })
    .from(studySessions)
    .where(where)
    .get();

  return c.json({
    sessions: sessions.map((s) => ({
      id: s.id,
      subject: s.subject,
      grade: s.grade,
      mode: s.mode,
      pageDescription: s.pageDescription,
      totalQuestions: s.totalQuestions,
      correctCount: s.correctCount,
      textbookVolume: s.textbookVolume,
      pageFrom: s.pageFrom,
      pageTo: s.pageTo,
      createdAt: s.createdAt.toISOString(),
    })),
    total: totalResult?.count || 0,
  });
});
