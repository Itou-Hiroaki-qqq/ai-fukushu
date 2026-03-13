# AIで復習くん (ai-fukushu)

教科書・ドリルの画像をAIが解析し、問題を出題・解説する復習アプリ

## 概要

- **対象**: 小学1年生〜中学3年生
- **教科**: 算数/数学・英語・国語・理科・社会
- **AI**: Gemini 2.5 Flash API による画像解析・問題生成

## 主な機能

- **復習モード**: 教科書やドリルを撮影 → AIが内容を解析 → 問題を出題 → 解説付きで採点
- **テスト対策**: 学習履歴から教科書のページ範囲を指定してテスト対策問題を生成
- **学習履歴**: 復習結果を記録し、学習の進捗を確認

## 技術スタック

| レイヤー | 技術 |
|----------|------|
| モノレポ | pnpm workspaces |
| フロントエンド | Vite 7 + React 19 + TypeScript |
| UI | Tailwind CSS v4 + shadcn/ui |
| ルーティング | React Router v7 |
| 状態管理 | zustand |
| API | Hono v4 on Cloudflare Workers |
| DB | Cloudflare D1 (SQLite) + Drizzle ORM |
| ストレージ | Cloudflare R2 |
| 認証 | JWT (jose) + bcryptjs |

## ディレクトリ構成

```
ai-fukushu/
├── packages/
│   ├── web/          # フロントエンド (Vite + React)
│   └── api/          # バックエンドAPI (Hono + Cloudflare Workers)
├── pnpm-workspace.yaml
└── package.json
```

## セットアップ

```bash
# 依存関係のインストール
pnpm install

# フロントエンド開発サーバー起動
cd packages/web
pnpm run dev

# API開発サーバー起動
cd packages/api
pnpm run dev
```

## 環境変数

### packages/api (wrangler.toml の vars / secrets)
- `GEMINI_API_KEY` - Gemini API キー (secret)
- `JWT_SECRET` - JWT署名用シークレット (secret)

### packages/web (.env.production)
- `VITE_API_URL` - APIのベースURL

## デプロイ

```bash
# APIデプロイ
cd packages/api && pnpm run deploy

# Webビルド＆デプロイ
cd packages/web && pnpm run build
packages/api/node_modules/.bin/wrangler pages deploy dist --project-name=ai-fukushu-web --branch=main
```
