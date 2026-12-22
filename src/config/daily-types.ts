/** Types whose dailies `puzzles:gen-daily` and `puzzles:top-up-dailies` generate. */
export const dailyTypes: readonly string[] = [
  "sudoku",
  "troix",
  "kakuro",
  "word-ladder",
  "gear-train",
];

/** The types that share the authored "Daily cipher", one a day by the weekday. */
export const cipherDailyTypes = ["caesar", "keyword", "pictogram-cipher"] as const;

export type CipherDailyType = (typeof cipherDailyTypes)[number];
