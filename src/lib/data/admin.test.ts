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

const admin = await import("./admin");
const { requireAdmin } = await import("./user");

const reads = Object.entries(admin);

beforeEach(() => {
  session.userId = null;
});
afterAll(deleteTestUsers);

describe("admin reads authorise for themselves", () => {
  it("exports the reads this test covers", () => {
    expect(reads.length).toBeGreaterThanOrEqual(6);
  });

  it.each(reads)("%s rejects without a session", async (_, read) => {
    await expect(read(30)).rejects.toThrow("Unauthorised");
  });

  it.each(reads)(
    "%s rejects a session without an admins row",
    async (_, read) => {
      session.userId = crypto.randomUUID();
      await expect(read(30)).rejects.toThrow("Forbidden");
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
