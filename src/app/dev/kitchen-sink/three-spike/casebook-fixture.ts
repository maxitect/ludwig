import type { getCasebook } from "@/lib/data/casebook";
import { addDays } from "@/utils/london-time";

type Casebook = Awaited<ReturnType<typeof getCasebook>>;

const TODAY = "2026-12-04";
const WEEK_START = "2026-11-30";
const HEAT_START = addDays(WEEK_START, -25 * 7);

const PER_WEEK = [1, 0, 2, 3, 1, 4, 2, 0, 3, 5, 2, 4, 3, 6, 2, 1, 4, 5, 3, 2, 6, 4, 5, 3, 7, 6];

/**
 * A fixed value of the shape `getCasebook` returns, for the kitchen-sink book: the prototype has no session and never
 * calls the data layer (T235).
 */
export const CASEBOOK_FIXTURE: Casebook = {
  stats: { total: 94, thisWeek: 6, currentStreak: 12, longestStreak: 19 },
  charts: {
    today: TODAY,
    heatStart: HEAT_START,
    days: PER_WEEK.flatMap((solves, week) =>
      solves === 0 ? [] : [{ day: addDays(HEAT_START, week * 7 + 2), solves }],
    ),
    weeks: [
      { week: addDays(HEAT_START, -14), solves: 3 },
      { week: addDays(HEAT_START, -7), solves: 2 },
      ...PER_WEEK.map((solves, week) => ({ week: addDays(HEAT_START, week * 7), solves })),
    ],
    pairWeeks: [3, 9, 13, 17, 20, 24].map((week) => addDays(HEAT_START, week * 7)),
    categories: [
      { key: "word", name: "Word", published: 61, solved: 38, medianDurationMs: 412_000 },
      { key: "logic", name: "Logic", published: 54, solved: 31, medianDurationMs: 655_000 },
      { key: "spatial", name: "Spatial", published: 22, solved: 14, medianDurationMs: 508_000 },
      { key: "cipher", name: "Cipher", published: 18, solved: 11, medianDurationMs: 731_000 },
    ],
    types: [],
    difficulties: [],
    fastest: { title: "The Locked Study", typeName: "Word ladder", durationMs: 74_000 },
  },
  categories: [
    { key: "word", name: "Word", bestDurationMs: 74_000, avgHints: "0.4" },
    { key: "logic", name: "Logic", bestDurationMs: 198_000, avgHints: "1.1" },
    { key: "spatial", name: "Spatial", bestDurationMs: 251_000, avgHints: "0.7" },
    { key: "cipher", name: "Cipher", bestDurationMs: 322_000, avgHints: "1.6" },
  ],
  recent: [],
};

export const CASEBOOK_OWNER = "John Taylor";
