import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createTestUser, deleteTestUsers } from "@/db/integrity/harness";

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ toString: () => "" }),
}));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@/lib/auth", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/auth")>();
  const api = Object.create(original.auth.api, {
    getSession: {
      value: async () =>
        session.userId ? { user: { id: session.userId } } : null,
    },
  });
  return { ...original, auth: { ...original.auth, api } };
});

const modules = await Promise.all([
  import("./admin"),
  import("./admin-overview"),
  import("./admin-traffic"),
  import("./admin-puzzles"),
  import("./admin-accounts"),
  import("./admin-jobs"),
  import("./admin-feedback"),
  import("./admin-search"),
]);
const { requireAdmin } = await import("./user");

type Read = (...args: unknown[]) => Promise<unknown>;
const reads = modules.flatMap((module) =>
  Object.entries(module).map(([name, read]) => [name, read as Read] as const),
);

beforeEach(() => {
  session.userId = null;
});
afterAll(deleteTestUsers);

describe("admin reads authorise for themselves", () => {
  it("exports the reads this test covers", () => {
    expect(reads.length).toBeGreaterThanOrEqual(25);
  });

  it.each(reads)("%s rejects without a session", async (_, read) => {
    await expect(read("30", new Date(), undefined)).rejects.toThrow("Unauthorised");
  });

  it.each(reads)(
    "%s rejects a session without an admins row",
    async (_, read) => {
      session.userId = crypto.randomUUID();
      await expect(read("30", new Date(), undefined)).rejects.toThrow("Forbidden");
    },
  );
});

describe("requireAdmin", () => {
  it("admits a user with a row and refuses once the row is deleted", async () => {
    const userId = await createTestUser("admin");
    session.userId = userId;
    await expect(requireAdmin()).rejects.toThrow("Forbidden");
    await db.insert(admins).values({ userId });
    await expect(requireAdmin()).resolves.toMatchObject({ id: userId });
    await db.delete(admins).where(eq(admins.userId, userId));
    await expect(requireAdmin()).rejects.toThrow("Forbidden");
  });
});
