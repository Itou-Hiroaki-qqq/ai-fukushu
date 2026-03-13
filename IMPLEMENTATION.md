# ai-fukushu 実装指示書（Claude Code向け）

> **このドキュメントはClaude Codeが読み込み、ステップバイステップで実装を進めるための指示書です。**
> 設計判断は全てこのドキュメントに従ってください。迷った場合はこのドキュメントの方針を優先してください。

---

## 0. プロジェクト概要

| 項目 | 内容 |
|------|------|
| アプリ名 | ai-fukushu |
| 表示タイトル | AIで復習くん |
| 概要 | 教科書・ドリルの画像をAIが解析し、問題を出題・解説する復習アプリ |
| 対象 | 小学1年生〜中学3年生、主要5教科（算数/数学・英語・国語・理科・社会） |
| 主端末 | スマートフォン（PC対応） |
| AI | Gemini 2.5 Flash API |
| SEO | noindex（検索エンジンにインデックスさせない） |

---

## 1. 技術スタック（確定）

| レイヤー | 技術 | バージョン目安 |
|----------|------|---------------|
| パッケージマネージャ | **pnpm** | latest |
| モノレポ管理 | **pnpm workspaces** | （Turborepo不使用、シンプルに） |
| フロントエンド | **Vite + React + TypeScript** | Vite 6, React 19 |
| UI | **Tailwind CSS v4 + shadcn/ui** | |
| ルーティング | **React Router v7** | |
| 状態管理 | **zustand** | |
| APIサーバー | **Hono** | v4 |
| ランタイム | **Cloudflare Workers** | |
| DB | **Cloudflare D1** (SQLite) | |
| ORM | **Drizzle ORM** + drizzle-kit | |
| ストレージ | **Cloudflare R2** | |
| 認証 | **JWT**（jose ライブラリ） | |
| パスワード | **bcryptjs**（pure JS、Workersで動作） | |
| ID生成 | **ulid** | |
| ホスティング | **Cloudflare Pages**（フロント）+ **Workers**（API） | |

### 重要な制約

- Cloudflare Workers は Node.js API を完全にはサポートしない。`node:crypto` の一部、`bcrypt`（ネイティブ）等は使えない。必ず **pure JS 実装**のライブラリを選ぶこと。
- `bcryptjs`（pure JS）を使う。`bcrypt`（ネイティブバインディング）は使わない。
- JWT は `jsonwebtoken` ではなく **`jose`** を使う（Web Crypto API ベースで Workers 互換）。
- D1 は SQLite ベース。AUTO_INCREMENT ではなく、アプリ側で ULID を生成して TEXT 型の主キーに入れる。

---

## 2. ディレクトリ構造

以下の構造を正確に作成すること。

```
ai-fukushu/
├── pnpm-workspace.yaml
├── package.json              # ルート（scripts定義のみ）
├── .gitignore
├── README.md
├── IMPLEMENTATION.md         # このファイル
│
├── packages/
│   ├── web/                  # フロントエンド
│   │   ├── package.json
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── tsconfig.json
│   │   ├── public/
│   │   │   └── robots.txt
│   │   └── src/
│   │       ├── main.tsx
│   │       ├── App.tsx
│   │       ├── index.css
│   │       ├── components/
│   │       │   ├── ui/           # shadcn/ui コンポーネント
│   │       │   ├── layout/
│   │       │   │   ├── Header.tsx
│   │       │   │   ├── MobileNav.tsx
│   │       │   │   └── Layout.tsx
│   │       │   ├── camera/
│   │       │   │   └── CameraCapture.tsx
│   │       │   ├── quiz/
│   │       │   │   ├── QuestionCard.tsx
│   │       │   │   ├── AnswerCard.tsx
│   │       │   │   ├── ProgressBar.tsx
│   │       │   │   └── SimilarQuestionCard.tsx
│   │       │   └── common/
│   │       │       ├── SubjectSelector.tsx
│   │       │       ├── GradeSelector.tsx
│   │       │       └── LoadingSpinner.tsx
│   │       ├── pages/
│   │       │   ├── HomePage.tsx
│   │       │   ├── LoginPage.tsx
│   │       │   ├── RegisterPage.tsx
│   │       │   ├── SetupPage.tsx        # 教科・学年選択
│   │       │   ├── CapturePage.tsx      # 画像撮影
│   │       │   ├── QuizPage.tsx         # 問題出題ループ
│   │       │   ├── SummaryPage.tsx      # セッション結果
│   │       │   ├── HistoryPage.tsx      # 学習履歴
│   │       │   └── TestPrepPage.tsx     # テスト対策モード
│   │       ├── hooks/
│   │       │   ├── useAuth.ts
│   │       │   ├── useQuiz.ts
│   │       │   └── useCamera.ts
│   │       ├── lib/
│   │       │   ├── api.ts              # fetch ラッパー
│   │       │   └── constants.ts        # 教科・学年定義
│   │       ├── store/
│   │       │   ├── authStore.ts
│   │       │   └── quizStore.ts
│   │       └── types/
│   │           └── index.ts
│   │
│   └── api/                  # バックエンドAPI
│       ├── package.json
│       ├── tsconfig.json
│       ├── wrangler.toml
│       ├── .dev.vars.example  # 環境変数テンプレート
│       └── src/
│           ├── index.ts          # Honoエントリポイント
│           ├── routes/
│           │   ├── auth.ts
│           │   ├── quiz.ts
│           │   ├── upload.ts
│           │   ├── history.ts
│           │   └── testPrep.ts
│           ├── middleware/
│           │   └── auth.ts       # JWT検証
│           ├── services/
│           │   ├── gemini.ts     # Gemini API呼び出し
│           │   └── prompts/
│           │       ├── analyze.ts      # 画像解析プロンプト
│           │       ├── generate.ts     # 問題生成プロンプト
│           │       ├── explain.ts      # 解説生成プロンプト
│           │       ├── similar.ts      # 類似問題生成プロンプト
│           │       ├── testPrep.ts     # テスト対策プロンプト
│           │       └── guidelines.ts   # 教科・学年別ガイドライン
│           ├── db/
│           │   ├── schema.ts     # Drizzle スキーマ
│           │   └── index.ts      # DB接続ヘルパー
│           ├── types/
│           │   └── index.ts
│           └── utils/
│               ├── id.ts         # ULID生成
│               └── password.ts   # bcryptjs ラッパー
```

---

## 3. 環境変数

### `packages/api/.dev.vars`（ローカル開発用、.gitignore に含める）

```
GEMINI_API_KEY=your-gemini-api-key-here
JWT_SECRET=your-jwt-secret-minimum-32-characters-long
```

### `packages/api/.dev.vars.example`（リポジトリにコミットするテンプレート）

```
GEMINI_API_KEY=your-gemini-api-key-here
JWT_SECRET=your-jwt-secret-minimum-32-characters-long
```

### `packages/api/wrangler.toml`

```toml
name = "ai-fukushu-api"
main = "src/index.ts"
compatibility_date = "2025-12-01"
compatibility_flags = ["nodejs_compat"]

[vars]
ENVIRONMENT = "production"

[[d1_databases]]
binding = "DB"
database_name = "ai-fukushu-db"
database_id = "placeholder-replace-after-creation"

[[r2_buckets]]
binding = "STORAGE"
bucket_name = "ai-fukushu-images"
```

### Hono の Bindings 型定義

```typescript
// packages/api/src/types/index.ts
export type Bindings = {
  DB: D1Database;
  STORAGE: R2Bucket;
  GEMINI_API_KEY: string;
  JWT_SECRET: string;
  ENVIRONMENT: string;
};
```

---

## 4. データベーススキーマ（Drizzle）

