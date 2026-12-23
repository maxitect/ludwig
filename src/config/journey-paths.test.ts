import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isRecordablePath } from "@/utils/journey";

const appDir = path.resolve(__dirname, "../app");

function routes(dir: string, prefix = ""): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      const isGroup = entry.startsWith("(") && entry.endsWith(")");
      return routes(full, isGroup ? prefix : `${prefix}/${entry}`);
    }
    return /^(page|route)\.tsx?$/.test(entry) ? [prefix || "/"] : [];
  });
}

/** Routes that are never recorded: private, token-carrying, internal or tagged-link ones. */
const NEVER = [
  /^\/admin/,
  /^\/api\//,
  /^\/go\//,
  /^\/dev\//,
  /^\/serwist\//,
  /^\/offline$/,
  /^\/(sign-in|sign-up|forgot-password|reset-password|verified)$/,
  /^\/(settings|account-deleted|unsubscribe|unsubscribed)$/,
  /^\/snowed-in\/confirm$/,
  /^\/daily-email\/confirm$/,
];

const sample = (route: string) => route.replace(/\[\.\.\.\w+\]/g, "x").replace(/\[\w+\]/g, "x");

describe("the journey allow-list", () => {
  const all = routes(appDir);

  it("finds the app's routes", () => {
    expect(all.length).toBeGreaterThan(30);
  });

  it("answers for every route: recorded, or on the never list", () => {
    const undecided = all.filter(
      (route) => !isRecordablePath(sample(route)) && !NEVER.some((never) => never.test(route)),
    );
    expect(undecided).toEqual([]);
  });

  it("records no route on the never list", () => {
    const recorded = all.filter(
      (route) => NEVER.some((never) => never.test(route)) && isRecordablePath(sample(route)),
    );
    expect(recorded).toEqual([]);
  });

  it("records no admin, api, go, dev, auth, account, unsubscribe or confirm path", () => {
    for (const p of ["/admin/accounts/1", "/api/consent", "/go/print", "/dev/x", "/sign-in", "/settings", "/unsubscribe", "/snowed-in/confirm", "/daily-email/confirm"]) {
      expect(isRecordablePath(p), p).toBe(false);
    }
  });
});
