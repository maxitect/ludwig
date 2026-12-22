"use server";

import { z } from "zod";
import { QUICK_PLAY_MAX_IDS, resolveKind } from "@/config/quick-play";
import {
  getQuickPlayCandidates,
  getQuickPlayHistory,
} from "@/lib/data/quick-play";
import { getCurrentUser } from "@/lib/data/user";
import { pickQuickPlay } from "@/lib/quick-play";
import { registry } from "@/puzzles/registry";
import { londonDate } from "@/utils/london-time";

const ids = z.array(z.uuid()).max(QUICK_PLAY_MAX_IDS);

const pickPuzzleSchema = z.object({
  kind: z.string().max(40).optional(),
  solvedIds: ids,
  resumeIds: ids,
  offeredIds: ids,
});

export type PickPuzzleResult =
  | { status: "pick"; puzzleId: string; href: string }
  | { status: "finished" }
  | { status: "invalid" };

/**
 * Picks a puzzle of a kind for the player. Signed in, the account's history decides and the client's
 * `solvedIds` and `resumeIds` are ignored. Signed out, the client sends what its `localStorage` holds:
 * `resumeIds` already inside the resume window, newest first. It writes nothing.
 */
export async function pickPuzzle(input: unknown): Promise<PickPuzzleResult> {
  const parsed = pickPuzzleSchema.safeParse(input);
  const kind = parsed.success
    ? resolveKind(parsed.data.kind, Object.keys(registry))
    : null;
  if (!parsed.success || !kind) return { status: "invalid" };

  const user = await getCurrentUser();
  const now = Date.now();
  const [candidates, history] = await Promise.all([
    getQuickPlayCandidates(),
    user ? getQuickPlayHistory(user.id) : null,
  ]);
  const { solvedIds, unfinished } = history ?? {
    solvedIds: parsed.data.solvedIds,
    unfinished: parsed.data.resumeIds.map((puzzleId, index) => ({
      puzzleId,
      touchedAt: now - index,
    })),
  };

  const result = pickQuickPlay({
    candidates: kind.typeKeys
      ? candidates.filter(({ typeKey }) => kind.typeKeys?.includes(typeKey))
      : candidates,
    solvedIds: new Set(solvedIds),
    unfinished,
    offeredIds: parsed.data.offeredIds,
    today: londonDate(new Date(now)),
    dailyFirst: kind.dailyFirst,
    now,
    random: Math.random,
  });
  return result.status === "pick"
    ? {
        status: "pick",
        puzzleId: result.puzzle.id,
        href: `/puzzles/${result.puzzle.typeKey}/${result.puzzle.slug}`,
      }
    : { status: "finished" };
}
