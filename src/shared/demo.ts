// ログインせずに見られるデモ用のデータ (架空)
import type { WrappedData } from "./types.ts";

export const demoData = (year: number): WrappedData => {
  const byMonth = [212, 248, 391, 266, 240, 301, 188, 205, 322, 356, 297, 174];
  const total = byMonth.reduce((s, x) => s + x, 0);
  return {
    year,
    space: "demo.backlog.com",
    user: { name: "Demo User", userId: "demo", avatar: null },
    total,
    activeDays: 231,
    perDay: +(total / 231).toFixed(1),
    counts: { issueCreated: 412, issueUpdated: 1530, completed: 1284, comment: 618, push: 203, pr: 64, prComment: 151, wiki: 37, document: 52 },
    stars: 642,
    busiestDay: { date: `${year}-03-14`, count: 58 },
    byMonth,
    byWeekday: [41, 702, 688, 655, 731, 540, 43],
    byHour: [3, 1, 0, 0, 0, 0, 2, 18, 160, 352, 401, 380, 142, 330, 395, 410, 372, 255, 98, 41, 22, 11, 7, 3],
    nightOwl: 1,
    topProjects: [{ key: "DEMO", count: 1820 }, { key: "WEB", count: 742 }],
    archetype: { key: "closer", name: "完了の鬼", desc: "課題を次々と「完了」にした" },
    level: { min: 3000, name: "完了", color: "#b0be3c" },
    truncated: false,
    generatedAt: new Date().toISOString(),
  };
};
