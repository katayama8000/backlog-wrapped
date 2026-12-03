// Backlog のデータを 1 年分取ってきて集計する。Node / Workers / ブラウザのどれでも動くよう fetch だけを使う。
import type { Archetype, Level, WrappedData } from "./types.ts";

export type User = { id: number; userId: string; name: string };
type Change = { field: string; new_value: string; old_value: string };
/** API が返すアクティビティ (使う項目だけ) */
type RawActivity = {
  id: number;
  type: number;
  created: string;
  project?: { projectKey: string };
  content?: { changes?: Change[]; link?: unknown[] };
};
/** 集計に必要な分だけ残したもの。コメント本文などは持たない (大量でもメモリを食わないように) */
export type Activity = { id: number; type: number; created: string; projectKey?: string; done: number; links: number };

const slim = (a: RawActivity): Activity => {
  const toDone = (a.content?.changes ?? []).some((c) => c.field === "status" && c.new_value === "4");
  const links = a.content?.link?.length ?? 1;
  return { id: a.id, type: a.type, created: a.created, projectKey: a.project?.projectKey, done: toDone ? links : 0, links };
};

/** Backlog API (v2) の GET。path は "users/myself" のような api/v2 以下の部分 */
export type Get = (path: string, params?: Record<string, string | number>) => Promise<Response>;

