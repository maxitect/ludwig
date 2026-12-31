import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { inArray, like, sql } from "drizzle-orm";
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
import { addDays, londonDate, londonMidnight } from "@/utils/london-time";
import { exportAccountData } from "./account-export";
import { getCatalogue, getTypeCatalogue } from "./catalogue";
import { getCaseFilePlace, getDeskDrawers, getPuzzleLock, hasUnlocked } from "./desk-drawers";
import { getQuickPlayCandidates } from "./quick-play";
import { requireUser } from "./user";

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
    expect(drawer).toEqual({ place: "left-top", locked: true, fastening: "lock", message: "Look under the pad." });
    const right = await place("right-top");
    expect(right).toEqual({ place: "right-top", locked: true, fastening: "lock", message: "Opens with 2 solves (you have 0) and solving named." });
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

describe("a jammed drawer", () => {
  const jamCase = `${caseSlug}-jam`;
  const inside = ["jam-filed", "jam-loose"];
  const contents = ["jam-key", ...inside];
  const yesterday = () => new Date(Date.now() - 86_400_000);
  const tomorrow = () => addDays(londonDate(new Date()), 1);
  const publish = (at: Date, names = contents) =>
    db.update(puzzles).set({ publishedAt: at }).where(inArray(puzzles.id, names.map((name) => ids[name])));
  const jammed = async (player: string, today?: string) =>
    (await getDeskDrawers(player, today)).find((drawer) => drawer.place === "right-bottom")!;
  /** Nothing of the drawer's other contents: no title, slug or id, of a puzzle or of the case file. */
  const holdsNothingElse = (sent: unknown) => {
    const text = JSON.stringify(sent);
    for (const name of inside) {
      expect(text).not.toContain(prefix + name);
      expect(text).not.toContain(ids[name]);
      expect(text).not.toContain(`"${name}"`);
    }
    expect(text).not.toContain("The Jammed Case");
    expect(text).not.toContain(jamCase);
  };
  let player: string;

  beforeAll(async () => {
    for (const name of contents) await insertPuzzle(name);
    await db.insert(caseFiles).values({ slug: jamCase, title: "The Jammed Case", place: "right-bottom" });
    await db.insert(hiddenPuzzles).values([
      { puzzleId: ids["jam-key"], place: "right-bottom" },
      { puzzleId: ids["jam-loose"], place: "right-bottom" },
      { puzzleId: ids["jam-filed"], caseSlug: jamCase, casePosition: 1 },
    ]);
    await db.insert(caseFileParagraphs).values({ caseSlug: jamCase, position: 1, body: "Jammed." });
    await db.insert(deskLocks).values({ place: "right-bottom", fastening: "jam" });
    await db.insert(deskLockKeys).values({ place: "right-bottom", puzzleId: ids["jam-key"] });
    player = await createTestUser("desk-drawers-jam");
  });

  it("sends its message and its key's card only", async () => {
    const drawer = await jammed(player);
    expect(drawer).toEqual({
      place: "right-bottom",
      locked: true,
      fastening: "jam",
      message: "Something is caught behind it.",
      scrap: expect.objectContaining({ id: ids["jam-key"], href: `/puzzles/troix/${prefix}jam-key`, solved: false }),
    });
    holdsNothingElse(await getDeskDrawers(player));
  });

  it("shuts the solve pages of what is inside, and leaves its own key's open", async () => {
    for (const name of inside) {
      const lock = (await getPuzzleLock("troix", prefix + name))!;
      expect(lock).toMatchObject({ place: "right-bottom", fastening: "jam" });
      expect(await hasUnlocked(player, lock)).toBe(false);
    }
    expect(await getPuzzleLock("troix", `${prefix}jam-key`)).toBeNull();
  });

  it("is not sent while its key is unpublished, nor its case file, until their day", async () => {
    await publish(londonMidnight(tomorrow()));
    const before = await getDeskDrawers(player);
    expect(before.find((drawer) => drawer.place === "right-bottom")).toEqual({
      place: "right-bottom",
      locked: false,
      keyed: false,
      sheets: [],
      caseFiles: [],
    });
    holdsNothingElse(before);
    expect(JSON.stringify(before)).not.toContain(ids["jam-key"]);
    // The same read on the day itself, as the first one after midnight makes it.
    expect(await jammed(player, tomorrow())).toMatchObject({ locked: true, scrap: { id: ids["jam-key"] } });
    await publish(yesterday());
    expect(await jammed(player)).toMatchObject({ locked: true, scrap: { id: ids["jam-key"] } });
  });

  it("is an empty drawer while its key is unpublished, even if what is inside came out early", async () => {
    await publish(londonMidnight(tomorrow()), ["jam-key"]);
    const before = await getDeskDrawers(player);
    expect(before.find((drawer) => drawer.place === "right-bottom")).toMatchObject({ locked: false, sheets: [], caseFiles: [] });
    holdsNothingElse(before);
    for (const name of inside) expect(await getPuzzleLock("troix", prefix + name)).toMatchObject({ fastening: "jam" });
    await publish(yesterday(), ["jam-key"]);
    expect(await jammed(player)).toMatchObject({ locked: true, scrap: { id: ids["jam-key"] } });
  });

  it("does not send a case file with no published puzzle, jam or no jam", async () => {
    await db.insert(caseFiles).values({ slug: `${jamCase}-bare`, title: "A Bare Folder", place: "left-middle" });
    await insertPuzzle("bare");
    await publish(londonMidnight(tomorrow()), ["bare"]);
    await db.insert(hiddenPuzzles).values({ puzzleId: ids.bare, caseSlug: `${jamCase}-bare`, casePosition: 1 });
    expect(JSON.stringify(await getDeskDrawers(player))).not.toContain("A Bare Folder");
    await publish(yesterday(), ["bare"]);
    expect(JSON.stringify(await getDeskDrawers(player))).toContain("A Bare Folder");
  });

  it("opens once its key is solved, and is not a key held in the account export", async () => {
    await db.insert(attempts).values({ userId: player, puzzleId: ids["jam-key"], completedAt: new Date(), durationMs: 1000 });
    const drawer = await jammed(player);
    expect(drawer).toMatchObject({ locked: false, keyed: false, freed: "Reach behind and lift out the winding key." });
    if (drawer.locked) return;
    expect(drawer.sheets.map(({ id }) => id).sort()).toEqual([ids["jam-key"], ids["jam-loose"]].sort());
    expect(drawer.caseFiles).toMatchObject([{ title: "The Jammed Case", sheets: [{ id: ids["jam-filed"] }] }]);
    expect(await hasUnlocked(player, (await getPuzzleLock("troix", `${prefix}jam-filed`))!)).toBe(true);
    vi.mocked(requireUser).mockResolvedValue({ id: player, email: "jam@test.local" } as Awaited<ReturnType<typeof requireUser>>);
    expect((await exportAccountData()).deskUnlocked).not.toContain("right-bottom");
  });

  it("drops the freed line once a puzzle of the case is solved", async () => {
    await db.insert(attempts).values({ userId: player, puzzleId: ids["jam-filed"], completedAt: new Date(), durationMs: 1000 });
    expect(await jammed(player)).not.toHaveProperty("freed");
  });

  it("is a drawer's: any drawer jams, the calendar pad does not", async () => {
    expect(await pgErrorCode((tx) => tx.insert(deskLocks).values({ place: "left-middle", fastening: "jam" }))).toBeUndefined();
    expect(await pgErrorCode((tx) => tx.insert(deskLocks).values({ place: "under-pad", fastening: "jam" }))).toBe("23514");
    expect(await pgErrorCode((tx) => tx.insert(deskLocks).values({ place: "left-bottom", fastening: "lock" }))).toBe("23514");
  });

  it("leads a solve page back to its case file by the drawer it lies in, never its name: from each filed puzzle, and from the key that frees the drawer", async () => {
    expect(await getCaseFilePlace("troix", `${prefix}jam-filed`)).toBe("right-bottom");
    expect(await getCaseFilePlace("troix", `${prefix}jam-key`)).toBe("right-bottom");
    for (const name of ["key", "loose", "listed", "no-such-puzzle"]) {
      expect(await getCaseFilePlace("troix", prefix + name)).toBeNull();
    }
  });
});
