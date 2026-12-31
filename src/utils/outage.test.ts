import { DrizzleQueryError } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { stampOutageDigest } from "@/db/stamp-outage";
import { causedByOutage, isOutage, OUTAGE_DIGEST } from "./outage";

const coded = (code: string) => Object.assign(new Error("made up"), { code });
const query = (cause: Error) => new DrizzleQueryError("select 1", [], cause);

describe("isOutage", () => {
  it.each(["53000", "08006", "08001", "57P01", "57P02", "57P03", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT"])(
    "takes %s as an outage, alone or wrapped by Drizzle",
    (code) => {
      expect(isOutage(coded(code))).toBe(true);
      expect(isOutage(query(coded(code)))).toBe(true);
    },
  );

  it("takes a connection that pg closed or gave up on, which has no code", () => {
    expect(isOutage(query(new Error("Connection terminated unexpectedly")))).toBe(true);
    expect(isOutage(new Error("timeout expired"))).toBe(true);
  });

  it("looks inside the errors of a refusal on every address", () => {
    expect(isOutage(new AggregateError([coded("ECONNREFUSED")]))).toBe(true);
  });

  it("does not take any other failure for one", () => {
    expect(isOutage(coded("23505"))).toBe(false);
    expect(isOutage(query(coded("23505")))).toBe(false);
    expect(isOutage(new TypeError("x is not a function"))).toBe(false);
    expect(isOutage(new TypeError("fetch failed", { cause: coded("ECONNREFUSED") }))).toBe(false);
    expect(isOutage(undefined)).toBe(false);
  });

  it("does not take a visitor who left, or another service that hung up, for one", () => {
    expect(isOutage(Object.assign(new Error("aborted"), { code: "ECONNRESET" }))).toBe(false);
    expect(isOutage(new TypeError("terminated", { cause: coded("ECONNRESET") }))).toBe(false);
  });

  it("knows one by its digest, which is all that crosses to the browser", () => {
    expect(isOutage(Object.assign(new Error("omitted"), { digest: OUTAGE_DIGEST }))).toBe(true);
    expect(isOutage(Object.assign(new Error("omitted"), { digest: "123456" }))).toBe(false);
  });
});

describe("stampOutageDigest", () => {
  it("gives a query that failed for an outage the fixed digest, and leaves any other to be given its own", () => {
    stampOutageDigest();
    expect((query(coded("53000")) as { digest?: string }).digest).toBe(OUTAGE_DIGEST);
    const other = query(coded("23505")) as DrizzleQueryError & { digest?: string };
    expect(other.digest).toBeUndefined();
    other.digest = "123456";
    expect(other.digest).toBe("123456");
    expect(causedByOutage(other)).toBe(false);
  });
});
