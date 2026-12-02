import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import {
  attempts,
  puzzles,
  troixAttempts,
  troixPuzzles,
  volumes,
} from "@/db/schema";
import { createTestUser, deleteTestUsers } from "@/db/integrity/harness";
import { TRAIL_VOLUME } from "@/config/trail";
import { registry } from "@/puzzles/registry";
import { seed } from "../../../scripts/seed";
import { getQuickPlayCandidates, getQuickPlayHistory } from "./quick-play";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("@/lib/data/user", () => ({
  getCurrentUser: vi.fn(),
  requireUser: vi.fn(),
}));

const prefix = "zz-quick-play-";
const day = 86_400_000;
const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));
const ids: Record<string, string> = {};
let userId: string;

async function insertPuzzle(
  name: string,
  fields: Partial<typeof puzzles.$inferInsert>,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(puzzles)
      .values({
        typeKey: "troix",
        slug: prefix + name,
        title: name,
        difficulty: 1,
        ...fields,
      })
      .returning({ id: puzzles.id });
    await tx.insert(troixPuzzles).values({ puzzleId: row.id, size: 6 });
    ids[name] = row.id;
  });
}

beforeAll(async () => {
  await seed({ db, registry, contentDir });
  await db
    .insert(volumes)
    .values({ slug: TRAIL_VOLUME, title: "Trail", cover: "ink", sort: 5 })
    .onConflictDoNothing();
  const trail = await db.query.volumes.findFirst({
    where: { slug: TRAIL_VOLUME },
    columns: { id: true },
  });
  const now = Date.now();
  await insertPuzzle("published", { publishedAt: new Date(now - day) });
  await insertPuzzle("draft", { publishedAt: null });
  await insertPuzzle("future", { publishedAt: new Date(now + day) });
  await insertPuzzle("trail", {
    publishedAt: new Date(now - day),
    volumeId: trail!.id,
    volumePosition: 99,
  });
  userId = await createTestUser("quick-play");
  await db.insert(attempts).values([
    { userId, puzzleId: ids.published, completedAt: new Date(now), durationMs: 1 },
    { userId, puzzleId: ids.draft },
    { userId, puzzleId: ids.future },
  ]);
  const saved = await db.query.attempts.findFirst({
    where: { userId, puzzleId: ids.draft },
    columns: { id: true },
  });
  await db.insert(troixAttempts).values({ attemptId: saved!.id });
}, 60_000);

afterAll(async () => {
  await db.delete(puzzles).where(like(puzzles.slug, `${prefix}%`));
  await deleteTestUsers();
  rmSync(contentDir, { recursive: true, force: true });
});

describe("getQuickPlayCandidates", () => {
  it("returns a published puzzle and never a draft, a future one or a trail step", async () => {
    const found = (await getQuickPlayCandidates()).filter(({ slug }) =>
      slug.startsWith(prefix),
    );
    expect(found.map(({ id }) => id)).toEqual([ids.published]);
  });
});

describe("getQuickPlayHistory", () => {
  it("returns completed puzzles, and only unfinished attempts that have saved state", async () => {
    const history = await getQuickPlayHistory(userId);
    expect(history.solvedIds).toEqual([ids.published]);
    expect(history.unfinished.map(({ puzzleId }) => puzzleId)).toEqual([
      ids.draft,
    ]);
    expect(history.unfinished[0].touchedAt).toBeGreaterThan(0);
  });

  it("ignores another user's progress", async () => {
    const other = await createTestUser("quick-play-other");
    expect(await getQuickPlayHistory(other)).toEqual({
      solvedIds: [],
      unfinished: [],
    });
  });
});

