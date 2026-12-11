import { describe, expect, it } from "vitest";
import { CONTACT_EMAIL } from "@/config/about";
import { deliveryFor } from "./delivery";

const real = "someone@example.com";

describe("deliveryFor", () => {
  it.each([real, CONTACT_EMAIL])(
    "production sends %s when the key is set",
    (to) => {
      expect(deliveryFor({ to, isProduction: true, hasKey: true })).toEqual({
        action: "send",
      });
    },
  );

  it("production still logs reserved test domains", () => {
    expect(
      deliveryFor({ to: "a@e2e.test", isProduction: true, hasKey: true }).action,
    ).toBe("log");
  });

  it("production throws without a key", () => {
    expect(
      deliveryFor({ to: real, isProduction: true, hasKey: false }).action,
    ).toBe("throw");
  });

  it.each([true, false])(
    "outside production skips a real address by domain only (key %s)",
    (hasKey) => {
      expect(deliveryFor({ to: real, isProduction: false, hasKey })).toEqual({
        action: "skip",
        domain: "example.com",
      });
    },
  );

  it("outside production logs reserved domains and never sends them", () => {
    for (const to of ["a@e2e.test", "b@x.local", "C@E2E.TEST"]) {
      expect(deliveryFor({ to, isProduction: false, hasKey: true }).action).toBe(
        "log",
      );
    }
  });

  it("outside production sends the owner's address with a key, logs it without", () => {
    expect(
      deliveryFor({
        to: CONTACT_EMAIL.toUpperCase(),
        isProduction: false,
        hasKey: true,
      }).action,
    ).toBe("send");
    expect(
      deliveryFor({ to: CONTACT_EMAIL, isProduction: false, hasKey: false })
        .action,
    ).toBe("log");
  });

  it.each([
    "someone@example.com, a@e2e.test",
    "a@e2e.test, someone@example.com",
    `${CONTACT_EMAIL}, someone@example.com`,
    `someone@example.com, ${CONTACT_EMAIL}`,
    "someone@example.com;a@e2e.test",
  ])("outside production skips several recipients in one string: %s", (to) => {
    expect(
      deliveryFor({ to, isProduction: false, hasKey: true }).action,
    ).toBe("skip");
  });

  it("never logs an address it cannot split as a domain", () => {
    expect(
      deliveryFor({ to: "someone", isProduction: false, hasKey: true }),
    ).toEqual({ action: "skip", domain: "unknown" });
  });

  it("does not match a lookalike of an allowlisted address", () => {
    expect(
      deliveryFor({
        to: `x${CONTACT_EMAIL}`,
        isProduction: false,
        hasKey: true,
      }).action,
    ).toBe("skip");
    expect(
      deliveryFor({ to: "a@e2e.test.com", isProduction: false, hasKey: true })
        .action,
    ).toBe("skip");
  });
});
