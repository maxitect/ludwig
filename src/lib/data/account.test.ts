import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { fixtureModule } from "@/puzzles/__fixture/module";
import { registry as fixtureRegistry } from "@/puzzles/__fixture/registry";
import {
  accountLimitKey,
  EXPORT_LIMIT,
} from "@/config/account";
import {
  attemptHints,
  attempts,
  dailySubscribers,
  feedback,
  puzzleCategories,
  puzzleRatings,
  puzzleTypes,
  puzzles,
  rateLimit,
  session,
  trailReminders,
  user,
  userFavouriteTypes,
  userSettings,
  userTypeVisits,
  verification,
} from "@/db/schema";

vi.mock("@/puzzles/registry", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/puzzles/registry")>();
  return {
    ...original,
    registry: fixtureRegistry,
    getPuzzleModule: (key: string) =>
      original.getPuzzleModule(key, fixtureRegistry),
  };
});
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("@/lib/data/desk-drawers", () => ({ getDeskDrawers: async () => [] }));

vi.mock("@/lib/data/user", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/data/user")>()),
  requireAdmin: async () => ({ id: "admin" }),
}));

const request = vi.hoisted(() => ({ cookie: "" }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ cookie: request.cookie }),
  cookies: async () => ({ toString: () => request.cookie }),
}));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
  after: (task: Promise<unknown> | (() => Promise<unknown>)) => {
    void (typeof task === "function" ? task() : task);
  },
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));

const { auth, authBaseURL } = await import("@/lib/auth");
const { deleteAccount } = await import("@/lib/actions/account");
const { exportAccountData, readAddressRows } = await import("./account-export");
const { deleteAddressRows } = await import("./account-delete");
const { takeRateLimit } = await import("./rate-limit");
const { upsertFeedbackReasons } = await import("./feedback");
const { getAdminAccount, getAdminAccountList } = await import("./admin-accounts");

const PASSWORD = "correct-horse-battery";

async function signedInUser(label: string) {
  const email = `t266-${label}-${Date.now()}@test.local`;
  const { user: created } = await auth.api.signUpEmail({
    body: { email, password: PASSWORD, name: "Tester" },
  });
  await db.update(user).set({ emailVerified: true }).where(eq(user.id, created.id));
  const { headers } = await auth.api.signInEmail({
    body: { email, password: PASSWORD },
    returnHeaders: true,
  });
  const cookie = headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  return { id: created.id, email, cookie };
}

let fixturePuzzleId: string;

async function seedFixturePuzzle() {
  await db
    .insert(puzzleCategories)
    .values({ key: "__fixture", name: "Fixture", sort: 99 })
    .onConflictDoNothing();
  await db
    .insert(puzzleTypes)
    .values({
      key: "__fixture",
      categoryKey: "__fixture",
      name: "Fixture",
      description: "Test-only type",
      subtypeTable: "fixture_puzzles",
      sort: 99,
    })
    .onConflictDoNothing();
  await db.delete(puzzles).where(eq(puzzles.slug, "t266-fixture"));
  fixturePuzzleId = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(puzzles)
      .values({
        typeKey: "__fixture",
        slug: "t266-fixture",
        title: "Fixture",
        difficulty: 1,
        publishedAt: new Date(Date.now() - 1000),
      })
      .returning({ id: puzzles.id });
    await fixtureModule.upsertContent(tx, row.id, {
      note: "the-secret-note",
      items: [{ position: 0, label: "alpha" }],
    });
    return row.id;
  });
}

async function seedAccount(userId: string, email: string) {
  const [attempt] = await db
    .insert(attempts)
    .values({ userId, puzzleId: fixturePuzzleId, completedAt: new Date(), durationMs: 1 })
    .returning({ id: attempts.id });
  await db.transaction((tx) =>
    fixtureModule.replaceAttemptState(tx, attempt.id, {
      rows: [{ position: 0, value: "mine" }],
    }),
  );
  await db.insert(attemptHints).values({ attemptId: attempt.id, kind: "check_all" });
  await db.insert(userSettings).values({ userId, theme: "ink", notifyStreak: true });
  await db.insert(userFavouriteTypes).values({ userId, typeKey: "__fixture" });
  await db.insert(userTypeVisits).values({ userId, typeKey: "__fixture" });
  await db.insert(trailReminders).values({ email, confirmedAt: new Date() });
  await db.insert(dailySubscribers).values({ email });
  await db
    .insert(verification)
    .values({
      identifier: `reset-password:abc-${userId}`,
      value: userId,
      expiresAt: new Date(Date.now() + 3_600_000),
    });
  await takeRateLimit(accountLimitKey("export", userId), EXPORT_LIMIT);
  await upsertFeedbackReasons();
  await db.insert(puzzleRatings).values({ userId, puzzleId: fixturePuzzleId, liked: true });
  await db.insert(feedback).values({ userId, reason: "idea", body: `made-up note from ${email}` });
}

