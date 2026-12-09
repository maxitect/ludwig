import { seedAttemptsFor } from "./db";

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
