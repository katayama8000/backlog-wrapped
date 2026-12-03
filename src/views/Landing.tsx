import { Brand, Layout } from "./Layout.tsx";

const ERRORS: Record<string, string> = {
  space: "スペースの URL を確認してください（例: your-space.backlog.com）",
  denied: "Backlog での許可がキャンセルされました",
  state: "ログインの途中で時間が経ちすぎました。もう一度お試しください",
  token: "Backlog からトークンを取得できませんでした。もう一度お試しください",
  expired: "ログインの有効期限が切れました。もう一度ログインしてください",
  unsupported: "このスペースのドメインにはまだ対応していません",
  blocked: "このスペースは IP アドレス制限があるため、Backlog でのログインでは接続できません。API キーで見る方法をお試しください",
};

const css = `
  .landing { min-height: 100dvh; display: flex; flex-direction: column; }
  .landing main { flex: 1; display: grid; grid-template-columns: 1.1fr .9fr; gap: 48px; align-items: center; padding: 56px 0; }
  .landing h1 { font-size: clamp(40px, 6.4vw, 76px); line-height: 1.08; margin: 0 0 20px; letter-spacing: -.02em; }
  .landing h1 em { font-style: normal; color: var(--green); }
  .landing .sub { color: var(--muted); font-size: 17px; margin: 0 0 32px; }
  .login { display: flex; gap: 10px; flex-wrap: wrap; }
  .login label { flex: 1 1 280px; display: flex; align-items: center; background: var(--ink-2); border: 1px solid var(--line); border-radius: 12px; padding: 0 14px; }
  .login label:focus-within { border-color: var(--green); }
  .login span { color: var(--muted); font-size: 15px; }
  .login input { flex: 1; min-width: 0; font: inherit; font-size: 16px; color: var(--text); background: none; border: 0; outline: 0; padding: 14px 4px; }
  .login .btn { padding: 14px 22px; font-size: 15px; }
  .error { background: rgba(237,128,119,.12); border: 1px solid rgba(237,128,119,.4); color: #f3a69f; padding: 10px 14px; border-radius: 10px; font-size: 14px; margin-bottom: 16px; }
  .points { list-style: none; padding: 0; margin: 28px 0 0; display: grid; gap: 10px; color: var(--muted); font-size: 14px; }
  .points li::before { content: "✓"; color: var(--green); font-weight: 800; margin-right: 10px; }
  .alt { margin: 14px 0 0; color: var(--muted); font-size: 14px; }
  .alt a { font-weight: 700; }
  .demo-link { display: inline-block; margin-top: 22px; font-weight: 700; }
  .mock { background: #fff; color: #1b2a24; border-radius: 22px; padding: 26px; box-shadow: 0 30px 80px rgba(0,0,0,.5), 0 0 0 10px var(--green); transform: rotate(2deg); }
  .mock-head { display: flex; gap: 8px; align-items: center; margin-bottom: 14px; }
  .mock-key { white-space: nowrap; font-family: ui-monospace, Menlo, monospace; font-size: 12px; font-weight: 800; color: var(--green-deep); background: #eef7f3; padding: 3px 8px; border-radius: 5px; }
  .mock-title { font-size: 22px; font-weight: 800; margin: 0 0 16px; }
  .mock-row { display: flex; justify-content: space-between; padding: 10px 0; border-top: 1px solid #eef2f0; font-size: 14px; color: #7b8a84; }
  .mock-row b { color: #1b2a24; font-size: 18px; }
  .mock-bars { display: flex; align-items: flex-end; gap: 5px; height: 70px; margin-top: 14px; }
  .mock-bars i { flex: 1; background: #e2ece8; border-radius: 4px 4px 1px 1px; }
  .mock-bars i.top { background: var(--green); }
  @media (max-width: 860px) { .landing main { grid-template-columns: 1fr; } .mock { display: none; } }
`;

const STATUS = [
  ["未対応", "var(--s-open)"],
  ["処理中", "var(--s-progress)"],
  ["処理済み", "var(--s-resolved)"],
  ["完了", "var(--s-closed)"],
] as const;

export const Landing = ({ error, year }: { error?: string; year: number }) => (
  <Layout title={`Backlog Wrapped ${year} - あなたの 1 年を Backlog で`}>
    <style dangerouslySetInnerHTML={{ __html: css }} />
    <div class="wrap landing">
      <header class="top">
        <Brand year={year} />
        <a class="space" href="/demo">デモを見る →</a>
      </header>
      <main>
        <div>
          <h1>
            あなたの <em>{year}</em> 年を、
            <br />
            Backlog で。
          </h1>
          <p class="sub">起票した課題、完了にした課題、もらったスター。1 年分のアクティビティをストーリーとカードにまとめます。</p>
          {error && (
            <div class="error">
              {Object.hasOwn(ERRORS, error) ? ERRORS[error] : "エラーが発生しました"}
              {error === "blocked" && <> <a href="/key">API キーで見る →</a></>}
            </div>
          )}
          <form class="login" action="/login" method="get">
            <label>
              <span>https://</span>
              <input name="space" placeholder="your-space.backlog.com" autocomplete="url" required spellcheck={false} />
            </label>
            <button class="btn" type="submit">Backlog でログイン →</button>
          </form>
          <p class="alt">
            IP アドレス制限のあるスペースは <a href="/key">API キーで見る →</a>
          </p>
          <ul class="points">
            <li>読み取りの API しか呼びません。課題やコメントを変更することはありません</li>
            <li>集計はブラウザの中で行い、サーバーにはデータもトークンも保存しません</li>
            <li>共有用のカードには数字だけを載せます。プロジェクト名や課題名は入りません</li>
          </ul>
          <a class="demo-link" href="/demo">ログインせずにデモを見る →</a>
        </div>
        <div class="mock" aria-hidden="true">
          <div class="mock-head">
            <span class="mock-key">WRAPPED-{year}</span>
            {STATUS.map(([label, color], i) => (
              <span class="chip" style={`background:${color};opacity:${i === 3 ? 1 : 0.35}`}>{label}</span>
            ))}
          </div>
          <p class="mock-title">{year} 年をふりかえる</p>
          <div class="mock-row">完了にした課題<b>1,284 件</b></div>
          <div class="mock-row">もらったスター<b>★ 642</b></div>
          <div class="mock-row">一番動いた日<b>3/14</b></div>
          <div class="mock-bars">
            {[30, 42, 80, 55, 48, 60, 38, 52, 66, 72, 58, 44].map((h, i) => (
              <i class={i === 2 ? "top" : ""} style={`height:${h}%`} />
            ))}
          </div>
        </div>
      </main>
    </div>
  </Layout>
);