async function rowsLeft(userId: string, email: string) {
  const tables = await db.execute<{ table_name: string }>(sql`
    select distinct table_name from information_schema.columns
    where table_schema = 'public' and column_name = 'user_id'
      and table_name in (select table_name from information_schema.tables where table_type = 'BASE TABLE')
  `);
  let left = 0;
  for (const { table_name } of tables.rows) {
    const result = await db.execute<{ n: number }>(
      sql`select count(*)::int as n from ${sql.identifier(table_name)} where user_id = ${userId}`,
    );
    left += result.rows[0].n;
  }
  const [{ n: users }] = (
    await db.execute<{ n: number }>(sql`select count(*)::int as n from "user" where id = ${userId}`)
  ).rows;
  const [{ n: reminders }] = (
    await db.execute<{ n: number }>(sql`select count(*)::int as n from trail_reminders where email = ${email}`)
  ).rows;
  const [{ n: morning }] = (
    await db.execute<{ n: number }>(sql`select count(*)::int as n from daily_subscribers where email = ${email}`)
  ).rows;
  const [{ n: tokens }] = (
    await db.execute<{ n: number }>(sql`select count(*)::int as n from verification where value = ${userId}`)
  ).rows;
  const [{ n: limiter }] = (
    await db.execute<{ n: number }>(sql`select count(*)::int as n from rate_limit where key like ${`account:%:${userId}`}`)
  ).rows;
  return { left, users, reminders: reminders + morning, tokens, limiter };
}

afterAll(async () => {
  await db.delete(user).where(sql`${user.email} like 't266-%@test.local'`);
  await db.delete(rateLimit).where(sql`${rateLimit.key} like 'account:%'`);
  await db.delete(puzzles).where(eq(puzzles.slug, "t266-fixture"));
  await db.delete(puzzleTypes).where(eq(puzzleTypes.key, "__fixture"));
  await db.delete(puzzleCategories).where(eq(puzzleCategories.key, "__fixture"));
});

describe("every table that references an account", () => {
  it("cascades from user and from attempts, so one delete removes everything", async () => {
    const result = await db.execute<{ t: string; ref: string; del: string }>(sql`
      select conrelid::regclass::text t, confrelid::regclass::text ref, confdeltype::text del
      from pg_constraint
      where contype = 'f' and confrelid in ('"user"'::regclass, 'attempts'::regclass)
    `);
    expect(result.rows.length).toBeGreaterThan(40);
    expect(result.rows.filter((row) => row.del !== "c")).toEqual([]);
  });
});

describe("an address with no account", () => {
  it("is exported and deleted by address, whatever its case", async () => {
    const email = `t266-address-${Date.now()}@test.local`;
    await db.insert(dailySubscribers).values({ email });
    await db.insert(trailReminders).values({ email });
    const kept = await readAddressRows(email.toUpperCase());
    expect(kept.morningEmailWithoutAccount?.askedAt).toBeInstanceOf(Date);
    expect(kept.trailReminder?.askedAt).toBeInstanceOf(Date);
    expect(await deleteAddressRows(email.toUpperCase())).toBe(2);
    expect(await readAddressRows(email)).toEqual({ morningEmailWithoutAccount: null, trailReminder: null });
  });
});

