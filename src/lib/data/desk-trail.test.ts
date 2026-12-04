import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { stepPublishedAt, TRAIL_STEPS, TRAIL_VOLUME } from "@/config/trail";
import { db } from "@/db";
import { createTestUser, deleteTestUsers } from "@/db/integrity/harness";
import { attempts, puzzleCategories, puzzleTypes, puzzles } from "@/db/schema";
import { getCurrentUser } from "@/lib/data/user";
import { registry } from "@/puzzles/__fixture/registry";
import { addDays, londonDate } from "@/utils/london-time";
import { seed } from "../../../scripts/seed";
import { getDeskTrail } from "./desk";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("@/lib/data/user", () => ({
  getCurrentUser: vi.fn(),
  requireUser: vi.fn(),
}));

const lookups = {
  categories: [{ key: "__fixture", name: "Fixture", sort: 99 }],
  types: [
    {
      key: "__fixture",
      categoryKey: "__fixture",
      name: "Fixture",
      description: "Test-only type",
      subtypeTable: "fixture_puzzles",
      sort: 99,
    },
  ],
  volumes: [{ slug: TRAIL_VOLUME, title: "The Snowed-In Case", cover: "ink" as const, sort: 5 }],
};

/** The air date that puts step 3 out today and step 4 tomorrow. */
const AIR_DATE = addDays(londonDate(new Date()), TRAIL_STEPS - 3);
const steps = Array.from({ length: TRAIL_STEPS }, (_, i) => i + 1);
const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-desk-trail-"));
const ids: Record<number, string> = {};
let userId: string;

const cleanUp = async () => {
  await db.delete(puzzles).where(eq(puzzles.typeKey, "__fixture"));
  await db.delete(puzzleTypes).where(eq(puzzleTypes.key, "__fixture"));
  await db.delete(puzzleCategories).where(eq(puzzleCategories.key, "__fixture"));
};

const solve = (step: number) =>
  db.insert(attempts).values({ userId, puzzleId: ids[step], completedAt: new Date(), durationMs: 1000 });

beforeAll(async () => {
  vi.stubEnv("TRAIL_AIR_DATE", AIR_DATE);
  await cleanUp();
  mkdirSync(path.join(contentDir, "__fixture"));
  for (const step of steps) {
    writeFileSync(
      path.join(contentDir, "__fixture", `trail-step-${step}.ts`),
      `export const meta = { slug: "trail-step-${step}", title: "Secret Step ${step}", difficulty: 2, volume: "${TRAIL_VOLUME}", volumePosition: ${step}, publishedAt: new Date("${stepPublishedAt(step, AIR_DATE).toISOString()}") };
export const content = { note: "n", items: [{ position: 0, label: "a" }] };
`,
    );
  }
  const result = await seed({ db, registry, contentDir, lookups });
  expect(result.failures).toEqual([]);
  const rows = await db.query.puzzles.findMany({
    where: { typeKey: "__fixture" },
    columns: { id: true, volumePosition: true },
  });
  for (const row of rows) if (row.volumePosition) ids[row.volumePosition] = row.id;
  userId = await createTestUser("desk-trail");
  vi.mocked(getCurrentUser).mockResolvedValue({ id: userId } as Awaited<ReturnType<typeof getCurrentUser>>);
}, 60_000);

afterAll(async () => {
  vi.unstubAllEnvs();
  await deleteTestUsers();
  await cleanUp();
  rmSync(contentDir, { recursive: true, force: true });
});

describe("getDeskTrail", () => {
  it("carries only the released and solved counts and the closed flag", async () => {
    await solve(1);
    const trail = await getDeskTrail();
    expect(trail).toEqual({ released: 3, solved: 1, closed: false });
    const sent = JSON.stringify(trail);
    for (const forbidden of ["Secret Step", "trail-step", "Case closed", ids[4], ids[7]]) {
      expect(sent).not.toContain(forbidden);
    }
  });

  it("is closed once the last step is solved", async () => {
    await solve(7);
    expect(await getDeskTrail()).toEqual({ released: 3, solved: 2, closed: true });
  });

  it("counts nothing solved when signed out", async () => {
    vi.mocked(getCurrentUser).mockResolvedValueOnce(null);
    expect(await getDeskTrail()).toEqual({ released: 3, solved: 0, closed: false });
  });

  it("is gone once the card's window is over", async () => {
    vi.stubEnv("TRAIL_AIR_DATE", "2001-01-07");
    expect(await getDeskTrail()).toBeNull();
    vi.stubEnv("TRAIL_AIR_DATE", AIR_DATE);
  });
});