const json = async <T>(res: Response): Promise<T> => {
  if (!res.ok) throw new Error(`Backlog API ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
};

const yearRange = (year: number, timeZone: string) => {
  // その年の 1/1 00:00 (timeZone) を UTC で求める
  const offsetAt = (d: Date) => {
    try {
      const parts = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" }).formatToParts(d);
      const m = parts.find((p) => p.type === "timeZoneName")?.value.match(/GMT([+-])(\d{2}):?(\d{2})?/);
      return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0)) : 0;
    } catch {
      return -d.getTimezoneOffset(); // longOffset 非対応 (古い Safari) は端末のオフセットで代用
    }
  };
  const start = (y: number) => {
    const utc = Date.UTC(y, 0, 1);
    return new Date(utc - offsetAt(new Date(utc)) * 60_000);
  };
  return { start: start(year), end: start(year + 1) };
};

export type Progress = { fetched: number; reachedDate: string };

export const MIN_YEAR = 2005;
/** 既定でふりかえる年。1 月に開いたら前の年 */
export function defaultYear(now = new Date(), timeZone?: string): number {
  const [y, m] = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit" }).format(now).split("-").map(Number);
  return m === 1 ? y - 1 : y;
}
/** ?year= などで渡された年を、ありうる範囲に収める */
export function clampYear(input: unknown, now = new Date(), timeZone?: string): number {
  const max = Number(new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric" }).format(now));
  const y = Number(input);
  return Number.isInteger(y) && y >= MIN_YEAR && y <= max ? y : defaultYear(now, timeZone);
}

const MAX_PAGES = 600;

/** 1 年分のアクティビティ・スター数・アイコンを取ってくる */
export async function fetchYear(
  get: Get,
  { year, timeZone, onProgress }: { year: number; timeZone: string; onProgress?: (p: Progress) => void },
): Promise<{ me: User; activities: Activity[]; stars: number; avatar: Blob | null; truncated: boolean }> {
  const me = await json<User>(await get("users/myself"));
  const { start, end } = yearRange(year, timeZone);

  const activities: Activity[] = [];
  const seen = new Set<number>();
  let maxId: number | undefined;
  let truncated = true;
  for (let page = 0; page < MAX_PAGES; page++) {
    const params: Record<string, number> = { count: 100 };
    if (maxId) params.maxId = maxId; // maxId は「この ID より古いもの」(その ID 自体は含まない)
    const batch = await json<RawActivity[]>(await get(`users/${me.id}/activities`, params));
    const oldest = batch.at(-1);
    const fresh = batch.filter((a) => !seen.has(a.id));
    if (!oldest || fresh.length === 0) {
      truncated = false;
      break;
    }
    for (const a of fresh) {
      seen.add(a.id);
      const t = new Date(a.created);
      if (t >= start && t < end) activities.push(slim(a));
    }
    onProgress?.({ fetched: activities.length, reachedDate: oldest.created.slice(0, 10) });
    if (new Date(oldest.created) < start) {
      truncated = false;
      break;
    }
    maxId = oldest.id;
  }

  // スターとアイコンは取れなくても全体を止めない
  const stars = await get(`users/${me.id}/stars/count`, { since: `${year}-01-01`, until: `${year}-12-31` })
    .then((res) => json<{ count: number }>(res))
    .then((r) => r.count)
    .catch(() => 0);
  const iconRes = await get(`users/${me.id}/icon`).catch(() => null);
  const avatar = iconRes?.ok ? await iconRes.blob() : null;
  return { me, activities, stars, avatar, truncated };
}

// 種別の番号は https://developer.nulab.com/docs/backlog/api/2/get-user-recent-updates/ の表に合わせる
type Kind = keyof WrappedData["counts"] | "prUpdated" | "other";
const KIND: Record<number, Kind> = {
  1: "issueCreated", 47: "issueCreated", // 47: 課題の一括作成
  2: "issueUpdated", 14: "issueUpdated", 35: "issueUpdated", // 14: 一括更新, 35: 日付の一括更新
  3: "comment",
  5: "wiki", 6: "wiki",
  12: "push",
  18: "pr", 19: "prUpdated", 20: "prComment",
  // ドキュメント: 作成・タイトル/本文の更新・コメント・返信・添付・一括作成・メンション (削除は数えない)
  36: "document", 38: "document", 39: "document", 40: "document", 41: "document",
  43: "document", 44: "document", 46: "document", 48: "document", 49: "document",
};
const kindOf = (t: number): Kind => KIND[t] ?? "other";
/** 一括操作は対象の数だけ数える */
const BULK = new Set([14, 35, 47, 48]);

const LEVELS: Level[] = [
  { min: 0, name: "未対応", color: "#ed8077" },
  { min: 500, name: "処理中", color: "#4488c5" },
  { min: 1500, name: "処理済み", color: "#5eb5a6" },
  { min: 3000, name: "完了", color: "#b0be3c" },
];

/** 取ってきたデータを画面用の数字にまとめる */
export function aggregate(input: {
  year: number;
  timeZone: string;
  space: string;
  me: User;
  activities: Activity[];
  stars: number;
  avatar: string | null;
  truncated?: boolean;
}): WrappedData {
  const { year, timeZone, space, me, activities, stars, avatar } = input;
  // フォーマッタは作るのが重いので使い回す
  const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const hourFmt = new Intl.DateTimeFormat("en-CA", { timeZone, hour: "2-digit", hourCycle: "h23" });
  const counts = new Map<Kind, number>();
  const byMonth: number[] = Array(12).fill(0);
  const byWeekday: number[] = Array(7).fill(0);
  const byHour: number[] = Array(24).fill(0);
  const byDay = new Map<string, number>();
  const byProject = new Map<string, number>();
  const inc = <K>(m: Map<K, number>, k: K, by = 1) => m.set(k, (m.get(k) ?? 0) + by);
  let completed = 0;

  for (const a of activities) {
    const d = new Date(a.created);
    inc(counts, kindOf(a.type), BULK.has(a.type) ? a.links : 1);
    const ymd = dayFmt.format(d);
    byMonth[Number(ymd.slice(5, 7)) - 1]++;
    byWeekday[new Date(`${ymd}T12:00:00Z`).getUTCDay()]++;
    byHour[Number(hourFmt.format(d)) % 24]++;
    inc(byDay, ymd);
    if (a.projectKey) inc(byProject, a.projectKey);
    completed += a.done; // 完了 (標準ステータス id=4) への変更。一括更新は対象課題の数だけ
  }

  const busiest = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0];
  const total = activities.length;
  const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
  const nightOwl = total ? Math.round(((sum(byHour.slice(22)) + sum(byHour.slice(0, 5))) / total) * 100) : 0;

  const c = (k: Kind) => counts.get(k) ?? 0;
  const archetypes: (Archetype & { score: number })[] = [
    { key: "closer", name: "完了の鬼", desc: "課題を次々と「完了」にした", score: completed * 3 },
    { key: "reporter", name: "起票マスター", desc: "誰よりも課題を起票した", score: c("issueCreated") * 3 },
    { key: "talker", name: "コメント職人", desc: "コメントでチームを動かした", score: c("comment") * 1.5 },
    { key: "builder", name: "コードの守り人", desc: "push と PR で前に進めた", score: (c("push") + c("pr") * 3 + c("prComment")) * 1.2 },
    { key: "writer", name: "ドキュメント番長", desc: "知識をチームに残した", score: (c("wiki") + c("document")) * 2 },
    { key: "updater", name: "ステータス更新王", desc: "課題を休まず前へ進めた", score: c("issueUpdated") },
  ];
  const { score: _score, ...archetype } = archetypes.sort((a, b) => b.score - a.score)[0];
  const level = LEVELS.filter((l) => total >= l.min).at(-1) ?? LEVELS[0];

  return {
    year,
    space,
    user: { name: me.name, userId: me.userId, avatar },
    total,
    activeDays: byDay.size,
    perDay: byDay.size ? +(total / byDay.size).toFixed(1) : 0,
    counts: {
      issueCreated: c("issueCreated"),
      issueUpdated: c("issueUpdated"),
      completed,
      comment: c("comment"),
      push: c("push"),
      pr: c("pr"),
      prComment: c("prComment"),
      wiki: c("wiki"),
      document: c("document"),
    },
    stars,
    busiestDay: busiest ? { date: busiest[0], count: busiest[1] } : null,
    byMonth,
    byWeekday,
    byHour,
    nightOwl,
    topProjects: [...byProject.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([key, count]) => ({ key, count })),
    archetype,
    level,
    truncated: input.truncated ?? false,
    generatedAt: new Date().toISOString(),
  };
}

/** Blob を data URL に (SVG を PNG に書き出すとき、画像は埋め込みでないと描かれないため) */
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);
export async function toDataUrl(blob: Blob): Promise<string> {
  // 上流の Content-Type をそのまま HTML に入れないよう、既知の画像形式だけ許す
  const type = IMAGE_TYPES.has(blob.type.split(";")[0].trim()) ? blob.type.split(";")[0].trim() : "image/png";
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${type};base64,${btoa(bin)}`;
}