describe("deleting an account", () => {
  let mine: Awaited<ReturnType<typeof signedInUser>>;
  let other: Awaited<ReturnType<typeof signedInUser>>;

  beforeAll(async () => {
    await seedFixturePuzzle();
    mine = await signedInUser("a");
    other = await signedInUser("b");
    await seedAccount(mine.id, mine.email);
    await seedAccount(other.id, other.email);
  });

  it("refuses without the password, with a wrong one, and without a session", async () => {
    request.cookie = mine.cookie;
    for (const password of ["", "not-the-password-1"]) {
      const form = new FormData();
      form.set("password", password);
      const state = await deleteAccount({}, form);
      expect(state.error).toBeTruthy();
    }
    request.cookie = "";
    const form = new FormData();
    form.set("password", PASSWORD);
    await expect(deleteAccount({}, form)).rejects.toThrow("Unauthorised");
    expect((await rowsLeft(mine.id, mine.email)).users).toBe(1);
  });

  it("ignores a submitted user id: only the session's account can go", async () => {
    const forger = await signedInUser("forger");
    await auth.api.deleteUser({
      headers: new Headers({ cookie: forger.cookie }),
      body: { password: PASSWORD, userId: other.id } as never,
    });
    expect((await rowsLeft(forger.id, forger.email)).users).toBe(0);
    expect((await rowsLeft(other.id, other.email)).users).toBe(1);
  });

  it("refuses Better Auth's own delete and change-email endpoints, so only the actions can reach them", async () => {
    for (const [path, body] of [
      ["/delete-user", {}],
      ["/change-email", { newEmail: "t266-moved@test.local" }],
    ] as const) {
      const response = await auth.handler(
        new Request(`${authBaseURL}/api/auth${path}`, {
          method: "POST",
          headers: {
            cookie: mine.cookie,
            origin: authBaseURL ?? "",
            "content-type": "application/json",
          },
          body: JSON.stringify(body),
        }),
      );
      expect(response.status, path).toBe(404);
    }
    expect((await rowsLeft(mine.id, mine.email)).users).toBe(1);
  });

  it("exports only the caller's rows, with no answer in them", async () => {
    request.cookie = other.cookie;
    const data = await exportAccountData();
    expect(data.account?.email).toBe(other.email);
    expect(data.attempts).toHaveLength(1);
    expect(data.attempts[0].hintsUsed).toHaveLength(1);
    expect(data.settings?.theme).toBe("ink");
    expect(data.settings?.flatDesk).toBeNull();
    expect(data.favouriteTypes).toHaveLength(1);
    expect(data.feedback).toEqual([
      expect.objectContaining({ reason: "Idea", puzzle: null, type: null, message: `made-up note from ${other.email}` }),
    ]);
    expect(data.ratings).toEqual([expect.objectContaining({ puzzle: "t266-fixture", liked: true })]);
    expect(data.emailPreferences.trailReminder).not.toBeNull();
    expect(data.emailPreferences.morningEmailWithoutAccount).not.toBeNull();
    expect(JSON.stringify(data)).not.toContain(mine.email);
    expect(JSON.stringify(data)).toContain("mine");
    expect(JSON.stringify(data)).not.toContain("the-secret-note");
    expect(Object.keys(data.attempts[0]).sort()).toEqual(
      [
        "hintsUsed",
        "lastSavedAt",
        "puzzle",
        "puzzleTitle",
        "savedState",
        "solvedAt",
        "startedAt",
        "timeMs",
        "type",
      ].sort(),
    );
  });

  it("deletes the account and every row tied to it, and leaves other accounts alone", async () => {
    const listBefore = await getAdminAccountList({ q: mine.email, sort: "created", descending: true, page: 1 });
    expect(JSON.stringify(listBefore)).toContain(mine.email);
    expect(await getAdminAccount(mine.id)).not.toBeNull();
    expect(await rowsLeft(mine.id, mine.email)).toMatchObject({ users: 1, reminders: 2, tokens: 1 });
    request.cookie = mine.cookie;
    const form = new FormData();
    form.set("password", PASSWORD);
    await expect(deleteAccount({}, form)).rejects.toThrow("REDIRECT:/account-deleted");
    expect(await rowsLeft(mine.id, mine.email)).toEqual({
      left: 0,
      users: 0,
      reminders: 0,
      tokens: 0,
      limiter: 0,
    });
    expect(JSON.stringify(await getAdminAccountList({ q: mine.email, sort: "created", descending: true, page: 1 }))).not.toContain(mine.email);
    expect(await getAdminAccount(mine.id)).toBeNull();
    expect(await db.select().from(session).where(eq(session.userId, mine.id))).toEqual([]);
    expect(await db.select().from(rateLimit).where(sql`key like ${`account:%:${mine.id}`}`)).toEqual([]);
    const survivor = await rowsLeft(other.id, other.email);
    expect(survivor.users).toBe(1);
    expect(survivor.left).toBeGreaterThan(0);
    expect(survivor.reminders).toBe(2);
  });

  it("makes a deleted session useless", async () => {
    request.cookie = mine.cookie;
    const { exportAccountData: exporter } = await import("./account-export");
    await expect(exporter()).rejects.toThrow("Unauthorised");
  });
});
