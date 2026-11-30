import "server-only";
import { db } from "@/db";
import { payloadSchema } from "./schema";

export async function load(puzzleId: string) {
  const puzzle = await db.query.accusationPuzzles.findFirst({
    where: { puzzleId },
    columns: { brief: true },
    with: {
      options: {
        columns: { id: true, kind: true, label: true },
        orderBy: { kind: "asc", position: "asc" },
      },
    },
  });
  if (!puzzle) throw new Error(`Accusation puzzle not found: ${puzzleId}`);
  return payloadSchema.parse(puzzle);
}
