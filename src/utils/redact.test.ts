import { describe, expect, it } from "vitest";
import { redact } from "./redact";

describe("redact", () => {
  it.each([
    ["mail to a.b+c@example.co.uk bounced", "mail to [email] bounced"],
    ["GET /x/a%40example.com", "GET /x/[email]"],
    ["Failed query: insert\nparams: id,TOWER", "Failed query: insert\nparams: [redacted]"],
    ["Key (email)=(a@b.com) already exists", "Key (email)=([redacted]) already exists"],
    ["https://x.test/unsubscribe?token=abc.def failed", "https://x.test/unsubscribe failed"],
    ["/api/auth/reset-password/SeCrEt123", "/api/auth/reset-password/[token]"],
    ["limit for 203.0.113.9|/sign-in", "limit for [ip]|/sign-in"],
    ["next@16.5.1 threw. Why?", "next@16.5.1 threw. Why?"],
  ])("%s", (input, output) => {
    expect(redact(input)).toBe(output);
  });
});
