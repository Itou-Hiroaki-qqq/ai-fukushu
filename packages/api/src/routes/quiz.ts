import { Hono } from "hono";
import { eq } from "drizzle-orm";
import type { Bindings } from "../types";
import { authMiddleware } from "../middleware/auth";
import { dailyLimit } from "../middleware/usageLimit";
import { getDb } from "../db";
import { studySessions, questions } from "../db/schema";
import { generateId } from "../utils/id";
import { analyzeImages, generateText } from "../services/gemini";
import { buildAnalyzePrompt } from "../services/prompts/analyze";
import { buildGeneratePrompt } from "../services/prompts/generate";
import { buildExplainPrompt } from "../services/prompts/explain";
import { buildSimilarPrompt } from "../services/prompts/similar";
import { getGuideline } from "../services/prompts/guidelines";

type Env = { Bindings: Bindings; Variables: { userId: string; email: string } };

export const quizRoutes = new Hono<Env>();

// 全ルートに認証ミドルウェアを適用
quizRoutes.use("*", authMiddleware);

// Gemini を呼ぶエンドポイントには1日の利用上限をかける
for (const path of ["/analyze", "/generate", "/explain", "/similar"]) {
  quizRoutes.use(path, dailyLimit("gemini"));
}

// POST /api/quiz/analyze - 画像解析してセッション作成
quizRoutes.post("/analyze", async (c) => {
  const userId = c.get("userId");
  const body = await c.req.json<{
    imageKeys: string[];
    subject: string;
    grade: string;
  }>();

  if (!body.imageKeys?.length || !body.subject || !body.grade) {
    return c.json({ message: "画像キー、教科、学年は必須です" }, 400);
  }

  // R2から画像を取得
  const images: ArrayBuffer[] = [];
  for (const key of body.imageKeys) {
    const obj = await c.env.STORAGE.get(key);
    if (!obj) {
      return c.json({ message: `画像が見つかりません: ${key}` }, 404);
    }
    images.push(await obj.arrayBuffer());
  }

  // Gemini APIで画像解析
  const guidelines = getGuideline(body.subject, body.grade);
  const prompt = buildAnalyzePrompt(body.subject, body.grade, guidelines);
  let analysis;
  try {
    analysis = await analyzeImages(c.env.GEMINI_API_KEY, images, prompt);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("analyzeImages error:", msg);
    return c.json({ message: `AI解析エラー: ${msg}` }, 500);
  }

  // セッション作成
  const sessionId = generateId();
  const db = getDb(c.env.DB);
  await db.insert(studySessions).values({
    id: sessionId,
    userId,
    subject: body.subject,
    grade: body.grade,
    mode: "basic",
    imageKeys: JSON.stringify(body.imageKeys),
    pageDescription: analysis.summary,
    analysisData: JSON.stringify({
      unitName: analysis.unitName,
      keyConcepts: analysis.keyConcepts,
      formulas: analysis.formulas,
      exampleProblems: analysis.exampleProblems,
      difficultyNotes: analysis.difficultyNotes,
    }),
    createdAt: new Date(),
  });

  return c.json({
    sessionId,
    analysis: {
      unitName: analysis.unitName,
      keyConcepts: analysis.keyConcepts,
      formulas: analysis.formulas,
      exampleProblems: analysis.exampleProblems,
      difficultyNotes: analysis.difficultyNotes,
      summary: analysis.summary,
    },
  });
});

// POST /api/quiz/generate - 1問生成
quizRoutes.post("/generate", async (c) => {
  const body = await c.req.json<{
    sessionId: string;
    mode: "basic" | "advanced";
    questionNumber: number;
    totalQuestions: number;
    previousQuestions: string[];
  }>();

  const db = getDb(c.env.DB);
  const session = await db.select().from(studySessions).where(eq(studySessions.id, body.sessionId)).get();

  if (!session) {
    return c.json({ message: "セッションが見つかりません" }, 404);
  }

  // モードを更新
  if (session.mode !== body.mode) {
    await db.update(studySessions).set({ mode: body.mode }).where(eq(studySessions.id, body.sessionId));
  }

  const guidelines = getGuideline(session.subject, session.grade);
  const prompt = buildGeneratePrompt({
    subject: session.subject,
    grade: session.grade,
    mode: body.mode,
    analysis: session.pageDescription,
    questionNumber: body.questionNumber,
    totalQuestions: body.totalQuestions,
    previousQuestions: body.previousQuestions || [],
    guidelines,
  });

  let parsed: { question: string; type: string; choices?: string[]; hint?: string | null };
  try {
    const text = await generateText(c.env.GEMINI_API_KEY, prompt);
    parsed = JSON.parse(text);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("generate error:", msg);
    return c.json({ message: `問題生成エラー: ${msg}` }, 500);
  }

  const questionText = typeof parsed.question === "string"
    ? parsed.question
    : parsed.question && typeof parsed.question === "object"
      ? Object.values(parsed.question as Record<string, string>).join("\n")
      : String(parsed.question ?? "");

  return c.json({
    question: {
      text: questionText,
      type: typeof parsed.type === "string" ? parsed.type : "記述",
      choices: Array.isArray(parsed.choices)
        ? parsed.choices
        : parsed.choices && typeof parsed.choices === "object"
          ? Object.values(parsed.choices as Record<string, string>)
          : undefined,
      hint: parsed.hint || undefined,
    },
  });
});

