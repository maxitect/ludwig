/**
 * What a case file's report shows a player: its always-shown paragraphs, one for each puzzle of the case the player has
 * solved, and the closing once every puzzle is solved. A pure function of the content and the player's solves, so the
 * rest of the report is never sent (SPEC §6.3).
 */

import type { caseFileParagraphs, hiddenPuzzles } from "@/db/schema";

type Paragraph = Pick<typeof caseFileParagraphs.$inferSelect, "body" | "revealPosition" | "closesCase">;
type CasePuzzle = Pick<typeof hiddenPuzzles.$inferSelect, "puzzleId" | "casePosition">;

export function openReport(paragraphs: Paragraph[], puzzles: CasePuzzle[], solved: ReadonlySet<string>) {
  const solvedPositions = new Set(puzzles.filter(({ puzzleId }) => solved.has(puzzleId)).map(({ casePosition }) => casePosition));
  const closed = puzzles.length > 0 && solvedPositions.size === puzzles.length;
  const report = paragraphs
    .filter(({ revealPosition, closesCase }) =>
      closesCase ? closed : revealPosition === null || solvedPositions.has(revealPosition),
    )
    .map(({ body }) => body);
  return { report, closed };
}