`packages/api/src/db/schema.ts` に以下を正確に実装すること。

```typescript
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// ユーザー
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),               // ULID
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: text("display_name").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// 学習セッション
export const studySessions = sqliteTable("study_sessions", {
  id: text("id").primaryKey(),               // ULID
  userId: text("user_id").notNull().references(() => users.id),
  subject: text("subject").notNull(),        // "算数", "数学", "英語", "国語", "理科", "社会"
  grade: text("grade").notNull(),            // "小学1年" 〜 "中学3年"
  mode: text("mode").notNull(),              // "basic" | "advanced"
  imageKeys: text("image_keys").notNull(),   // JSON配列: R2のキー
  pageDescription: text("page_description").notNull(), // AIの画像解析結果要約
  totalQuestions: integer("total_questions").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// 問題ログ
export const questions = sqliteTable("questions", {
  id: text("id").primaryKey(),               // ULID
  sessionId: text("session_id").notNull().references(() => studySessions.id),
  questionText: text("question_text").notNull(),
  answerText: text("answer_text").notNull(),  // 正解+解説のJSON
  questionOrder: integer("question_order").notNull(),
  isWrong: integer("is_wrong", { mode: "boolean" }).notNull().default(false),
  retryCount: integer("retry_count").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});
```

### マイグレーション

Drizzle Kit でマイグレーションを生成する。ルートの `package.json` に以下のスクリプトを追加：

```json
{
  "scripts": {
    "db:generate": "cd packages/api && drizzle-kit generate",
    "db:migrate:local": "cd packages/api && wrangler d1 migrations apply ai-fukushu-db --local",
    "db:migrate:remote": "cd packages/api && wrangler d1 migrations apply ai-fukushu-db --remote"
  }
}
```

`packages/api/drizzle.config.ts`:

```typescript
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./migrations",
  dialect: "sqlite",
});
```

---

## 5. API ルート定義

### 5-1. 認証 (`routes/auth.ts`)

**POST `/api/auth/register`**

```typescript
// Request
{ email: string; password: string; displayName: string }
// Response 201
{ token: string; user: { id: string; email: string; displayName: string } }
// Error 400: バリデーションエラー
// Error 409: メールアドレス重複
```

- パスワードは8文字以上
- `bcryptjs` でハッシュ化（saltRounds: 10）
- 登録直後に JWT を発行して返す

**POST `/api/auth/login`**

```typescript
// Request
{ email: string; password: string }
// Response 200
{ token: string; user: { id: string; email: string; displayName: string } }
// Error 401: 認証失敗
```

**GET `/api/auth/me`**（JWT必須）

```typescript
// Response 200
{ id: string; email: string; displayName: string }
```

### JWT仕様

- アルゴリズム: HS256
- ペイロード: `{ sub: userId, email: string, iat: number, exp: number }`
- 有効期限: 30日
- ライブラリ: `jose`
- トークンは `Authorization: Bearer <token>` ヘッダーで送信

### 5-2. 画像アップロード (`routes/upload.ts`)

**POST `/api/upload/image`**（JWT必須、multipart/form-data）

```typescript
// Request: FormData with "image" field (複数可)
// Response 200
{ keys: string[] }  // R2に保存されたキーの配列
```

- R2 キーの形式: `{userId}/{sessionTimestamp}/{index}.jpg`
- 画像は R2 にそのまま保存（リサイズはフロント側で行う）
- 1回のアップロードは最大10枚まで

### 5-3. 問題出題 (`routes/quiz.ts`)

**POST `/api/quiz/analyze`**（JWT必須）

画像を解析して学習内容を抽出する。セッション開始時に1回だけ呼ぶ。

```typescript
// Request
{
  imageKeys: string[];     // R2のキー配列
  subject: string;         // "算数" | "数学" | "英語" | "国語" | "理科" | "社会"
  grade: string;           // "小学1年" 〜 "中学3年"
}
// Response 200
{
  sessionId: string;
  analysis: {
    unitName: string;
    keyConcepts: string[];
    formulas: string[];
    exampleProblems: string[];
    difficultyNotes: string;
    summary: string;        // ページ内容の要約（DB保存用）
  }
}
```

- Gemini API に画像を送信して解析
- study_sessions レコードを作成
- 解析結果の `summary` を `pageDescription` として DB に保存

**POST `/api/quiz/generate`**（JWT必須）

1問生成する。

```typescript
// Request
{
  sessionId: string;
  mode: "basic" | "advanced";
  questionNumber: number;     // 現在何問目か（1始まり）
  totalQuestions: number;     // 全体の問題数
  previousQuestions: string[];// これまでに出した問題文の配列（重複防止）
}
// Response 200
{
  question: {
    text: string;
    type: "選択肢" | "記述" | "計算" | "穴埋め";
    choices?: string[];       // 選択肢がある場合
    hint?: string;
  }
}
```

**POST `/api/quiz/explain`**（JWT必須）

答えと解説を生成する。

```typescript
// Request
{
  sessionId: string;
  questionText: string;
}
// Response 200
{
  questionId: string;         // DBに保存した問題のID
  answer: string;
  explanation: string;
  commonMistakes: string;
  tip?: string;
}
```

- このタイミングで questions テーブルにレコードを作成

**PATCH `/api/quiz/mark-wrong`**（JWT必須）

間違えたことを記録する。

```typescript
// Request
{ questionId: string }
// Response 200
{ success: true }
```

- `is_wrong` を true に更新

**POST `/api/quiz/similar`**（JWT必須）

間違えた問題の類似問題を生成する。

```typescript
// Request
{
  sessionId: string;
  originalQuestionText: string;
  originalAnswer: string;
}
// Response 200
{
  question: {
    text: string;
    type: string;
    choices?: string[];
    hint?: string;
  }
}
```

**PATCH `/api/quiz/complete`**（JWT必須）

セッション完了時に正答数を更新する。

```typescript
// Request
{
  sessionId: string;
  totalQuestions: number;
  correctCount: number;
}
// Response 200
{ success: true }
```

### 5-4. 学習履歴 (`routes/history.ts`)

**GET `/api/history`**（JWT必須）

```typescript
// Query params: ?subject=算数&limit=20&offset=0
// Response 200
{
  sessions: Array<{
    id: string;
    subject: string;
    grade: string;
    mode: string;
    pageDescription: string;
    totalQuestions: number;
    correctCount: number;
    createdAt: string;
  }>;
  total: number;
}
```

**GET `/api/history/:sessionId`**（JWT必須）

```typescript
// Response 200
{
  session: { ... },
  questions: Array<{
    id: string;
    questionText: string;
    answerText: string;
    isWrong: boolean;
    retryCount: number;
  }>
}
```

### 5-5. テスト対策 (`routes/testPrep.ts`)

**POST `/api/test-prep/generate`**（JWT必須）

```typescript
// Request
{
  subject: string;
  grade: string;
  mode: "basic" | "advanced";
  dateFrom: string;           // ISO日付
  dateTo: string;
  questionCount: number;      // 希望問題数（5〜20）
}
// Response 200
{
  sessionId: string;          // 新しいテスト対策セッションのID
  questions: Array<{
    text: string;
    type: string;
    choices?: string[];
    sourceSessionId: string;  // 元のセッションID
  }>;
}
```

- 指定期間の study_sessions と、そのうち間違えた questions を取得
- pageDescription をまとめて Gemini に渡し、範囲全体から出題
- 間違えた問題の分野を重点的に含める

---

## 6. Gemini API 連携仕様

### 6-1. `services/gemini.ts`

