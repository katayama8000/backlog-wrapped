# Backlog Wrapped — 使い方・開発メモ

Backlog の 1 年分のアクティビティを、ストーリーと共有用カード (PNG) にまとめる「Wrapped」。

- **Web 版**: https://backlog-wrapped.katayama8000.workers.dev — `/key` でスペースと API キーを入力する
- **CLI 版**: API キーで集計して、データ入りの HTML を 1 枚書き出す

## しくみ

```
ブラウザ ── /key (Hono JSX のページ) ◀── Cloudflare Workers
   │
   └─ API キーで https://{space}/api/v2/... を直接呼ぶ (Backlog の API は CORS を許可している)
      → ブラウザの中で 1 年分を集計 → ページ・ストーリー・カードを描画
```

- サーバーはページを返すだけで、Backlog のデータにも API キーにも触れない。何も保存しない
- リクエストはユーザーの回線から出るので、IP アドレス制限のあるスペースでも、許可された回線 (社内ネットワークや VPN) からなら使える

### OAuth をやめた理由

最初は Backlog の OAuth でログインする作りにしたが、IP アドレス制限のあるスペースでは、
Cloudflare からのトークン交換が Backlog 手前の nginx に 403 で弾かれて使えなかった。
トークン交換には client secret が要るのでブラウザだけでは完結できず、API キー方式にした。

## 開発

```sh
pnpm install
pnpm dev             # http://localhost:8787 (wrangler dev)
pnpm typecheck
pnpm test            # node:test (スペースの検証・取得と集計)
pnpm wrapped         # CLI 版: bee CLI の認証か BACKLOG_SPACE / BACKLOG_API_KEY で集計 → out/*.html
```

確認用のクエリ: `/demo` (架空データ)、`?summary` (ストーリーを開かない)、`?slide=N` (N 枚目で止める)、
`?style=ticket|bento|poster&size=square|story|wide` (カードの初期表示)、`&card=1` (カードだけを原寸表示)。

## デプロイ (Cloudflare Workers)

```sh
pnpm wrangler login
pnpm run deploy
```

シークレットや環境変数は不要。

## 構成

| パス | 役割 |
|---|---|
| `src/worker/index.tsx` | Hono のルート (`/`・`/key`・`/demo`) と CSP |
| `src/views/*.tsx` | Hono JSX のページ (ランディング・結果ページの土台) |
| `src/client/app.ts` | ページ・ストーリー・カード (SVG) の描画 |
| `src/client/web.ts` | Web 版のエントリー (API キーの入力 → 取得 → 集計 → 描画) |
| `src/client/static.ts` | CLI / デモ用のエントリー (埋め込みデータを描画) |
| `src/shared/aggregate.ts` | 取得と集計 (Node / Workers / ブラウザ共通) |
| `src/shared/space.ts` | スペースのドメインの検証 |
| `src/cli.tsx` | CLI 版 |
| `scripts/build.ts` | ブラウザ用スクリプトを `src/generated/` に、CLI を `dist/` にバンドル |

## 集計のルール

- 対象: `GET /users/:id/activities` で取れる本人のアクティビティ (ブラウザのタイムゾーンで年を区切る)
- ページ送りは `maxId` (その ID 自体は含まない) で遡る
- 完了: ステータスを標準の「完了」(id=4) に変えた更新。一括更新は対象課題の数だけ数える
- 種別の番号は公式ドキュメントの表に合わせる (ドキュメントの削除などは数えない)
- スター: `GET /users/:id/stars/count` で、その年にもらったスター
- カードには数字だけを載せる。プロジェクト名はページにだけ表示する
