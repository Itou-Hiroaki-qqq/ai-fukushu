# ai-fukushu プロジェクト

## プロジェクト概要
- 教科書・ドリルの画像をAIが解析し、問題を出題・解説する復習アプリ
- 対象: 小学1年〜中学3年、主要5教科
- AI: Gemini 2.5 Flash API (`gemini-2.5-flash`)

## 技術スタック
- モノレポ: pnpm workspaces
- フロント: Vite 7 + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui
- ルーティング: React Router v7, 状態管理: zustand
- API: Hono v4 on Cloudflare Workers
- DB: Cloudflare D1 (SQLite) + Drizzle ORM
- ストレージ: Cloudflare R2
- 認証: JWT (jose) + bcryptjs

## ディレクトリ構成
- `packages/web/` - フロントエンド (Vite + React)
- `packages/api/` - バックエンドAPI (Hono + Workers)

## デプロイ情報
- API: https://ai-fukushu-api.chiteijin315.workers.dev
- Web: https://ai-fukushu-web.pages.dev
- D1 database_id: 84d433aa-431b-4fde-88a6-6571cfe2d3e2
- CORS: origin = ai-fukushu-web.pages.dev

## デプロイコマンド
```bash
# API
cd packages/api && pnpm run deploy

# Web (ビルド→デプロイ)
cd packages/web && pnpm run build
packages/api/node_modules/.bin/wrangler pages deploy dist --project-name=ai-fukushu-web --branch=main
```

## 注意事項
- Tailwind v4構文: `bg-(--var)` / `font-display` / `bg-linear-to-r` / `max-w-160`
- .env.production に VITE_API_URL=https://ai-fukushu-api.chiteijin315.workers.dev が必要（設定済み）
- Gemini JSON応答のMarkdownコードフェンス除去済み (callGeminiWithRetry内)

## 完了した動作確認項目
- 認証（登録・ログイン・ログアウト）: OK
- ホーム画面（3カード表示・ニックネーム表示）: OK
- 復習フロー全体: OK
  - 教科選択→学年選択→撮影→AI解析→出題（モード選択は廃止済み）
  - 1問ずつ出題、答えを見る、正解/不正解選択、4アクションボタン
  - 「もう一度似た問題」「さらに別の問題」「別のページ/部分をやる」「今日の復習はこれで終わり」
- 問題数カウンター: OK（3つのボタンすべてで加算、別ページでも継続）
- 結果画面（円グラフ）: OK（全ページ分の合計を表示、「基本モード」表示削除済み）
- 「もう一度復習する」: 撮影画面へ遷移、問題数1からリセット: OK
- 学習履歴: OK（結果画面から登録、カード形式で教科書ページ範囲表示）
- テスト対策: OK（ページ範囲ベース、基本/応用モード、analysisDataによる精度向上）

## 学習履歴の仕組み（2026-03-13 実装）
- 結果画面（SummaryPage）→「学習履歴に登録する」→ HistoryRegisterPage
- 教科書の上/下巻、ページ範囲（開始〜終了）を入力して登録
- HistoryPageはシンプルなカード表示（教科、学年、日付、結果、教科書ページ範囲）
- 詳細展開機能は廃止済み
- API: POST /api/history/register, GET /api/history（pageFromがnullでないもののみ返す）

## テスト対策の仕組み（2026-03-13 実装）
- 日付ベース → 教科書ページ範囲ベースに変更
- 上/下巻選択、ページ範囲入力、基本/応用モード選択、問題数設定
- analysisDataカラム（JSON）で復習時の画像解析結果（unitName, keyConcepts, formulas等）を保存
- テスト対策時にanalysisDataを展開してプロンプトに渡し、範囲内の問題のみ出題
- 過去のセッション（analysisDataなし）はpageDescriptionにフォールバック

## DBスキーマ（studySessions追加カラム）
- `analysis_data` TEXT NULL - 画像解析結果JSON（unitName, keyConcepts, formulas, exampleProblems, difficultyNotes）
- `textbook_volume` TEXT NULL - 教科書の上/下
- `page_from` INTEGER NULL - 教科書開始ページ
- `page_to` INTEGER NULL - 教科書終了ページ

## quizStore の主要アクション（packages/web/src/store/quizStore.ts）
- `reset()`: 全リセット（ホームへ戻る時）
- `resetForNewPage()`: 別ページへ（answers/wrongQuestionIds保持、imageKeysクリア、globalQuestionNumber継続）
- `startNewSession()`: もう一度復習（setup保持・imageKeysクリア、全リセット・問題数1から）
- `partialReset()`: 現在未使用（imageKeys保持して再解析フロー用だったが startNewSession に置き換え）
- `globalQuestionNumber`: ページをまたいで問題数を継続するためのストア管理
- `sessionAnswerStart`: 現在セッションの答え開始インデックス（handleComplete で使用）

## QuizPage のフロー（packages/web/src/pages/QuizPage.tsx）
- `questionNumber`: ローカルstate、マウント時に `store.globalQuestionNumber` で初期化
- `handleSimilar`: カウントアップ + similar API呼び出し
- `handleNextQuestion`: カウントアップ + generate API呼び出し
- `handleNextPage`: handleComplete → globalQuestionNumber+1 → resetForNewPage → /capture
- `handleFinish`: handleComplete → /summary
- `handleComplete`: sessionAnswerStart を使って現在セッション分のみDB送信

## 次にすること
- 各教科でテスト対策の精度を検証（ユーザーからの修正依頼待ち）