// POST /api/quiz/explain - 答えと解説を生成
quizRoutes.post("/explain", async (c) => {
  const body = await c.req.json<{
    sessionId: string;
    questionText: string;
  }>();

  const db = getDb(c.env.DB);
  const session = await db.select().from(studySessions).where(eq(studySessions.id, body.sessionId)).get();

  if (!session) {
    return c.json({ message: "セッションが見つかりません" }, 404);
  }

  const prompt = buildExplainPrompt({
    grade: session.grade,
    subject: session.subject,
    questionText: body.questionText,
    analysis: session.pageDescription,
  });

  let parsed: { answer: string; explanation: string; common_mistakes: string; tip?: string };
  try {
    const text = await generateText(c.env.GEMINI_API_KEY, prompt);
    parsed = JSON.parse(text);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("explain error:", msg);
    return c.json({ message: `解説生成エラー: ${msg}` }, 500);
  }

  // questionsテーブルにレコード作成
  const questionId = generateId();
  const existingQuestions = await db.select().from(questions).where(eq(questions.sessionId, body.sessionId)).all();

  await db.insert(questions).values({
    id: questionId,
    sessionId: body.sessionId,
    questionText: body.questionText,
    answerText: JSON.stringify(parsed),
    questionOrder: existingQuestions.length + 1,
    createdAt: new Date(),
  });

  return c.json({
    questionId,
    answer: parsed.answer,
    explanation: parsed.explanation,
    commonMistakes: parsed.common_mistakes,
    tip: parsed.tip || undefined,
  });
});

// PATCH /api/quiz/mark-wrong - 間違えたことを記録
quizRoutes.patch("/mark-wrong", async (c) => {
  const body = await c.req.json<{ questionId: string }>();

  const db = getDb(c.env.DB);
  await db.update(questions)
    .set({ isWrong: true })
    .where(eq(questions.id, body.questionId));

  return c.json({ success: true });
});

// POST /api/quiz/similar - 類似問題を生成
quizRoutes.post("/similar", async (c) => {
  const body = await c.req.json<{
    sessionId: string;
    originalQuestionText: string;
    originalAnswer: string;
  }>();

  const db = getDb(c.env.DB);
  const session = await db.select().from(studySessions).where(eq(studySessions.id, body.sessionId)).get();

  if (!session) {
    return c.json({ message: "セッションが見つかりません" }, 404);
  }

  const guidelines = getGuideline(session.subject, session.grade);
  const prompt = buildSimilarPrompt({
    grade: session.grade,
    subject: session.subject,
    originalQuestion: body.originalQuestionText,
    originalAnswer: body.originalAnswer,
    guidelines,
  });

  let parsed: { question: string; type: string; choices?: string[]; hint?: string | null };
  try {
    const text = await generateText(c.env.GEMINI_API_KEY, prompt);
    parsed = JSON.parse(text);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("similar error:", msg);
    return c.json({ message: `類似問題生成エラー: ${msg}` }, 500);
  }

  const similarQuestionText = typeof parsed.question === "string"
    ? parsed.question
    : parsed.question && typeof parsed.question === "object"
      ? Object.values(parsed.question as Record<string, string>).join("\n")
      : String(parsed.question ?? "");

  return c.json({
    question: {
      text: similarQuestionText,
      type: typeof parsed.type === "string" ? parsed.type : "記述",
      choices: Array.isArray(parsed.choices)
        ? parsed.choices
        : parsed.choices && typeof parsed.choices === "object"
          ? Object.values(parsed.choices as Record<string, string>)
          : undefined,
      hint: parsed.hint || undefined,
    },
  });
});

// PATCH /api/quiz/complete - セッション完了
quizRoutes.patch("/complete", async (c) => {
  const body = await c.req.json<{
    sessionId: string;
    totalQuestions: number;
    correctCount: number;
  }>();

  const db = getDb(c.env.DB);
  await db.update(studySessions)
    .set({
      totalQuestions: body.totalQuestions,
      correctCount: body.correctCount,
    })
    .where(eq(studySessions.id, body.sessionId));

  return c.json({ success: true });
});
