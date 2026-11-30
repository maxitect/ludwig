import { afterEach, describe, expect, it } from "vitest";
import { db } from "@/db";
import { trailReminders } from "@/db/schema";
import { pgErrorCode } from "./harness";

const CHECK_VIOLATION = "23514";
const UNIQUE_VIOLATION = "23505";

afterEach(async () => {
  await db.delete(trailReminders);
});

describe("trail_reminders", () => {
  it("starts pending with nothing sent", async () => {
    const [row] = await db
      .insert(trailReminders)
      .values({ email: "zz-integrity@e2e.test" })
      .returning();
    expect(row).toMatchObject({ confirmedAt: null, remindedAt: null });
  });

  it("rejects an upper-case address", async () => {
    expect(
      await pgErrorCode((tx) =>
        tx.insert(trailReminders).values({ email: "ZZ@e2e.test" }),
      ),
    ).toBe(CHECK_VIOLATION);
  });

  it("rejects a second row for the same address", async () => {
    await db.insert(trailReminders).values({ email: "zz-dup@e2e.test" });
    expect(
      await pgErrorCode((tx) =>
        tx.insert(trailReminders).values({ email: "zz-dup@e2e.test" }),
      ),
    ).toBe(UNIQUE_VIOLATION);
  });

  it("rejects a reminded row that was never confirmed", async () => {
    expect(
      await pgErrorCode((tx) =>
        tx
          .insert(trailReminders)
          .values({ email: "zz-skip@e2e.test", remindedAt: new Date() }),
      ),
    ).toBe(CHECK_VIOLATION);
  });
});
