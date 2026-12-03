import { Brand, Layout } from "./Layout.tsx";

const css = `
  .landing { min-height: 100dvh; display: flex; flex-direction: column; }
  .landing main { flex: 1; display: grid; grid-template-columns: 1.1fr .9fr; gap: 48px; align-items: center; padding: 56px 0; }
  .landing h1 { font-size: clamp(40px, 6.4vw, 76px); line-height: 1.08; margin: 0 0 20px; letter-spacing: -.02em; }
  .landing h1 em { font-style: normal; color: var(--green); }
  .landing .sub { color: var(--muted); font-size: 17px; margin: 0 0 32px; }
  .points { list-style: none; padding: 0; margin: 28px 0 0; display: grid; gap: 10px; color: var(--muted); font-size: 14px; }
  .points li::before { content: "✓"; color: var(--green); font-weight: 800; margin-right: 10px; }
  .cta { display: flex; gap: 12px; flex-wrap: wrap; }
  .cta .btn { padding: 15px 26px; font-size: 16px; text-decoration: none; }
  .ghost-btn { display: inline-flex; align-items: center; padding: 15px 22px; border-radius: 10px; border: 1px solid var(--line); color: var(--text); font-weight: 700; text-decoration: none; }
  .ghost-btn:hover { border-color: var(--green); }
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

export const Landing = ({ year }: { year: number }) => (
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
          <div class="cta">
            <a class="btn" href="/key">API キーで見る →</a>
            <a class="ghost-btn" href="/demo">デモを見る</a>
          </div>
          <ul class="points">
            <li>API キーはブラウザから Backlog に直接送るだけで、このサイトのサーバーには送りません</li>
            <li>読み取りの API しか呼ばず、集計はブラウザの中で行います。何も保存しません</li>
            <li>共有用のカードには数字だけを載せます。プロジェクト名や課題名は入りません</li>
          </ul>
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