```typescript
// Gemini API の呼び出し共通処理
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const MODEL = "gemini-2.5-flash-preview-05-20";

// 画像解析（マルチモーダル）
export async function analyzeImages(
  apiKey: string,
  images: ArrayBuffer[],       // R2から取得した画像バイナリ
  subject: string,
  grade: string,
  guidelines: string           // 教科・学年別ガイドライン
): Promise<AnalysisResult> { ... }

// テキスト生成（問題生成、解説生成等）
export async function generateText(
  apiKey: string,
  prompt: string
): Promise<string> { ... }
```

### Gemini API 呼び出し形式

```typescript
const response = await fetch(
  `${GEMINI_API_BASE}/${MODEL}:generateContent?key=${apiKey}`,
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{
        parts: [
          // テキストパート
          { text: systemPrompt },
          // 画像パート（解析時のみ）
          ...images.map(img => ({
            inlineData: {
              mimeType: "image/jpeg",
              data: arrayBufferToBase64(img)
            }
          }))
        ]
      }],
      generationConfig: {
        temperature: 0.7,       // 問題生成時は多様性のためやや高め
        topP: 0.95,
        maxOutputTokens: 2048,
        responseMimeType: "application/json"  // JSON出力を強制
      }
    })
  }
);
```

**重要：`responseMimeType: "application/json"` を指定すること。** これにより Gemini がJSON以外を返さなくなり、パースエラーを防げる。

### 6-2. プロンプトテンプレート

各プロンプトファイルは関数として export し、パラメータを受け取ってプロンプト文字列を返す。

#### `prompts/analyze.ts`（画像解析）

```typescript
export function buildAnalyzePrompt(subject: string, grade: string, guidelines: string): string {
  return `あなたは${grade}の${subject}を教える優秀な先生です。

以下の画像は${grade}の${subject}の教科書またはドリルのページです。

【指示】
この画像に含まれている学習内容を詳しく分析してください。

【この学年の学習範囲ガイドライン】
${guidelines}

以下のJSON形式で出力してください:
{
  "unit_name": "単元名",
  "key_concepts": ["概念1", "概念2"],
  "formulas": ["公式があれば"],
  "example_problems": ["例題の概要があれば"],
  "difficulty_notes": "特記事項",
  "summary": "このページの学習内容を2〜3文で要約"
}`;
}
```

#### `prompts/generate.ts`（問題生成）

```typescript
export function buildGeneratePrompt(params: {
  subject: string;
  grade: string;
  mode: "basic" | "advanced";
  analysis: string;             // 画像解析結果JSON
  questionNumber: number;
  totalQuestions: number;
  previousQuestions: string[];
  guidelines: string;
}): string {
  const modeDescription = params.mode === "basic"
    ? "教科書の内容をそのまま理解できているか確認する基本的な問題"
    : "理解を応用できるか試す問題（複合問題、文章題、思考力問題など）";

  const languageLevel = getLanguageLevel(params.grade);

  return `あなたは${params.grade}の${params.subject}の先生です。
${languageLevel}

【学習内容】
${params.analysis}

【出題指示】
- モード: ${modeDescription}
- 問題番号: ${params.questionNumber}/${params.totalQuestions}
${params.previousQuestions.length > 0
  ? `- これまでに出した問題（重複しないこと）:\n${params.previousQuestions.map((q, i) => `  ${i + 1}. ${q}`).join("\n")}`
  : ""}

【学習範囲ガイドライン】
${params.guidelines}

【出力形式】
1問だけ出題してください。以下のJSON形式で出力:
{
  "question": "問題文",
  "type": "選択肢 or 記述 or 計算 or 穴埋め",
  "choices": ["選択肢がある場合のみ。4択推奨"],
  "hint": "ヒント（任意、なければnull）"
}`;
}

function getLanguageLevel(grade: string): string {
  if (grade.startsWith("小学1") || grade.startsWith("小学2")) {
    return "小学校低学年の生徒に話すように、かんたんな言葉を使い、漢字にはふりがなをつけてください。";
  } else if (grade.startsWith("小学3") || grade.startsWith("小学4")) {
    return "小学校中学年の生徒に分かるように、平易な言葉を使ってください。難しい漢字にはふりがなをつけてください。";
  } else if (grade.startsWith("小学5") || grade.startsWith("小学6")) {
    return "小学校高学年の生徒に分かるように説明してください。";
  } else {
    return "中学生に適した言葉遣いで出題してください。";
  }
}
```

#### `prompts/explain.ts`（解説生成）

```typescript
export function buildExplainPrompt(params: {
  grade: string;
  subject: string;
  questionText: string;
  analysis: string;
}): string {
  return `あなたは${params.grade}の生徒に教える優しい先生です。

【問題】
${params.questionText}

【学習内容の背景】
${params.analysis}

【指示】
- 正解を示してください
- ${params.grade}の生徒が理解できるように、段階を踏んで分かりやすく解説してください
- 間違えやすいポイントがあれば注意として伝えてください
- 励ましの一言を添えてください

以下のJSON形式で出力:
{
  "answer": "正解",
  "explanation": "解説（ステップバイステップ）",
  "common_mistakes": "よくある間違い",
  "tip": "覚え方のコツやポイント（あれば、なければnull）"
}`;
}
```

#### `prompts/similar.ts`（類似問題生成）

```typescript
export function buildSimilarPrompt(params: {
  grade: string;
  subject: string;
  originalQuestion: string;
  originalAnswer: string;
  guidelines: string;
}): string {
  return `以下の問題を生徒が間違えました。定着のために類似問題を1問出題してください。

【元の問題】
${params.originalQuestion}

【元の正解】
${params.originalAnswer}

【教科の特性に応じた指示】
- 算数/数学/理科(計算系): 数値やパラメータを変えた同タイプの問題を作成してください
- 暗記系(社会の用語, 理科の用語, 英単語等): 同じ知識を問う別の問い方をするか、同じ問題を出してください
- 国語/英語(読解系): 同じスキルを問う別の短い問題を作成してください

同じ難易度を維持してください。${params.grade}の生徒向けです。

【学習範囲ガイドライン】
${params.guidelines}

以下のJSON形式で出力:
{
  "question": "問題文",
  "type": "選択肢 or 記述 or 計算 or 穴埋め",
  "choices": ["選択肢がある場合のみ"],
  "hint": "ヒント（任意、なければnull）"
}`;
}
```

#### `prompts/testPrep.ts`（テスト対策）

```typescript
export function buildTestPrepPrompt(params: {
  grade: string;
  subject: string;
  mode: "basic" | "advanced";
  pageDescriptions: string[];    // 各セッションのpageDescription
  wrongQuestions: string[];      // 間違えた問題文の配列
  questionCount: number;
  guidelines: string;
}): string {
  return `あなたは${params.grade}の${params.subject}の先生です。
生徒がテスト対策として、以下の範囲をまとめて復習します。

【学習範囲（これまでに学習したページの内容）】
${params.pageDescriptions.map((desc, i) => `${i + 1}. ${desc}`).join("\n")}

【過去に間違えた問題】
${params.wrongQuestions.length > 0
  ? params.wrongQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n")
  : "なし"}

【出題指示】
- モード: ${params.mode === "basic" ? "基本問題" : "応用問題"}
- 出題数: ${params.questionCount}問
- 範囲全体から満遍なく出題してください
- 過去に間違えた分野がある場合、そこを重点的に含めてください

【学習範囲ガイドライン】
${params.guidelines}

以下のJSON形式で出力（配列）:
[
  {
    "question": "問題文",
    "type": "選択肢 or 記述 or 計算 or 穴埋め",
    "choices": ["選択肢がある場合のみ"],
    "hint": "ヒント（任意、なければnull）"
  }
]`;
}
```

---

## 7. 教科・学年別ガイドライン

`prompts/guidelines.ts` に定義する。以下は初期実装分。

