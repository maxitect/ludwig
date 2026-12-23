import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { like, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import {
  attempts,
  caseFileParagraphs,
  caseFiles,
  deskLockKeys,
  deskLockPuzzles,
  deskLocks,
  deskLockTypes,
  hiddenPuzzles,
  puzzles,
  troixPuzzles,
} from "@/db/schema";
import { createTestUser, deleteTestUsers, pgErrorCode } from "@/db/integrity/harness";
import { registry } from "@/puzzles/registry";
import { seed } from "../../../scripts/seed";
import { londonDate } from "@/utils/london-time";
import { getCatalogue, getTypeCatalogue } from "./catalogue";
import { getDeskDrawers, getPuzzleLock, hasUnlocked } from "./desk-drawers";
import { getQuickPlayCandidates } from "./quick-play";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("@/lib/data/user", () => ({
  getCurrentUser: vi.fn(),
  requireUser: vi.fn(),
}));

const prefix = "zz-desk-";
const caseSlug = `${prefix}case`;
const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));
const ids: Record<string, string> = {};
let userId: string;

async function insertPuzzle(name: string) {
  await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(puzzles)
      .values({
        typeKey: "troix",
        slug: prefix + name,
        title: name,
        difficulty: 1,
        publishedAt: new Date(Date.now() - 86_400_000),
      })
      .returning({ id: puzzles.id });
    await tx.insert(troixPuzzles).values({ puzzleId: row.id, size: 6 });
    ids[name] = row.id;
  });
}

const solve = (puzzleId: string) =>
  db.insert(attempts).values({ userId, puzzleId, completedAt: new Date(), durationMs: 1000 });

const place = async (name: string) =>
  (await getDeskDrawers(userId)).find((drawer) => drawer.place === name)!;

beforeAll(async () => {
  await seed({ db, registry, contentDir });
  for (const name of ["listed", "key", "loose", "case-1", "case-2", "named"]) await insertPuzzle(name);
  await db.insert(caseFiles).values({ slug: caseSlug, title: "The Test Case", place: "left-top" });
  await db.insert(hiddenPuzzles).values([
    { puzzleId: ids.key, place: "under-pad" },
    { puzzleId: ids.loose, place: "left-top" },
    { puzzleId: ids["case-1"], caseSlug, casePosition: 1 },
    { puzzleId: ids["case-2"], caseSlug, casePosition: 2 },
  ]);
  await db.insert(caseFileParagraphs).values([
    { caseSlug, position: 1, body: "First." },
    { caseSlug, position: 2, body: "Second.", revealPosition: 1 },
    { caseSlug, position: 3, body: "Third.", revealPosition: 2 },
    { caseSlug, position: 4, body: "Last.", closesCase: true },
  ]);
  await db.insert(deskLocks).values([
    { place: "left-top", hint: "Look under the pad." },
    { place: "right-top", solveThreshold: 2 },
  ]);
  await db.insert(deskLockKeys).values({ place: "left-top", puzzleId: ids.key });
  await db.insert(deskLockPuzzles).values({ place: "right-top", puzzleId: ids.named });
  userId = await createTestUser("desk-drawers");
}, 60_000);

afterAll(async () => {
  await db.delete(deskLocks);
  await db.delete(puzzles).where(like(puzzles.slug, `${prefix}%`));
  await db.delete(caseFiles).where(like(caseFiles.slug, `${prefix}%`));
  await deleteTestUsers();
  rmSync(contentDir, { recursive: true, force: true });
});

