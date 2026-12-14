import { puzzleTypeKeys, seedAttemptsFor } from "./db";

/**
 * A Casebook with something on every page: solves across the four categories over the last months, so the streak,
 * the charts, the category table and two pages of the solved list all fill.
 */
export async function seedCasebook(email: string) {
  const days = (...ago: number[]) => ago.map((d) => ({ startedDaysAgo: d, completedDaysAgo: d }));
  await seedAttemptsFor(email, "sudoku", days(0, 1, 2, 3, 9, 30));
  await seedAttemptsFor(email, "kakuro", days(4, 12, 40));
  await seedAttemptsFor(email, "word-ladder", days(5, 15, 60, 90));
  await seedAttemptsFor(email, "anagram", days(6, 20));
  await seedAttemptsFor(email, "nonogram", days(7, 25, 100));
  await seedAttemptsFor(email, "caesar", days(8, 35, 120));
}

/**
 * A solve in every puzzle type, so every type tile is printed (the long two-line names included), with the most in
 * James's Notebooks so the title page's favourite category is the longest name, and enough for the solved list to run
 * over pages.
 */
export async function seedEveryType(email: string) {
  const notebooks = ["caesar", "keyword", "book-cipher", "pictogram-cipher"];
  for (const [index, key] of (await puzzleTypeKeys()).entries()) {
    const days = notebooks.includes(key) ? [index % 28, 30, 31, 32] : [index % 28];
    await seedAttemptsFor(email, key, days.map((d) => ({ startedDaysAgo: d, completedDaysAgo: d })));
  }
}