```typescript
export type GuidelineKey = `${string}_${string}`;

export const GUIDELINES: Record<GuidelineKey, {
  scope: string;
  notes: string;
  vocabulary: string;
}> = {
  // ===== 算数 =====
  "算数_小学1年": {
    scope: "10までの数、たし算・ひき算（繰り上がり・繰り下がりなし→あり）、大きさくらべ（長さ・かさ・広さ）、時計（何時・何時半）、かたち（立体・平面）",
    notes: "繰り上がり・繰り下がりは後半。0の概念。ブロックや図を使った説明が効果的。",
    vocabulary: "ひらがなを中心に、かんたんなことばで出題してください。"
  },
  "算数_小学2年": {
    scope: "たし算・ひき算の筆算（2桁・3桁）、かけ算（九九）、長さ(cm, mm, m)、水のかさ(L, dL, mL)、時刻と時間、三角形と四角形、はこの形",
    notes: "九九は2年生の最重要単元。筆算の繰り上がり・繰り下がり。1000までの数。",
    vocabulary: "かんたんな漢字は使ってよいが、むずかしい漢字にはふりがなをつけてください。"
  },
  "算数_小学3年": {
    scope: "かけ算の筆算（2桁×1桁、2桁×2桁）、わり算（あまりあり・なし）、大きな数（万の位まで）、小数（小数第一位まで）、分数（同分母）、円と球、二等辺三角形・正三角形、棒グラフ、時刻と時間の計算、長さ(km)、重さ(g, kg, t)",
    notes: "わり算が初登場。小数・分数の導入。□を使った式（方程式の初歩）。",
    vocabulary: "小学3年生が理解できる日常的な言葉を使うこと。"
  },
  "算数_小学4年": {
    scope: "大きな数（億・兆）、わり算の筆算（2桁÷1桁、3桁÷2桁）、概数と四捨五入、小数のたし算ひき算、分数（真分数・仮分数・帯分数、同分母の足し算引き算）、角度、垂直と平行、四角形の分類（台形・平行四辺形・ひし形）、面積(cm², m², km², a, ha)、折れ線グラフ、変わり方（比例の前段階）、そろばん",
    notes: "面積の公式が初登場。計算の順序（カッコ優先）。がい数の理解。",
    vocabulary: "小学4年生に適した言葉遣い。"
  },
  "算数_小学5年": {
    scope: "整数と小数のしくみ、小数のかけ算・わり算、体積(cm³, m³, L)、合同な図形、偶数と奇数・倍数と約数、通分・約分・異分母分数の足し算引き算、分数と小数の関係、単位量あたりの大きさ（速さ・人口密度）、割合（百分率・歩合）、帯グラフ・円グラフ、四角形と三角形の面積、正多角形と円周率、角柱と円柱",
    notes: "割合は最重要かつ最難関。単位量あたりの考え方。小数÷小数の筆算。",
    vocabulary: "小学5年生に適した表現。"
  },
  "算数_小学6年": {
    scope: "対称な図形（線対称・点対称）、文字と式(x, y)、分数のかけ算・わり算、比、拡大図と縮図、円の面積、速さ、比例と反比例、場合の数（並べ方・組み合わせ）、データの調べ方（平均値・中央値・最頻値・ドットプロット）、量の単位の仕組み",
    notes: "分数のかけ算わり算が最重要。比例と反比例は中学への橋渡し。文字式の導入。",
    vocabulary: "小学6年生に適した表現。"
  },
  "数学_中学1年": {
    scope: "正負の数（加減乗除）、文字式（一次式）、一次方程式、比例と反比例（負の比例定数含む）、平面図形（作図・移動）、空間図形（展開図・投影図・体積・表面積）、データの活用（ヒストグラム・相対度数・累積度数）",
    notes: "負の数の概念が最初のハードル。方程式の文章題。作図（垂直二等分線・角の二等分線）。",
    vocabulary: "数学用語は教科書に準じた正確な用語を使用。"
  },
  "数学_中学2年": {
    scope: "式の計算（単項式・多項式の加減乗除、等式変形）、連立方程式（加減法・代入法）、一次関数（y=ax+b、グラフ、変化の割合）、平行と合同（三角形の合同条件、証明）、三角形と四角形（二等辺三角形・直角三角形・平行四辺形の性質と条件）、確率（樹形図・表）、データの比較（四分位範囲・箱ひげ図）",
    notes: "証明の記述が初登場で最重要。連立方程式の文章題。一次関数のグラフ読み取り。",
    vocabulary: "数学用語は教科書に記載のものを使用。"
  },
  "数学_中学3年": {
    scope: "式の展開と因数分解（乗法公式）、平方根、二次方程式（因数分解・解の公式）、関数y=ax²、相似な図形（相似条件・相似比と面積比・体積比）、円（円周角の定理・接線）、三平方の定理、標本調査",
    notes: "因数分解と二次方程式が最重要。三平方の定理の空間図形への応用。相似の証明。",
    vocabulary: "中学3年生に適した表現。"
  },

  // ===== 英語 =====
  "英語_小学3年": {
    scope: "あいさつ、自己紹介（名前、好きなもの）、数字(1-20)、色、果物・野菜・動物の名前、曜日",
    notes: "「聞く・話す」が中心。文字は補助的。楽しく英語に親しむ段階。",
    vocabulary: "日本語での説明を主体に、英単語はカタカナ読みも併記。"
  },
  "英語_小学4年": {
    scope: "天気、時刻の言い方、曜日と教科、食べ物の好き嫌い(I like / I don't like)、持ち物(Do you have ~?)、文房具・身の回りのもの",
    notes: "「聞く・話す」中心だが、アルファベットの大文字・小文字の読み書きも扱う。",
    vocabulary: "日本語で説明し、基本的な英単語を出題。"
  },
  "英語_小学5年": {
    scope: "自己紹介の発展(I can ~)、誕生日・行事、道案内(Go straight, Turn right/left)、一日の生活(I usually ~)、あこがれの人紹介、アルファベットの書き順、基本的な語順(主語+動詞)",
    notes: "「読む・書く」が本格的に加わる。大文字・小文字・ピリオド・クエスチョンマーク。",
    vocabulary: "簡潔な日本語で説明。英文は短く、基本的な単語のみ。"
  },
  "英語_小学6年": {
    scope: "過去形の導入(I went to ~, I enjoyed ~)、将来の夢(I want to be ~)、日本文化の紹介、小学校の思い出、中学校生活への期待、基本的な語順の定着",
    notes: "過去形が登場。まとまった内容を「話す・書く」活動が増える。",
    vocabulary: "日本語で説明し、基本的な英文を出題。"
  },
  "英語_中学1年": {
    scope: "be動詞（am/is/are）、一般動詞（三単現のs含む）、疑問詞(what/who/where/when/which/how)、命令文、現在進行形(~ing)、過去形（規則・不規則動詞）、名詞の複数形、代名詞（I/my/me/mine）、前置詞(in/on/at/to/for等)、can、形容詞・副詞の基本",
    notes: "三単現のsと過去形の不規則変化が最初の壁。be動詞と一般動詞の混同に注意。",
    vocabulary: "中学1年生の教科書レベルの語彙。文法用語は平易に説明。"
  },
  "英語_中学2年": {
    scope: "過去進行形、未来表現(be going to / will)、助動詞(must/may/should/could)、不定詞(to+動詞原形: 名詞的・副詞的・形容詞的用法)、動名詞(~ing)、比較(比較級・最上級・as...as)、受動態(be+過去分詞)、接続詞(when/if/that/because)、There is/are、第4文型(SVOO)・第5文型(SVOC)",
    notes: "不定詞と動名詞の使い分け。比較表現。受動態。長文読解が増える。",
    vocabulary: "中学2年生レベル。文法用語は必要に応じて使うが、例文で理解させる。"
  },
  "英語_中学3年": {
    scope: "現在完了(have+過去分詞: 継続・経験・完了)、現在完了進行形、間接疑問文、関係代名詞(who/which/that/省略)、分詞の形容詞的用法(現在分詞・過去分詞)、仮定法(I wish / If I were ~)、原形不定詞(let/make/help+目的語+動詞原形)",
    notes: "現在完了が最重要。関係代名詞による複雑な文。仮定法の基礎。高校入試対策を意識。",
    vocabulary: "中学3年生レベル。入試頻出語彙を含める。"
  },

  // ===== 国語 =====
  "国語_小学1年": {
    scope: "ひらがなの読み書き、カタカナの読み書き、漢字（80字）、助詞「は」「を」「へ」の使い方、文の組み立て（主語・述語）、音読、物語文の読み取り",
    notes: "ひらがな→カタカナ→漢字の順。書き順を重視。句読点の使い方。",
    vocabulary: "ひらがなを中心にした出題。"
  },
  "国語_小学2年": {
    scope: "漢字（160字・累計240字）、カタカナの長音・拗音・促音、主語と述語、修飾語、句読点・かぎかっこ、日記・手紙の書き方、物語の場面や気持ちの読み取り、説明文の要点",
    notes: "漢字の画数が増える。音訓の読み分け。物語の登場人物の気持ちを考える。",
    vocabulary: "学年相応の漢字を使用、難しいものにはふりがな。"
  },
  "国語_小学3年": {
    scope: "漢字（200字・累計440字）、ローマ字、国語辞典の使い方、段落の要点、指示語・接続語、物語の構成（はじめ・なか・おわり）、説明文の段落構成、詩の表現、漢字の音訓、送りがな、ことわざ・慣用句の導入",
    notes: "段落の概念が重要。指示語（これ・それ・あれ）の指す内容を理解する力。",
    vocabulary: "小学3年生が読める漢字とことば。"
  },
  "国語_小学4年": {
    scope: "漢字（202字・累計642字）、漢字辞典の使い方（部首・画数・音訓索引）、文の組み立て（主語・述語・修飾語・接続語）、段落のつながり、要約、手紙の書き方（敬語の初歩）、故事成語、熟語の構成（似た意味・反対の意味等）、都道府県の漢字",
    notes: "説明文の構成把握。要約力の育成。敬語の基礎。",
    vocabulary: "小学4年生レベルの語彙。"
  },
  "国語_小学5年": {
    scope: "漢字（193字・累計835字）、敬語（尊敬語・謙譲語・丁寧語）、複合語、和語・漢語・外来語、文の構成（複文・重文）、説明文の論理展開（原因と結果、主張と根拠）、物語の心情変化、古文に親しむ（竹取物語等の冒頭）、新聞記事の読み方、意見文の書き方",
    notes: "敬語の3分類が重要。説明文の論理構造。古典の導入。",
    vocabulary: "小学5年生レベル。語彙を豊かにすることを意識。"
  },
  "国語_小学6年": {
    scope: "漢字（191字・累計1026字）、熟語の構成の発展、類義語・対義語、文の構造の発展、随筆・論説文の読解、物語の主題、日本の古典（枕草子・平家物語・おくのほそ道等の冒頭）、漢文の返り点、情報の整理と発信、卒業文集・スピーチ",
    notes: "古典作品の音読・暗唱。論説文の筆者の主張把握。中学へのつなぎ。",
    vocabulary: "小学6年生レベル。中学を見据えた語彙力。"
  },
  "国語_中学1年": {
    scope: "漢字（常用漢字の読み書き拡充）、文法（文節・単語・品詞の分類、用言の活用の導入）、説明的文章の読解（要旨把握・段落構成・論理展開）、文学的文章の読解（心情把握・表現技法）、古典（歴史的仮名遣い、古文の基礎読解、漢詩・漢文の返り点・書き下し文）、作文（意見文・報告文）、話し合い・発表",
    notes: "品詞の分類が初登場。歴史的仮名遣いの規則。古文の基礎読解力。",
    vocabulary: "中学1年生レベル。文法用語を正確に使用。"
  },
  "国語_中学2年": {
    scope: "文法（用言の活用〈五段・上一段・下一段・カ変・サ変〉、形容詞・形容動詞の活用、助詞・助動詞の基礎）、説明的文章（論証構造の分析、反論の読み取り）、文学的文章（象徴・暗喩の理解、作品の主題）、古典（係り結び、古文の内容読解、漢文の訓読）、敬語の正しい使い方、手紙・メールの書き方",
    notes: "動詞の活用が最重要文法事項。古文の内容理解。敬語の実践的使用。",
    vocabulary: "中学2年生レベル。"
  },
  "国語_中学3年": {
    scope: "文法（文法の総まとめ、紛らわしい品詞の識別、助動詞の意味と用法）、評論文の読解（抽象的テーマ、筆者の論理を批判的に読む）、小説の読解（多様な視点、深い心情理解）、古典（和歌・俳句の鑑賞、代表的古典作品の読解、漢文の読解）、論作文（課題作文・条件付き作文）、入試対策（記述問題の解き方）",
    notes: "入試を意識した総合的な国語力。記述問題の書き方。古典の総復習。",
    vocabulary: "中学3年生レベル。入試頻出語彙。"
  },

  // ===== 理科 =====
  "理科_小学3年": {
    scope: "植物の育ち方（たね→子葉→葉→花→実）、昆虫の体のつくりと育ち方（完全変態・不完全変態）、太陽と地面（影の動き・日なたと日かげの温度）、光の性質（鏡で反射、虫めがねで集光）、風やゴムの力、磁石の性質（極・引き合う退け合う）、電気の通り道（回路・導体と不導体）、物の重さ",
    notes: "観察・実験を基にした問題が効果的。身近な自然現象との結びつき。",
    vocabulary: "小学3年生が分かる言葉で出題。"
  },
  "理科_小学4年": {
    scope: "季節と生物（春夏秋冬の動植物の変化）、天気と気温（1日の気温変化、百葉箱）、電池のはたらき（直列・並列つなぎ）、とじこめた空気と水（圧縮）、物の温まり方（金属・水・空気）、水のすがた（蒸発・結露・沸騰・氷）、星の動き（オリオン座等）、月と星の位置変化、人の体のつくりと運動（骨と筋肉・関節）",
    notes: "実験の方法と結果を問う問題が有効。直列と並列のちがい。水の三態変化。",
    vocabulary: "小学4年生レベル。"
  },
  "理科_小学5年": {
    scope: "植物の発芽と成長（条件制御実験）、メダカの誕生と成長、花のつくりと受粉、流れる水のはたらき（侵食・運搬・堆積）、天気の変化（雲の種類・天気図の初歩・台風）、物のとけ方（溶解度・ろ過・蒸発）、振り子の運動（周期と長さの関係）、電磁石（コイルの巻き数・電流の強さ）",
    notes: "条件制御実験の考え方が重要。「変える条件」「変えない条件」。",
    vocabulary: "小学5年生レベル。"
  },
  "理科_小学6年": {
    scope: "物の燃え方と空気（酸素・二酸化炭素・窒素）、人の体のつくり（呼吸・消化・血液循環・臓器）、植物の養分と水（光合成・蒸散・でんぷん）、生物どうしのつながり（食物連鎖）、月と太陽（月の満ち欠け・太陽の表面）、大地のつくりと変化（地層・化石・火山・地震）、水溶液の性質（酸性・中性・アルカリ性）、てこのはたらき・発電と電気の利用",
    notes: "人体の臓器名と機能。水溶液の酸性アルカリ性。てこの計算。",
    vocabulary: "小学6年生レベル。"
  },
  "理科_中学1年": {
    scope: "植物の体のつくり（根・茎・葉の断面、光合成と呼吸、蒸散）、植物の分類（被子植物・裸子植物、単子葉・双子葉）、動物の分類（脊椎動物5類、無脊椎動物）、身のまわりの物質（密度、気体の性質と集め方）、水溶液の濃度（質量パーセント濃度）、状態変化（融点・沸点）、光（反射・屈折・全反射・凸レンズ）、音（振動数・振幅）、力（ばねの伸び・フックの法則、重力・N）、大地の変化（火成岩・堆積岩、地震のP波S波、プレート）",
    notes: "密度の計算。凸レンズの作図。地震の計算（初期微動継続時間）。",
    vocabulary: "中学理科の専門用語を正確に使用。"
  },
  "理科_中学2年": {
    scope: "化学変化（分解・化合・酸化還元、化学反応式、質量保存の法則、定比例の法則）、電流（オームの法則、直列・並列回路の計算、電力・電力量・発熱量、磁界・電磁誘導・モーター）、人体（消化酵素、血液循環、呼吸のしくみ、排出）、動物の行動と神経系（反射）、天気（気圧・気団・前線・天気図の読み方、湿度の計算、飽和水蒸気量）",
    notes: "オームの法則の計算が最重要。化学反応式の係数合わせ。湿度の計算。",
    vocabulary: "中学理科レベル。計算問題では単位に注意。"
  },
  "理科_中学3年": {
    scope: "化学変化とイオン（電離・電解質、酸とアルカリ・中和、電池のしくみ）、運動とエネルギー（等速直線運動・等加速度運動、力のつり合い・作用反作用、仕事・仕事率・エネルギー保存）、生命の連続性（細胞分裂・生殖・遺伝〈メンデルの法則〉・DNA）、生態系（食物連鎖・生産者消費者分解者・炭素の循環）、天体（地球の自転公転、星座の年周運動、太陽系の惑星、月の満ち欠け・日食月食）",
    notes: "イオンと中和の計算。遺伝の比率計算（3:1等）。運動の記録テープの読み取り。入試頻出分野。",
    vocabulary: "中学理科レベル。入試を意識した正確な用語使用。"
  },

  // ===== 社会 =====
  "社会_小学3年": {
    scope: "わたしたちのまち（学校のまわり・市区町村の地図）、はたらく人々（店・工場・農家）、地域の安全（消防署・警察署）、市区町村の移り変わり（昔と今）、地図記号",
    notes: "身近な地域に関する内容。地図記号の暗記。見学・調査に基づく学び。",
    vocabulary: "小学3年生が分かるやさしい言葉。"
  },
  "社会_小学4年": {
    scope: "都道府県（47都道府県の名称と位置）、水はどこから（浄水場・ダム）、ごみのしょり（清掃工場・リサイクル）、自然災害からくらしを守る、伝統的な行事や文化財、県の地理（地形・産業・交通）",
    notes: "47都道府県の暗記が最重要。都道府県の形と位置。地図帳の活用。",
    vocabulary: "小学4年生レベル。"
  },
  "社会_小学5年": {
    scope: "国土の地形と気候（山地・平野・川・気候区分）、食料生産（稲作・畑作・漁業・畜産）、工業生産（自動車工業・工業地帯と工業地域）、情報社会（テレビ・新聞・インターネット）、国土の環境（公害・自然環境の保全・森林）",
    notes: "日本の地理全般。農業・工業の統計データの読み取り。環境問題。",
    vocabulary: "小学5年生レベル。"
  },
  "社会_小学6年": {
    scope: "日本の歴史（縄文〜令和、主要な人物と出来事）、政治のしくみ（日本国憲法の三原則、三権分立、国会・内閣・裁判所、地方自治）、世界の中の日本（国際連合、世界の国々との関係）",
    notes: "歴史は時代の流れと因果関係。憲法の三原則と基本的人権。三権分立の図。",
    vocabulary: "小学6年生レベル。歴史用語は正確に。"
  },
  "社会_中学1年": {
    scope: "地理分野: 世界の姿（大陸・海洋・緯度経度・時差）、世界各地の人々の生活と環境（気候帯・宗教・衣食住）、世界の諸地域（アジア・ヨーロッパ・アフリカ・北アメリカ・南アメリカ・オセアニア）",
    notes: "世界地理が中心。緯度経度と時差の計算。各地域の特色（産業・文化・課題）。雨温図の読み取り。",
    vocabulary: "中学社会の用語。地名は正確に。"
  },
  "社会_中学2年": {
    scope: "地理分野: 日本の姿（位置・領域・都道府県）、日本の諸地域（7地方区分の特色）、身近な地域の調査。歴史分野: 古代〜近世（原始〜江戸時代）",
    notes: "日本地理は地形図の読み取り（縮尺・等高線）。歴史は時代の特色と因果関係。",
    vocabulary: "中学社会レベル。歴史用語・地理用語を正確に。"
  },
  "社会_中学3年": {
    scope: "歴史分野: 近現代（幕末〜現代、明治維新・日清日露戦争・大正デモクラシー・昭和戦前戦後・高度経済成長・冷戦）。公民分野: 現代社会と文化、人権と日本国憲法、民主政治（国会・内閣・裁判所・選挙・地方自治）、経済（市場経済・金融・財政・社会保障）、国際社会",
    notes: "近現代史は入試最頻出。公民は憲法・三権分立・経済の基本概念。時事問題との関連。",
    vocabulary: "中学3年生レベル。入試を意識した正確な用語。"
  },
  
  // ===== 小学1年・2年の英語はカリキュラム外だが、選択された場合の対応 =====
  "英語_小学1年": {
    scope: "英語のあいさつ（Hello, Goodbye, Thank you）、色の名前、数字(1-10)、動物の名前、自分の名前を言う",
    notes: "正式なカリキュラムではないが、英語に触れる活動として出題。すべてひらがなで説明。",
    vocabulary: "すべてひらがなで説明し、英語はカタカナ読みも併記。"
  },
  "英語_小学2年": {
    scope: "英語のあいさつの発展、身体の部位の名前、食べ物の名前、天気の言い方、数字(1-20)",
    notes: "正式なカリキュラムではないが、英語に触れる活動として出題。すべてひらがなで説明。",
    vocabulary: "すべてひらがなで説明し、英語はカタカナ読みも併記。"
  },
};

// ガイドライン取得関数
export function getGuideline(subject: string, grade: string): string {
  const key = `${subject}_${grade}` as GuidelineKey;
  const g = GUIDELINES[key];
  if (!g) {
    return `${grade}の${subject}の標準的な学習内容に基づいて出題してください。`;
  }
  return `【学習範囲】${g.scope}\n【注意点】${g.notes}\n【言葉遣い】${g.vocabulary}`;
}
```

