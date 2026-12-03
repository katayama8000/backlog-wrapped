// Web 版: 1 年分を集めて、ブラウザの中で集計して表示する。
// - OAuth: このサイトの中継 API (/api/*) を呼ぶ (トークンは暗号化クッキーの中)
// - API キー: ブラウザから Backlog の API を直接呼ぶ (キーはこのサイトのサーバーに送らない)
import { aggregate, clampYear, fetchYear, toDataUrl, type Get } from "../shared/aggregate.ts";
import { normalizeSpace } from "../shared/space.ts";
import { mount } from "./app.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const oauthSpace = (window as unknown as { __SPACE__: string | null }).__SPACE__;
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const year = clampYear(new URLSearchParams(location.search).get("year"), new Date(), timeZone);

const loader = $("loader");
const progress = $("loaderProgress");
const status = $("loaderStatus");
const bar = $("loaderBar");
loader.hidden = false;

class AuthError extends Error {}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 429・5xx・通信エラーは待ってやり直す。ここまでに集めた分は捨てない */
function withRetry(send: (path: string, qs: URLSearchParams) => Promise<Response>): Get {
  return async (path, params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
    let lastError: unknown;
    for (let attempt = 0; ; attempt++) {
      const res = await send(path, qs).catch((e) => ((lastError = e), null));
      if (res?.status === 401) throw new AuthError();
      const retryable = !res || res.status === 429 || res.status >= 500;
      if (retryable && attempt < 8) {
        const reset = Number(res?.headers.get("x-ratelimit-reset")) * 1000;
        const backoff = Math.min(60_000, 2000 * 2 ** attempt);
        if (res?.status === 429) status.textContent = "Backlog API の上限に達したので、少し待っています…";
        await sleep(Math.min(60_000, Math.max(backoff, reset - Date.now())));
        continue;
      }
      if (!res) throw lastError ?? new Error("network error");
      // 上限が近づいたら少しペースを落とす
      if (res.headers.has("x-ratelimit-remaining") && Number(res.headers.get("x-ratelimit-remaining")) < 5) await sleep(1500);
      return res;
    }
  };
}

const viaProxy = withRetry((path, qs) => fetch(`/api/${path}?${qs}`, { credentials: "same-origin" }));
const direct = (space: string, apiKey: string) =>
  withRetry((path, qs) => {
    qs.set("apiKey", apiKey);
    return fetch(`https://${space}/api/v2/${path}?${qs}`, { credentials: "omit", referrerPolicy: "no-referrer" });
  });

async function run(get: Get, space: string): Promise<void> {
  progress.hidden = false;
  bar.style.width = "4%";
  status.textContent = "Backlog に接続しています…";
  const yearSpan = Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1);
  const { me, activities, stars, avatar, truncated } = await fetchYear(get, {
    year,
    timeZone,
    onProgress: ({ fetched, reachedDate }) => {
      const done = Math.min(1, Math.max(0, (Date.UTC(year + 1, 0, 1) - Date.parse(reachedDate)) / yearSpan));
      bar.style.width = `${Math.round(done * 100)}%`;
      status.textContent = `${fetched.toLocaleString()} 件のアクティビティを集計中…（${reachedDate.slice(5).replace("-", "/")} まで）`;
    },
  });
  const data = aggregate({ year, timeZone, space, me, activities, stars, truncated, avatar: avatar ? await toDataUrl(avatar) : null });
  bar.style.width = "100%";
  if (data.total === 0) {
    status.textContent = `${year} 年のアクティビティは見つかりませんでした。`;
    return;
  }
  loader.hidden = true;
  mount(data);
}

if (oauthSpace) {
  run(viaProxy, oauthSpace).catch((e) => {
    if (e instanceof AuthError) return void (location.href = "/?error=expired");
    console.error(e);
    status.innerHTML = `集計に失敗しました。<a href="">もう一度試す</a> / <a href="/logout">ログインし直す</a>`;
  });
} else {
  const form = $<HTMLFormElement>("keyForm");
  const error = $("keyError");
  const showError = (message: string) => {
    progress.hidden = true;
    form.hidden = false;
    error.hidden = false;
    error.textContent = message;
  };
  form.hidden = false;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const space = normalizeSpace($<HTMLInputElement>("keySpace").value);
    const apiKey = $<HTMLInputElement>("keyValue").value.trim();
    if (!space) return showError("スペースの URL を確認してください（例: your-space.backlog.com）");
    if (!/^[A-Za-z0-9]+$/.test(apiKey)) return showError("API キーを確認してください");
    form.hidden = true;
    error.hidden = true;
    run(direct(space, apiKey), space).catch((err) => {
      console.error(err);
      if (err instanceof AuthError) return showError("API キーが正しくないか、このスペースのキーではありません");
      // IP アドレス制限で弾かれると、CORS ヘッダーの無い 403 が返り、ブラウザからは通信エラーに見える
      if (err instanceof TypeError) return showError("Backlog に接続できませんでした。IP アドレス制限のあるスペースは、許可された回線 (社内ネットワークや VPN) からお試しください");
      showError("集計に失敗しました。もう一度お試しください");
    });
  });
}
