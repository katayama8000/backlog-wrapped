// 結果ページの土台。中身はブラウザ側の mount() が埋める
import type { WrappedData } from "../shared/types.ts";
import { Brand, Layout, inlineJson } from "./Layout.tsx";

type Props = {
  /** ブラウザで動かすスクリプト (web 版か static 版のバンドル) */
  script: string;
  /** static 版: 集計済みのデータ */
  data?: WrappedData;
  /** web 版: ログイン中のスペース */
  space?: string;
  mode: "web" | "file" | "demo";
  /** CSP の nonce (Worker から返すとき) */
  nonce?: string;
};

const Section = ({ title, lead, children }: { title: string; lead: string; children: unknown }) => (
  <section>
    <h2>{title}</h2>
    <p class="lead">{lead}</p>
    {children}
  </section>
);

export const AppPage = ({ script, data, space, mode, nonce }: Props) => (
  <Layout title="Backlog Wrapped">
    <div class="wrap">
      <header class="top">
        <Brand year="" />
        <div class="space">
          <span id="spaceLabel"></span>
          {mode === "web" && <> · <a href="/logout">ログアウト</a></>}
        </div>
      </header>

      <div class="hero">
        <div id="avatar"></div>
        <div>
          <h1 id="headline"></h1>
          <div class="summary" id="summary"></div>
          <button class="btn play" id="playStory">▶ ストーリーで見る</button>
        </div>
      </div>

      <div class="tiles" id="tiles"></div>

      <Section title="リズム" lead="いつ Backlog を動かしていたか">
        <div class="charts">
          <div class="panel"><h3>月別アクティビティ</h3><div class="bars" id="monthBars"></div></div>
          <div class="panel"><h3>曜日別</h3><div class="bars" id="weekBars"></div></div>
        </div>
      </Section>

      <Section title="カードをダウンロード" lead="スタイルとサイズを選んで PNG で保存できます。カードには数字だけを載せ、プロジェクト名や課題名は入れません。">
        <div class="controls">
          <div><span class="seg-label">スタイル</span><span class="seg" id="styleSeg"></span></div>
          <div><span class="seg-label">サイズ</span><span class="seg" id="sizeSeg"></span></div>
          <button class="btn" id="download">PNG を保存 ↓</button>
        </div>
        <div class="stage" id="stage"></div>
      </Section>

      <section>
        <h2>まとめ</h2>
        <p class="lead">あなたの <span class="yr"></span> 年を数字で振り返る</p>
        <dl class="recap" id="recap"></dl>
        <p class="note">「よく動かしたプロジェクト」はこのページにだけ表示しています。カードと共有用の画像には含まれません。</p>
      </section>

      <footer>
        Backlog Wrapped · 生成日時 <span id="generated"></span> ·{" "}
        {mode === "web"
          ? "集計はあなたのブラウザの中で行い、サーバーにはデータを保存していません"
          : mode === "demo"
            ? <>これは架空のデータです。<a href="/">自分の 1 年を見る →</a></>
            : "データはあなたの API キーで取得し、この HTML の中にだけ保存しています"}
      </footer>
    </div>

    <div class="story" id="story" role="dialog" aria-modal="true" aria-label="ストーリー">
      <div class="story-frame" id="storyFrame">
        <div class="story-progress" id="storyProgress"></div>
        <div class="story-head" id="storyHead"></div>
        <div id="storySlides"></div>
        <div class="story-tap prev" id="tapPrev"></div>
        <div class="story-tap next" id="tapNext"></div>
      </div>
    </div>

    <div class="loader" id="loader" hidden>
      <div class="loader-box">
        <Brand />
        <p class="loader-title">あなたの 1 年を集めています</p>
        <div class="loader-track"><i id="loaderBar"></i></div>
        <p class="loader-status" id="loaderStatus">Backlog に接続しています…</p>
      </div>
    </div>

    <script nonce={nonce} dangerouslySetInnerHTML={{ __html: `window.__WRAPPED__=${inlineJson(data)};window.__SPACE__=${inlineJson(space)};` }} />
    <script nonce={nonce} type="module" dangerouslySetInnerHTML={{ __html: script }} />
  </Layout>
);