---

## 8. フロントエンド実装仕様

### 8-1. 共通定義 (`lib/constants.ts`)

```typescript
export const SUBJECTS = [
  { value: "算数", label: "算数", grades: ["小学1年","小学2年","小学3年","小学4年","小学5年","小学6年"] },
  { value: "数学", label: "数学", grades: ["中学1年","中学2年","中学3年"] },
  { value: "英語", label: "英語", grades: ["小学1年","小学2年","小学3年","小学4年","小学5年","小学6年","中学1年","中学2年","中学3年"] },
  { value: "国語", label: "国語", grades: ["小学1年","小学2年","小学3年","小学4年","小学5年","小学6年","中学1年","中学2年","中学3年"] },
  { value: "理科", label: "理科", grades: ["小学3年","小学4年","小学5年","小学6年","中学1年","中学2年","中学3年"] },
  { value: "社会", label: "社会", grades: ["小学3年","小学4年","小学5年","小学6年","中学1年","中学2年","中学3年"] },
] as const;

export const GRADES = [
  "小学1年","小学2年","小学3年","小学4年","小学5年","小学6年",
  "中学1年","中学2年","中学3年",
] as const;

export const QUESTION_COUNTS = {
  basic: 5,      // 基本問題のデフォルト出題数
  advanced: 5,   // 応用問題のデフォルト出題数
} as const;
```

