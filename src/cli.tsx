// CLI 版: API キー (または bee CLI の認証) で 1 年分を集計し、データ入りの HTML を 1 枚書き出す。
//   BACKLOG_SPACE=xxx.backlog.jp BACKLOG_API_KEY=xxxx pnpm wrapped --year 2026
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { staticJs } from "./generated/client.ts";
import { aggregate, clampYear, fetchYear, toDataUrl, type Get } from "./shared/aggregate.ts";
import { AppPage } from "./views/AppPage.tsx";

const { values: args } = parseArgs({ options: { year: { type: "string" }, out: { type: "string" } } });
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const year = clampYear(args.year, new Date(), timeZone);

type Auth = { space: string; apiKey?: string; bearer?: string };
function resolveAuth(): Auth {
  const { BACKLOG_SPACE, BACKLOG_API_KEY } = process.env;
  if (BACKLOG_SPACE && BACKLOG_API_KEY) return { space: BACKLOG_SPACE, apiKey: BACKLOG_API_KEY };
  try {
    const status = execFileSync("bee", ["auth", "status"], { encoding: "utf8" });
    const space = status.match(/^\s*(\S+\.backlog\.(?:jp|com))\s*\(default\)/m)?.[1];
    const token = execFileSync("bee", ["auth", "token"], { encoding: "utf8" }).trim();
    if (space && token) return /Method\s+api-key/.test(status) ? { space, apiKey: token } : { space, bearer: token };
  } catch {}
  console.error("認証情報がありません。BACKLOG_SPACE と BACKLOG_API_KEY を設定するか、`bee auth login` してください。");
  process.exit(1);
}
const auth = resolveAuth();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const get: Get = async (path, params = {}) => {
  const url = new URL(`https://${auth.space}/api/v2/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  if (auth.apiKey) url.searchParams.set("apiKey", auth.apiKey);
  const headers: Record<string, string> = auth.bearer ? { Authorization: `Bearer ${auth.bearer}` } : {};
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers });
    if (res.status !== 429 || attempt >= 3) return res;
    await sleep(Math.max(1000, Number(res.headers.get("x-ratelimit-reset")) * 1000 - Date.now()));
  }
};

console.log(`📅 ${auth.space} の ${year} 年を集計します`);
const { me, activities, stars, avatar, truncated } = await fetchYear(get, {
  year,
  timeZone,
  onProgress: ({ fetched, reachedDate }) => process.stdout.write(`\r📥 ${fetched} 件 (${reachedDate} まで遡り)   `),
});
process.stdout.write("\n");
const data = aggregate({ year, timeZone, space: auth.space, me, activities, stars, truncated, avatar: avatar ? await toDataUrl(avatar) : null });
if (truncated) console.warn("⚠️ 取得の上限に達したので、年の途中までの集計です");

const outDir = args.out ?? join(process.cwd(), "out");
mkdirSync(outDir, { recursive: true });
const outFile = join(outDir, `${me.userId.replace(/[^\w-]/g, "") || me.id}-${year}.html`);
writeFileSync(outFile, "<!DOCTYPE html>" + String(<AppPage script={staticJs} data={data} mode="file" />));
console.log(`✅ ${data.total} アクティビティ / 完了 ${data.counts.completed} / ★ ${data.stars}`);
console.log(`→ ${outFile}`);
