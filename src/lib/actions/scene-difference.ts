"use server";

import { z } from "zod";
import { getFoundDifferences, rayTestScene } from "@/lib/data/scene-difference";
import { attemptSchema, raySchema, type Ray } from "@/puzzles/scene-difference/schema";

const puzzleIdSchema = z.uuid();

type ActionError = { ok: false; error: "invalid" | "not_found" };
const invalid: ActionError = { ok: false, error: "invalid" };
const notFound: ActionError = { ok: false, error: "not_found" };

/**
 * Tests a tap, as a ray in scene millimetres, against the stored regions on the server, and returns the difference it
 * finds with its note. Open to signed-out players like the other solve actions; the client records a find with
 * `saveState`. A note leaves the server only here and in `loadFound`.
 */
export async function tapRay(puzzleId: string, ray: Ray) {
  const parsed = raySchema.safeParse(ray);
  if (!puzzleIdSchema.safeParse(puzzleId).success || !parsed.success) {
    return invalid;
  }
  const result = await rayTestScene(puzzleId, parsed.data);
  return result ? { ok: true as const, ...result } : notFound;
}

/** The regions and notes of the differences the client says it has found, to show them again after a reload. */
export async function loadFound(puzzleId: string, found: number[]) {
  const parsed = attemptSchema.safeParse({ found });
  if (!puzzleIdSchema.safeParse(puzzleId).success || !parsed.success) {
    return invalid;
  }
  const differences = await getFoundDifferences(puzzleId, parsed.data.found);
  return differences ? { ok: true as const, differences } : notFound;
}