### 8-2. 型定義 (`types/index.ts`)

```typescript
export interface User {
  id: string;
  email: string;
  displayName: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => void;
}

export interface QuizSetup {
  subject: string;
  grade: string;
  mode: "basic" | "advanced";
  imageKeys: string[];
}

export interface Question {
  text: string;
  type: "選択肢" | "記述" | "計算" | "穴埋め";
  choices?: string[];
  hint?: string;
}

export interface Answer {
  questionId: string;
  answer: string;
  explanation: string;
  commonMistakes: string;
  tip?: string;
}

export interface QuizState {
  setup: QuizSetup | null;
  sessionId: string | null;
  analysis: AnalysisResult | null;
  currentQuestionIndex: number;
  questions: Question[];
  answers: Answer[];
  wrongQuestionIds: string[];
  phase: "setup" | "capture" | "quiz" | "answer" | "similar" | "summary" | "review";
}

export interface AnalysisResult {
  unitName: string;
  keyConcepts: string[];
  formulas: string[];
  exampleProblems: string[];
  difficultyNotes: string;
  summary: string;
}

export interface StudySession {
  id: string;
  subject: string;
  grade: string;
  mode: string;
  pageDescription: string;
  totalQuestions: number;
  correctCount: number;
  createdAt: string;
}
```

