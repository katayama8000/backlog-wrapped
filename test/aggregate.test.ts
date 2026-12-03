import assert from "node:assert/strict";
import { test } from "node:test";
import { aggregate, clampYear, defaultYear, fetchYear, toDataUrl, type Get } from "../src/shared/aggregate.ts";

const me = { id: 1, userId: "me", name: "Me" };

/** 新しい順に並んだアクティビティを、maxId (その ID 自体は含まない) でページ分けして返す偽の API */
function fakeApi(all: { id: number; type: number; created: string; content?: unknown }[], pageSize = 3): { get: Get; calls: string[] } {
  const calls: string[] = [];
  const get: Get = async (path, params = {}) => {
    calls.push(`${path}?${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))}`);
    if (path === "users/myself") return Response.json(me);
    if (path.endsWith("/stars/count")) return Response.json({ count: 7 });
    if (path.endsWith("/icon")) return new Response("x", { status: 404 });
    const maxId = params.maxId ? Number(params.maxId) : Infinity;
    return Response.json(all.filter((a) => a.id < maxId).slice(0, Number(params.count ?? pageSize) && pageSize));
  };
  return { get, calls };
}

test("fetchYear: 連続した ID も取りこぼさず、年の外は除く", async () => {
  // id が連番 (maxId を -1 していると 1 件ずつ落ちるケース)
  const all = [
    { id: 10, type: 1, created: "2027-01-01T03:00:00Z" }, // JST では 2027 年
    { id: 9, type: 2, created: "2026-12-31T14:59:00Z" }, // JST 23:59 → 2026 年
    { id: 8, type: 3, created: "2026-06-01T00:00:00Z" },
    { id: 7, type: 3, created: "2026-06-01T00:00:00Z" },
    { id: 6, type: 2, created: "2026-01-01T00:00:00Z" }, // JST 09:00 → 2026 年
    { id: 5, type: 2, created: "2025-12-31T14:00:00Z" }, // JST 23:00 → 2025 年
    { id: 4, type: 2, created: "2025-12-01T00:00:00Z" },
  ];
  const { get } = fakeApi(all);
  const r = await fetchYear(get, { year: 2026, timeZone: "Asia/Tokyo" });
  assert.deepEqual(r.activities.map((a) => a.id), [9, 8, 7, 6]);
  assert.equal(r.stars, 7);
  assert.equal(r.avatar, null);
  assert.equal(r.truncated, false);
});

test("fetchYear: スターの取得に失敗しても止まらない", async () => {
  const { get } = fakeApi([{ id: 1, type: 1, created: "2026-03-01T00:00:00Z" }]);
  const failing: Get = async (path, params) => (path.endsWith("/stars/count") ? new Response("no", { status: 500 }) : get(path, params));
  const r = await fetchYear(failing, { year: 2026, timeZone: "Asia/Tokyo" });
  assert.equal(r.stars, 0);
  assert.equal(r.activities.length, 1);
});

test("aggregate: 完了・一括操作・種別の数え方", () => {
  const data = aggregate({
    year: 2026, timeZone: "Asia/Tokyo", space: "foo.backlog.com", me, stars: 3, avatar: null,
    activities: [
      { id: 1, type: 1, created: "2026-03-02T01:00:00Z", projectKey: "A", done: 0, links: 1 },
      { id: 2, type: 2, created: "2026-03-02T02:00:00Z", projectKey: "A", done: 1, links: 1 },
      { id: 3, type: 14, created: "2026-03-03T13:30:00Z", projectKey: "B", done: 4, links: 4 }, // 一括で 4 件完了
      { id: 4, type: 47, created: "2026-03-03T14:00:00Z", projectKey: "B", done: 0, links: 5 }, // 一括で 5 件起票
      { id: 5, type: 37, created: "2026-03-04T00:00:00Z", done: 0, links: 1 }, // ドキュメント削除は数えない
      { id: 6, type: 39, created: "2026-03-04T00:00:00Z", done: 0, links: 1 },
    ],
  });
  assert.equal(data.total, 6);
  assert.equal(data.counts.completed, 5);
  assert.equal(data.counts.issueCreated, 6);
  assert.equal(data.counts.issueUpdated, 5);
  assert.equal(data.counts.document, 1);
  assert.equal(data.byMonth[2], 6);
  assert.equal(data.busiestDay?.date, "2026-03-02");
  assert.equal(data.nightOwl, 33); // 22:30 と 23:00 (JST)
  assert.deepEqual(data.topProjects.map((p) => p.key), ["A", "B"]);
});

test("clampYear / defaultYear", () => {
  const dec = new Date("2026-12-03T00:00:00Z");
  const jan = new Date("2027-01-05T00:00:00Z");
  assert.equal(defaultYear(dec, "Asia/Tokyo"), 2026);
  assert.equal(defaultYear(jan, "Asia/Tokyo"), 2026);
  assert.equal(clampYear("2025", dec, "Asia/Tokyo"), 2025);
  for (const bad of ["1", "2027", "abc", "2025.5", undefined, null]) assert.equal(clampYear(bad, dec, "Asia/Tokyo"), 2026, String(bad));
});

test("toDataUrl: 画像以外の Content-Type は使わない", async () => {
  assert.match(await toDataUrl(new Blob(["x"], { type: "image/jpeg" })), /^data:image\/jpeg;base64,/);
  assert.match(await toDataUrl(new Blob(["x"], { type: 'text/html; x="><script>' })), /^data:image\/png;base64,/);
});