describe("desk content constraints", () => {
  it("needs a hidden puzzle to lie in exactly one place: its own, or its case file's", async () => {
    await insertPuzzle("nowhere");
    expect(await pgErrorCode((tx) => tx.insert(hiddenPuzzles).values({ puzzleId: ids.nowhere }))).toBe("23514");
    expect(
      await pgErrorCode((tx) =>
        tx.insert(hiddenPuzzles).values({ puzzleId: ids.nowhere, place: "left-middle", caseSlug, casePosition: 3 }),
      ),
    ).toBe("23514");
    expect(
      await pgErrorCode((tx) => tx.insert(hiddenPuzzles).values({ puzzleId: ids.nowhere, caseSlug })),
    ).toBe("23514");
    expect(
      await pgErrorCode((tx) => tx.insert(hiddenPuzzles).values({ puzzleId: ids.nowhere, caseSlug: `${prefix}missing`, casePosition: 1 })),
    ).toBe("23503");
    expect(
      await pgErrorCode((tx) => tx.insert(hiddenPuzzles).values({ puzzleId: ids.nowhere, caseSlug, casePosition: 1 })),
    ).toBe("23505");
    expect(
      await pgErrorCode((tx) => tx.insert(hiddenPuzzles).values({ puzzleId: ids.nowhere, caseSlug, casePosition: 0 })),
    ).toBe("23514");
    expect(
      await pgErrorCode((tx) => tx.insert(caseFileParagraphs).values({ caseSlug, position: 0, body: "Zero." })),
    ).toBe("23514");
    expect(
      await pgErrorCode((tx) => tx.insert(caseFileParagraphs).values({ caseSlug: `${prefix}missing`, position: 1, body: "Lost." })),
    ).toBe("23503");
  });

  it("reveals a paragraph only by a puzzle of its own case, and never by one that also closes it", async () => {
    await db.insert(caseFiles).values({ slug: `${caseSlug}-other`, title: "Other", place: "left-middle" });
    expect(
      await pgErrorCode((tx) =>
        tx.insert(caseFileParagraphs).values({ caseSlug: `${caseSlug}-other`, position: 1, body: "X", revealPosition: 1 }),
      ),
    ).toBe("23503");
    expect(
      await pgErrorCode((tx) => tx.insert(caseFileParagraphs).values({ caseSlug, position: 9, body: "X", revealPosition: 7 })),
    ).toBe("23503");
    expect(
      await pgErrorCode((tx) =>
        tx.insert(caseFileParagraphs).values({ caseSlug, position: 9, body: "X", revealPosition: 1, closesCase: true }),
      ),
    ).toBe("23514");
    expect(
      await pgErrorCode((tx) => tx.insert(caseFileParagraphs).values({ caseSlug, position: 9, body: "X", revealPosition: 2 })),
    ).toBeUndefined();
  });

  it("locks only the top drawers, and takes a key only from a hidden puzzle", async () => {
    expect(await pgErrorCode((tx) => tx.insert(deskLocks).values({ place: "left-middle", solveThreshold: 1 }))).toBe("23514");
    expect(await pgErrorCode((tx) => tx.insert(deskLocks).values({ place: "under-pad", solveThreshold: 1 }))).toBe("23514");
    expect(await pgErrorCode((tx) => tx.update(deskLocks).set({ solveThreshold: 0 }).where(sql`true`))).toBe("23514");
    expect(
      await pgErrorCode((tx) => tx.insert(deskLockKeys).values({ place: "right-top", puzzleId: ids.listed })),
    ).toBe("23503");
    expect(
      await pgErrorCode((tx) => tx.insert(deskLockTypes).values({ place: "right-top", typeKey: "zz-no-such-type" })),
    ).toBe("23503");
    expect(
      await pgErrorCode((tx) =>
        tx.insert(deskLockPuzzles).values({ place: "right-top", puzzleId: "00000000-0000-4000-8000-000000000000" }),
      ),
    ).toBe("23503");
    expect(
      await pgErrorCode((tx) => tx.insert(deskLockPuzzles).values({ place: "left-middle", puzzleId: ids.listed })),
    ).toBe("23503");
  });

  it("stores no player data: no desk table has a user column", async () => {
    const { rows } = await db.execute<{ table_name: string }>(sql`
      select table_name from information_schema.columns
      where table_name in ('case_files', 'case_file_paragraphs', 'hidden_puzzles', 'desk_locks', 'desk_lock_puzzles', 'desk_lock_types', 'desk_lock_keys')
        and column_name like '%user%'
    `);
    expect(rows).toEqual([]);
  });
});

describe("hidden puzzles are never listed", () => {
  it("leaves them out of the Collection, the type page and quick play, but keeps a listed one", async () => {
    const hidden = [ids.key, ids.loose, ids["case-1"], ids["case-2"]];
    const collection = (await getCatalogue(londonDate(new Date()))).flatMap(({ types }) => types.flatMap(({ puzzleIds }) => puzzleIds));
    const typePage = (await getTypeCatalogue("troix", londonDate(new Date())))!.puzzleIds;
    const quick = (await getQuickPlayCandidates()).map(({ id }) => id);
    for (const listing of [collection, typePage, quick]) {
      expect(listing).toContain(ids.listed);
      for (const id of hidden) expect(listing).not.toContain(id);
    }
  });
});