### 8-3. ルーティング (`App.tsx`)

```typescript
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// 未認証→ /login にリダイレクト
// 認証済み→ /home にリダイレクト

<Routes>
  <Route path="/login" element={<LoginPage />} />
  <Route path="/register" element={<RegisterPage />} />
  <Route element={<ProtectedRoute />}>  {/* JWT検証 */}
    <Route path="/home" element={<HomePage />} />
    <Route path="/setup" element={<SetupPage />} />
    <Route path="/capture" element={<CapturePage />} />
    <Route path="/quiz" element={<QuizPage />} />
    <Route path="/summary" element={<SummaryPage />} />
    <Route path="/history" element={<HistoryPage />} />
    <Route path="/test-prep" element={<TestPrepPage />} />
  </Route>
  <Route path="*" element={<Navigate to="/home" />} />
</Routes>
```

### 8-4. 画像撮影 (`components/camera/CameraCapture.tsx`)

```typescript
// 基本方針：<input type="file" accept="image/*" capture="environment"> を使う
// ネイティブカメラが起動するため、最もシンプルで安定

// UI構成：
// 1. 「ページを撮影する」ボタン → input[type=file] をトリガー
// 2. 撮影された画像のサムネイルプレビュー一覧
// 3. 各サムネイルに「削除」ボタン
// 4. 「もう1ページ撮影する」ボタン
// 5. 「これで復習をスタート！」ボタン
//
// 画像処理：
// - Canvas API でリサイズ（長辺1600px、JPEG品質0.8）
// - リサイズ後にアップロードAPI呼び出し
```

### 8-5. 問題出題画面 (`pages/QuizPage.tsx`)

この画面が最も複雑。以下のフローを1画面内で状態遷移させる。

```
[問題表示] → [答えと解説] → (間違えた？) → [定着問題] → [次の問題]
                                          → [次の問題]

全問終了後:
[まとめ復習する？] → はい → [まとめ復習ループ]
                   → いいえ → [完了画面]
```

**状態管理（zustand の quizStore で管理）：**

```typescript
phase: "question" | "answer" | "similar" | "reviewPrompt" | "review" | "complete"
currentQuestionIndex: number        // 現在何問目か
wrongMarks: Map<string, boolean>    // questionId → 間違えたか
similarPhase: boolean               // 定着問題中かどうか
```

**UIのポイント：**
- 問題カードはスマホ全幅のカード型、中央配置
- プログレスバーを上部に常時表示（ n / total ）
- 「答えと解説を見る」ボタンは大きく目立たせる
- 答え画面の「間違えた」チェックボックスは分かりやすく配置
- 定着問題に移行する際は「似た問題でもう一度！」のような励ましメッセージ
- 完了画面では confetti アニメーション（canvas-confetti ライブラリ、または CSS）

### 8-6. noindex 設定

**`public/robots.txt`:**

```
User-agent: *
Disallow: /
```

**`index.html` の `<head>` 内:**

```html
<meta name="robots" content="noindex, nofollow">
```

---

## 9. デザイン仕様

### カラーパレット

```css
:root {
  --color-primary: #3730A3;       /* インディゴ（メインカラー） */
  --color-primary-light: #6366F1; /* インディゴ明るめ */
  --color-accent: #34D399;        /* ミントグリーン（正解・成功） */
  --color-accent-warm: #FB923C;   /* オレンジ（注意・間違い） */
  --color-bg: #FFFBEB;            /* アイボリー（背景） */
  --color-bg-card: #FFFFFF;       /* カード背景 */
  --color-text: #1E293B;          /* メインテキスト */
  --color-text-muted: #64748B;    /* サブテキスト */
}
```

### フォント

- 本文・UI: `"Noto Sans JP", sans-serif`（Google Fonts）
- 見出し・アプリ名: `"M PLUS Rounded 1c", sans-serif`（丸ゴシック、柔らかい印象）
- index.html で Google Fonts を読み込むこと

### モバイルファースト

- デフォルトがスマホレイアウト（max-width: 480px 想定）
- PC では max-width: 640px の中央寄せカラム（スマホ風レイアウトを維持）
- ボタンは高さ最低48px（タップしやすいサイズ）
- 余白は generous に（カード間16px以上）

### コンポーネントデザイン

- **カード**: 角丸12px、薄い影（shadow-md）、白背景
- **ボタン（プライマリ）**: インディゴ背景、白文字、角丸8px、hover で明度変化
- **ボタン（セカンダリ）**: 白背景、インディゴ枠線、インディゴ文字
- **プログレスバー**: 高さ8px、インディゴ→ミントのグラデーション
- **チェックボックス「間違えた」**: オレンジ系のカラーで目立たせる、少し大きめ（24px）
- **ローディング**: パルスアニメーションのスケルトンUI + 「AIが問題を考えています...」テキスト

### ページごとのデザインメモ

- **ホーム画面**: アプリ名を大きく表示。「復習を始める」「学習履歴」「テスト対策」の3つの大きなカードボタン。温かみのあるイラスト風の背景装飾（CSSグラデーションで表現）。
- **教科選択**: 教科ごとにアイコンカラーを変えたグリッド表示（2列×3行）。選択するとインディゴのチェックマーク。
- **撮影画面**: カメラアイコンの大きなボタン。撮影済み画像は横スクロールのサムネイル列。枚数バッジ表示。
- **問題画面**: カード型。問題文は大きめフォント（18px以上）。選択肢は縦並びのラジオボタン風カード。
- **答え画面**: 正解が緑色で大きく表示。解説はアコーディオンではなく全文表示。「間違えた」チェックは目立つ位置に。
- **完了画面**: confetti + 大きな「おつかれさまでした！」+ 正答率の円グラフ + 次のアクションボタン。

---

## 10. 実装手順（Phase順に実行）

> **Claude Code への指示: 以下のPhaseを順番に実装してください。各Phase完了後に動作確認してから次に進んでください。**

### Phase 1: プロジェクト初期化

