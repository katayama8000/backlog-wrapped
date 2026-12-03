export type Level = { min: number; name: string; color: string };

export type Archetype = { key: string; name: string; desc: string };

export type WrappedData = {
  year: number;
  space: string;
  user: { name: string; userId: string; avatar: string | null };
  total: number;
  activeDays: number;
  perDay: number;
  counts: {
    issueCreated: number;
    issueUpdated: number;
    completed: number;
    comment: number;
    push: number;
    pr: number;
    prComment: number;
    wiki: number;
    document: number;
  };
  stars: number;
  busiestDay: { date: string; count: number } | null;
  byMonth: number[];
  byWeekday: number[];
  byHour: number[];
  nightOwl: number;
  topProjects: { key: string; count: number }[];
  archetype: Archetype;
  level: Level;
  /** 取得の上限に達して、年の途中までしか集計できなかった */
  truncated: boolean;
  generatedAt: string;
};
