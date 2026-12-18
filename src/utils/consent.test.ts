import { describe, expect, it } from "vitest";
import { NOTICE_VERSION } from "@/config/analytics";
import { parseConsent, parseVisitorId } from "./consent";

describe("parseConsent", () => {
  it("is undecided without the cookie", () => {
    expect(parseConsent("a=1; b=2")).toBe("undecided");
  });

  it("reads a granted and a rejected choice for the current notice", () => {
    expect(parseConsent(`ludwig_consent=granted.${NOTICE_VERSION}`)).toBe("granted");
    expect(parseConsent(`x=1; ludwig_consent=rejected.${NOTICE_VERSION}; y=2`)).toBe("rejected");
  });

  it("asks again when the notice version changed", () => {
    expect(parseConsent(`ludwig_consent=granted.${NOTICE_VERSION - 1}`)).toBe("undecided");
  });

  it("ignores a malformed value", () => {
    expect(parseConsent("ludwig_consent=maybe.1")).toBe("undecided");
    expect(parseConsent("ludwig_consent=granted")).toBe("undecided");
  });
});

describe("parseVisitorId", () => {
  it("accepts only a uuid", () => {
    const id = "6f1d1b64-4a7c-4a53-9c0e-0d0b6a5a1f10";
    expect(parseVisitorId(`ludwig_vid=${id}`)).toBe(id);
    expect(parseVisitorId("ludwig_vid=nope")).toBeNull();
    expect(parseVisitorId("")).toBeNull();
  });
});