describe("unlock state is derived from the player's solves", () => {
  it("sends a locked drawer's message and nothing of its contents", async () => {
    const drawer = await place("left-top");
    expect(drawer).toEqual({ place: "left-top", locked: true, message: "Look under the pad." });
    const right = await place("right-top");
    expect(right).toEqual({ place: "right-top", locked: true, message: "Opens with 2 solves (you have 0) and solving named." });
    expect(JSON.stringify(await getDeskDrawers(userId))).not.toContain("The Test Case");
  });

  it("shows what is tucked in open places", async () => {
    const pad = await place("under-pad");
    expect(pad.locked).toBe(false);
    if (pad.locked) return;
    expect(pad.sheets.map(({ id }) => id)).toEqual([ids.key]);
  });

  it("opens the drawer once the key is solved, with nothing written to any desk table", async () => {
    const before = await db.execute<{ n: number }>(sql`
      select (select count(*) from desk_locks) + (select count(*) from desk_lock_keys) + (select count(*) from hidden_puzzles) as n
    `);
    await solve(ids.key);
    const drawer = await place("left-top");
    expect(drawer.locked).toBe(false);
    if (drawer.locked) return;
    expect(drawer.keyed).toBe(true);
    expect(drawer.sheets.map(({ id }) => id)).toEqual([ids.loose]);
    expect(drawer.caseFiles).toEqual([
      {
        slug: caseSlug,
        title: "The Test Case",
        report: ["First."],
        closed: false,
        sheets: [
          expect.objectContaining({ id: ids["case-1"], solved: false }),
          expect.objectContaining({ id: ids["case-2"], solved: false }),
        ],
      },
    ]);
    const after = await db.execute<{ n: number }>(sql`
      select (select count(*) from desk_locks) + (select count(*) from desk_lock_keys) + (select count(*) from hidden_puzzles) as n
    `);
    expect(after.rows).toEqual(before.rows);
  });

  it("reveals each case paragraph as its puzzle is solved, and closes the case with the last", async () => {
    const report = async () => {
      const drawer = await place("left-top");
      if (drawer.locked) throw new Error("locked");
      return drawer.caseFiles[0];
    };
    await solve(ids["case-2"]);
    expect(await report()).toMatchObject({ report: ["First.", "Third."], closed: false });
    await solve(ids["case-1"]);
    expect(await report()).toMatchObject({ report: ["First.", "Second.", "Third.", "Last."], closed: true });
  });

  it("needs every condition of a lock, and counts each player's own solves", async () => {
    await solve(ids.listed);
    expect((await place("right-top")).locked).toBe(true);
    await solve(ids.named);
    expect((await place("right-top")).locked).toBe(false);
    const other = await createTestUser("desk-drawers-other");
    const theirs = await getDeskDrawers(other);
    expect(theirs.filter(({ locked }) => locked).map(({ place: name }) => name)).toEqual(["left-top", "right-top"]);
  });

  it("opens a type lock once every listed, curated puzzle of the type is solved", async () => {
    await db.insert(deskLockTypes).values({ place: "right-top", typeKey: "troix" });
    const player = await createTestUser("desk-drawers-type");
    const locked = (await getDeskDrawers(player)).find((drawer) => drawer.place === "right-top")!;
    expect(locked).toMatchObject({ locked: true, message: expect.stringContaining("every Troix puzzle solved") });
    await db.execute(sql`
      insert into attempts (user_id, puzzle_id, completed_at, duration_ms)
      select ${player}, p.id, now(), 1000 from puzzles p where p.type_key = 'troix'
    `);
    expect((await getDeskDrawers(player)).find((drawer) => drawer.place === "right-top")!.locked).toBe(false);
    await db.delete(deskLockTypes);
  });

  it("guards a locked puzzle's solve page with the same derivation", async () => {
    const lock = (await getPuzzleLock("troix", `${prefix}case-1`))!;
    expect(lock.place).toBe("left-top");
    expect(await hasUnlocked(userId, lock)).toBe(true);
    const other = await createTestUser("desk-drawers-page");
    expect(await hasUnlocked(other, lock)).toBe(false);
    expect(await getPuzzleLock("troix", `${prefix}key`)).toBeNull();
    expect(await getPuzzleLock("troix", `${prefix}listed`)).toBeNull();
  });
});
