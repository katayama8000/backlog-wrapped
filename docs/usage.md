# Backlog Wrapped — 使い方・開発メモ

Backlog の 1 年分のアクティビティを、ストーリーと共有用カード (PNG) にまとめる「Wrapped」。

- **Web 版**: スペースを入力して Backlog の OAuth でログインするだけ。Cloudflare Workers + Hono
- **Web 版 (API キー)**: `/key` でスペースと API キーを入力。ブラウザから Backlog の API を直接呼ぶので、
  キーはサーバーに送らない。IP アドレス制限のあるスペースでも、許可された回線からなら使える
- **CLI 版**: API キーで集計して、データ入りの HTML を 1 枚書き出す

## しくみ

```
ブラウザ ── /login?space=xxx.backlog.com ──▶ Worker ── 302 ──▶ Backlog の認可画面
        ◀─────────── /callback (code → token) ─────────────┘
        │  トークンは AES-GCM で暗号化した HttpOnly クッキーにだけ入れる (1 時間)
        ├─ /app            結果ページの土台 (Hono JSX)
        └─ /api/users/...  読み取り API だけを Backlog に中継 (許可リスト方式)
           → ブラウザの中で 1 年分を集計 → ページ・ストーリー・カードを描画
```

サーバーには何も保存しない (KV も DB も使わない)。
IP アドレス制限のあるスペースは、Cloudflare からの接続 (トークン交換・中継) が 403 で弾かれるため、
OAuth では使えない。そのときは `/?error=blocked` で API キー方式 (`/key`) を案内する
(Backlog の API は CORS を許可しているので、ブラウザから直接呼べる)。集計をブラウザでするのは、
アクティビティの多い人でも Worker 1 リクエストあたりのサブリクエスト上限に当たらないようにするため。

## 開発

```sh
pnpm install
pnpm dev          # http://localhost:8787 (wrangler dev)
pnpm typecheck
pnpm test             # node:test (スペースの検証・クッキーの暗号化・取得と集計)
pnpm wrapped      # CLI 版: bee CLI の認証か BACKLOG_SPACE / BACKLOG_API_KEY で集計 → out/*.html
```

`.dev.vars` (コミットしない):

```
SESSION_SECRET=<openssl rand -hex 32>
# OAuth を試すなら (リダイレクト URI は http://localhost:8787/callback で登録)
BACKLOG_COM_CLIENT_ID=...
BACKLOG_COM_CLIENT_SECRET=...
BACKLOG_JP_CLIENT_ID=...
BACKLOG_JP_CLIENT_SECRET=...
# OAuth アプリなしでローカル確認するなら (本番では絶対に設定しない)
DEV_SPACE=xxx.backlog.jp
DEV_API_KEY=...
```

`DEV_SPACE` と `DEV_API_KEY` があると `/dev-login` で API キーを使ってログインできる。

確認用のクエリ: `/demo` (架空データ)、`?summary` (ストーリーを開かない)、`?slide=N` (N 枚目で止める)、
`?style=ticket|bento|poster&size=square|story|wide` (カードの初期表示)、`&card=1` (カードだけを原寸表示)。

## デプロイ (Cloudflare Workers)

1. Backlog の開発者向けページでアプリケーションを登録する
   - リダイレクト URI: `https://<worker のドメイン>/callback`
   - backlog.com と backlog.jp で登録が別になる場合は、それぞれ登録する
2. シークレットを設定してデプロイする

```sh
pnpm wrangler login
pnpm wrangler secret put SESSION_SECRET            # openssl rand -hex 32
pnpm wrangler secret put BACKLOG_COM_CLIENT_ID
pnpm wrangler secret put BACKLOG_COM_CLIENT_SECRET
pnpm wrangler secret put BACKLOG_JP_CLIENT_ID      # .jp も対応するなら
pnpm wrangler secret put BACKLOG_JP_CLIENT_SECRET
pnpm wrangler secret put PUBLIC_ORIGIN             # 任意: https://wrapped.example.com (リダイレクト URI を固定する)
pnpm run deploy
```

片方のドメインだけ登録した場合、もう片方のスペースは「まだ対応していません」と表示される。
`SESSION_SECRET` が無い・32 文字未満のときは、すべてのリクエストに 500 を返す (クッキーを偽造されないように)。

## セキュリティ上の決めごと

- トークンは AES-GCM で暗号化した `__Host-` クッキーにだけ入れる。用途 (クッキー名) を認証データに含めるので使い回せない
- 復号したクッキーの中のスペースも毎回検証し、`*.backlog.com` / `*.backlog.jp` 以外には中継しない
- `/api/*` は集計に使う読み取り API だけを許可リストで中継し、上流のリダイレクトは追わない
- CSP は nonce 付きのスクリプトだけを許す (`unsafe-inline` なし)
- `/dev-login` は `DEV_*` が設定され、かつ localhost からのアクセスのときだけ動く

## 構成

| パス | 役割 |
|---|---|
| `src/worker/index.tsx` | Hono のルート (OAuth・中継 API・ページ) |
| `src/worker/seal.ts` | クッキーの暗号化 |
| `src/views/*.tsx` | Hono JSX のページ (ランディング・結果ページの土台) |
| `src/client/app.ts` | ページ・ストーリー・カード (SVG) の描画 |
| `src/client/web.ts` | Web 版のエントリー (中継 API から取得 → 集計 → 描画) |
| `src/client/static.ts` | CLI / デモ用のエントリー (埋め込みデータを描画) |
| `src/shared/aggregate.ts` | 取得と集計 (Node / Workers / ブラウザ共通) |
| `src/cli.tsx` | CLI 版 |
| `scripts/build.ts` | ブラウザ用スクリプトを `src/generated/` にバンドル、CLI を `dist/` にバンドル |

## 集計のルール

- 対象: `GET /users/:id/activities` で取れる本人のアクティビティ (ブラウザのタイムゾーンで年を区切る)
- 完了: ステータスを標準の「完了」(id=4) に変えた更新。一括更新は対象課題の数だけ数える
- スター: `GET /users/:id/stars/count` で、その年にもらったスター
- カードには数字だけを載せる。プロジェクト名はページにだけ表示する
