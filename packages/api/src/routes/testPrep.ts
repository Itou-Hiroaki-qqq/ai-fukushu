import { Hono } from "hono";
import { eq, and, gte, lte, desc, isNotNull } from "drizzle-orm";
import type { Bindings } from "../types";
import { authMiddleware } from "../middleware/auth";
import { dailyLimit } from "../middleware/usageLimit";
import { getDb } from "../db";
import { studySessions, questions } from "../db/schema";
import { generateId } from "../utils/id";
import { generateText } from "../services/gemini";
import { buildTestPrepPrompt } from "../services/prompts/testPrep";
import { getGuideline } from "../services/prompts/guidelines";

type Env = { Bindings: Bindings; Variables: { userId: string; email: string } };

export const testPrepRoutes = new Hono<Env>();

testPrepRoutes.use("*", authMiddleware);

// Gemini を呼ぶエンドポイントには1日の利用上限をかける
testPrepRoutes.use("/generate", dailyLimit("gemini"));

// POST /api/test-prep/generate
testPrepRoutes.post("/generate", async (c) => {
  const userId = c.get("userId");
  const body = await c.req.json<{
    subject: string;
    grade: string;
    mode: "basic" | "advanced";
    textbookVolume: string | null;
    pageFrom: number;
    pageTo: number;
    questionCount: number;
  }>();

  if (!body.subject || !body.grade || !body.pageFrom || !body.pageTo) {
    return c.json({ message: "教科、学年、ページ範囲は必須です" }, 400);
  }

  if (body.pageFrom > body.pageTo) {
    return c.json({ message: "開始ページは終了ページ以下にしてください" }, 400);
  }

  const questionCount = Math.min(Math.max(body.questionCount || 5, 5), 20);

  const db = getDb(c.env.DB);

  // ページ範囲が重なる過去のセッションを検索
  const conditions = [
    eq(studySessions.userId, userId),
    eq(studySessions.subject, body.subject),
    eq(studySessions.grade, body.grade),
    isNotNull(studySessions.pageFrom),
    lte(studySessions.pageFrom, body.pageTo),
    gte(studySessions.pageTo, body.pageFrom),
  ];
  if (body.textbookVolume) {
    conditions.push(eq(studySessions.textbookVolume, body.textbookVolume));
  }

  const sessions = await db
    .select()
    .from(studySessions)
    .where(and(...conditions))
    .orderBy(desc(studySessions.createdAt))
    .all();

  // 間違えた問題を取得
  const wrongQuestions: string[] = [];
  for (const sid of sessions.map((s) => s.id)) {
    const wrongs = await db
      .select()
      .from(questions)
      .where(and(eq(questions.sessionId, sid), eq(questions.isWrong, true)))
      .all();
    wrongQuestions.push(...wrongs.map((q) => q.questionText));
  }

  // analysisDataをパースして学習内容を構築
  const analysisEntries: Array<{
    unitName: string;
    keyConcepts: string[];
    formulas: string[];
    exampleProblems: string[];
    difficultyNotes: string;
  }> = [];
  for (const s of sessions.slice(0, 5)) {
    if (s.analysisData) {
      try {
        analysisEntries.push(JSON.parse(s.analysisData));
      } catch { /* ignore */ }
    }
  }

  // プロンプト生成してGemini呼び出し
  const guidelines = getGuideline(body.subject, body.grade);
  const prompt = buildTestPrepPrompt({
    grade: body.grade,
    subject: body.subject,
    mode: body.mode,
    textbookVolume: body.textbookVolume,
    pageFrom: body.pageFrom,
    pageTo: body.pageTo,
    pageDescriptions: sessions.map((s) => s.pageDescription),
    analysisEntries,
    wrongQuestions,
    questionCount,
    guidelines,
  });

  const text = await generateText(c.env.GEMINI_API_KEY, prompt);
  const parsed = JSON.parse(text) as Array<{
    question: string;
    type: string;
    choices?: string[];
    hint?: string;
  }>;

  // テスト対策用セッションを作成
  const volLabel = body.textbookVolume ? ` ${body.textbookVolume}` : "";
  const sessionId = generateId();
  await db.insert(studySessions).values({
    id: sessionId,
    userId,
    subject: body.subject,
    grade: body.grade,
    mode: body.mode,
    imageKeys: "[]",
    pageDescription: `テスト対策: 教科書${volLabel} ${body.pageFrom}〜${body.pageTo}ページから${questionCount}問出題`,
    createdAt: new Date(),
  });

  return c.json({
    sessionId,
    questions: parsed.map((q) => ({
      text: q.question,
      type: q.type,
      choices: q.choices || undefined,
      hint: q.hint || undefined,
    })),
  });
});