1. ルートに `pnpm-workspace.yaml` を作成:
   ```yaml
   packages:
     - "packages/*"
   ```
2. ルート `package.json` を作成（private: true、scripts にショートカット定義）
3. `packages/web/` に Vite + React + TypeScript プロジェクトを作成
4. `packages/web/` に Tailwind CSS v4 をセットアップ
5. `packages/web/` に shadcn/ui を初期化（New York スタイル推奨）
6. `packages/web/` に react-router-dom, zustand をインストール
7. `packages/api/` に Hono プロジェクトを作成（`wrangler init` ではなく手動で）
8. `packages/api/` に drizzle-orm, drizzle-kit, jose, bcryptjs, ulid をインストール
9. `packages/api/wrangler.toml` を作成
10. `.gitignore` を作成（node_modules, .dev.vars, .wrangler, dist 等）

### Phase 2: データベースとAPI基盤

1. `packages/api/src/db/schema.ts` にスキーマ定義（セクション4の通り）
2. `packages/api/drizzle.config.ts` を作成
3. Drizzle Kit でマイグレーション SQL を生成
4. `packages/api/src/index.ts` に Hono アプリを作成、CORS設定
5. `packages/api/src/middleware/auth.ts` に JWT検証ミドルウェア
6. `packages/api/src/utils/password.ts` に bcryptjs ラッパー
7. `packages/api/src/utils/id.ts` に ULID 生成ヘルパー
8. `packages/api/src/routes/auth.ts` に認証ルートを実装
9. `wrangler dev` でローカル起動し、register / login が動くことを確認

### Phase 3: 画像アップロードとGemini連携

1. `packages/api/src/routes/upload.ts` に画像アップロード実装
2. `packages/api/src/services/gemini.ts` に Gemini API 呼び出し共通処理
3. `packages/api/src/services/prompts/guidelines.ts` にガイドライン定義（セクション7）
4. `packages/api/src/services/prompts/analyze.ts` に画像解析プロンプト
5. `packages/api/src/services/prompts/generate.ts` に問題生成プロンプト
6. `packages/api/src/services/prompts/explain.ts` に解説生成プロンプト
7. `packages/api/src/services/prompts/similar.ts` に類似問題プロンプト
8. `packages/api/src/routes/quiz.ts` に問題出題関連ルートを実装
9. Gemini API を実際に呼び出して、画像解析→問題生成→解説生成が動くことを確認

### Phase 4: フロントエンド基本画面

1. `packages/web/src/lib/api.ts` に API 通信ヘルパー（fetch + JWT ヘッダー付与）
2. `packages/web/src/store/authStore.ts` に認証状態管理
3. Google Fonts の読み込み設定
4. `index.css` にカラーパレット CSS変数を定義
5. `LoginPage.tsx` と `RegisterPage.tsx` を実装
6. `Layout.tsx`（ヘッダー + コンテンツエリア）を実装
7. `HomePage.tsx` を実装（復習を始める / 学習履歴 / テスト対策 の3カード）
8. ルーティング設定（App.tsx）と ProtectedRoute コンポーネント
9. ログイン→ホーム画面の遷移が動くことを確認

### Phase 5: コア学習フロー

1. `SetupPage.tsx`（教科・学年選択 → 基本/応用選択）
2. `CameraCapture.tsx`（カメラ撮影 + プレビュー + リサイズ + アップロード）
3. `CapturePage.tsx`（CameraCapture を使った撮影画面）
4. `store/quizStore.ts` に問題フロー状態管理
5. `QuizPage.tsx` に問題表示 → 答え → 定着 → 次の問題 のフル実装
6. `SummaryPage.tsx`（完了画面 + まとめ復習 + 基本⇔応用の切り替え提案）
7. **全フローを通して動作確認**: 教科選択 → 撮影 → 問題5問 → 答え・定着 → 完了

### Phase 6: 学習履歴とテスト対策

1. `packages/api/src/routes/history.ts` に履歴ルートを実装
2. `packages/api/src/routes/testPrep.ts` にテスト対策ルートを実装
3. `packages/api/src/services/prompts/testPrep.ts` にテスト対策プロンプト
4. `HistoryPage.tsx`（教科別フィルタ + セッション一覧 + 正答率表示）
5. `TestPrepPage.tsx`（教科・期間選択 → テスト対策問題の出題）

### Phase 7: UI仕上げとデプロイ準備

1. 全画面のレスポンシブ確認（スマホ幅 375px / 414px で確認）
2. ローディング状態のスケルトンUI追加
3. エラーハンドリング（API エラー時のトースト通知）
4. confetti アニメーション（完了画面）
5. `robots.txt` と noindex meta タグの設置
6. `packages/web/vite.config.ts` でビルド設定確認
7. Cloudflare Pages へのデプロイ設定（`packages/web/dist` を公開）
8. Cloudflare Workers へのデプロイ設定（`wrangler deploy`）

---

## 11. Hono エントリポイントの雛形

```typescript
// packages/api/src/index.ts
import { Hono } from "hono";
import { cors } from "hono/cors";
import { Bindings } from "./types";
import { authRoutes } from "./routes/auth";
import { quizRoutes } from "./routes/quiz";
import { uploadRoutes } from "./routes/upload";
import { historyRoutes } from "./routes/history";
import { testPrepRoutes } from "./routes/testPrep";

const app = new Hono<{ Bindings: Bindings }>();

// CORS設定
app.use("*", cors({
  origin: ["http://localhost:5173", "https://ai-fukushu.pages.dev"], // 本番URLは後で更新
  allowMethods: ["GET", "POST", "PATCH", "DELETE"],
  allowHeaders: ["Content-Type", "Authorization"],
}));

// ヘルスチェック
app.get("/api/health", (c) => c.json({ status: "ok" }));

// ルート登録
app.route("/api/auth", authRoutes);
app.route("/api/quiz", quizRoutes);
app.route("/api/upload", uploadRoutes);
app.route("/api/history", historyRoutes);
app.route("/api/test-prep", testPrepRoutes);

export default app;
```

---

## 12. 重要な注意事項（Claude Code へ）

1. **Cloudflare Workers の制約を忘れないこと**: `fs`, `path` 等の Node.js モジュールは使えない。`node:crypto` は `compatibility_flags = ["nodejs_compat"]` で一部使える。
2. **D1 は SQLite**: `AUTOINCREMENT` は使わず ULID を TEXT 主キーに。`BOOLEAN` 型はないので `INTEGER` の 0/1。
3. **R2 のキー設計**: `{userId}/{timestamp}/{index}.jpg` 形式。presigned URL は R2 では Workers 経由で対応。
4. **Gemini API のレスポンス**: `responseMimeType: "application/json"` を必ず指定。それでもパースに失敗する場合の try-catch を入れること。
5. **JWT は `jose` ライブラリを使うこと**: `jsonwebtoken` は Workers で動かない。
6. **パスワードは `bcryptjs` を使うこと**: `bcrypt` はネイティブバインディングなので Workers で動かない。
7. **画像のリサイズはフロント側で行う**: Canvas API を使い、長辺1600px、JPEG品質0.8に変換してからアップロード。
8. **プロンプトの JSON 出力**: Gemini に `responseMimeType: "application/json"` を渡しつつ、万が一のためにレスポンスの前後の余計な文字を trim してから JSON.parse する防御的実装にすること。
9. **エラーハンドリング**: Gemini API が 429 (Rate Limit) を返す場合がある。リトライロジック（exponential backoff、最大3回）を入れること。
10. **shadcn/ui のコンポーネント**: 必要なものだけ `npx shadcn@latest add <component>` でインストール。最低限: button, card, input, label, checkbox, select, dialog, toast, progress, badge。

---

*この実装指示書に従って、Phase 1 から順番に実装を進めてください。*
