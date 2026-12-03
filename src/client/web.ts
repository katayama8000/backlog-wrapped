// Web 版: ブラウザから中継 API (/api/*) を叩いて 1 年分を集め、ブラウザの中で集計して表示する
import { aggregate, clampYear, fetchYear, toDataUrl, type Get } from "../shared/aggregate.ts";
import { mount } from "./app.ts";

const space = (window as unknown as { __SPACE__: string }).__SPACE__;
const query = new URLSearchParams(location.search);
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const year = clampYear(query.get("year"), new Date(), timeZone);

const loader = document.getElementById("loader")!;
const status = document.getElementById("loaderStatus")!;
const bar = document.getElementById("loaderBar")!;
loader.hidden = false;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const get: Get = async (path, params = {}) => {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`/api/${path}?${qs}`, { credentials: "same-origin" }).catch(() => null);
    if (res?.status === 401) {
      location.href = "/?error=expired";
      throw new Error("session expired");
    }
    // 上限 (429)・一時的なエラー・通信エラーは待ってやり直す。ここまでに集めた分は捨てない
    const retryable = !res || res.status === 429 || res.status >= 500;
    if (retryable && attempt < 8) {
      const reset = Number(res?.headers.get("x-ratelimit-reset")) * 1000;
      const backoff = Math.min(60_000, 2000 * 2 ** attempt);
      if (res?.status === 429) status.textContent = "Backlog API の上限に達したので、少し待っています…";
      await sleep(Math.min(60_000, Math.max(backoff, reset - Date.now())));
      continue;
    }
    if (!res) throw new Error("network error");
    // 上限が近づいたら少しペースを落とす
    const remaining = Number(res.headers.get("x-ratelimit-remaining"));
    if (res.headers.has("x-ratelimit-remaining") && remaining < 5) await sleep(1500);
    return res;
  }
};

const yearStart = Date.UTC(year, 0, 1);
const yearSpan = Date.UTC(year + 1, 0, 1) - yearStart;

try {
  const { me, activities, stars, avatar, truncated } = await fetchYear(get, {
    year,
    timeZone,
    onProgress: ({ fetched, reachedDate }) => {
      const done = Math.min(1, Math.max(0, (Date.UTC(year + 1, 0, 1) - Date.parse(reachedDate)) / yearSpan));
      bar.style.width = `${Math.round(done * 100)}%`;
      status.textContent = `${fetched.toLocaleString()} 件のアクティビティを集計中…（${reachedDate.slice(5).replace("-", "/")} まで）`;
    },
  });
  const data = aggregate({
    year, timeZone, space, me, activities, stars,
    avatar: avatar ? await toDataUrl(avatar) : null,
    truncated,
  });
  bar.style.width = "100%";
  if (data.total === 0) {
    status.innerHTML = `${year} 年のアクティビティは見つかりませんでした。<br><a href="/logout">別のスペースで試す</a>`;
  } else {
    loader.hidden = true;
    mount(data);
  }
} catch (e) {
  console.error(e);
  status.innerHTML = `集計に失敗しました。<a href="">もう一度試す</a> / <a href="/logout">ログインし直す</a>`;
}
