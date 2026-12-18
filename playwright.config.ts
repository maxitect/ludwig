import { existsSync } from "node:fs";
import { cpus, loadavg } from "node:os";
import { defineConfig, devices } from "@playwright/test";
import { machineBusy, SCENE_BUSY } from "./e2e/helpers/load";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

/** The bypass secret goes only to this project's own Vercel origins, never to whatever base URL a run is given. */
const bypass = /^(ludwigpuzzles\.com|ludwig-orcin\.vercel\.app|ludwig-[a-z0-9-]+-maxitects-projects\.vercel\.app)$/.test(
  new URL(baseURL).hostname,
)
  ? process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  : undefined;

/** Every spec starts with the cookie notice answered, so the banner never covers a control; `consent-banner.spec.ts` starts without it. */
const consentAnswered = {
  cookies: [
    {
      name: "ludwig_consent",
      value: "rejected.1",
      domain: new URL(baseURL).hostname,
      path: "/",
      expires: Math.floor(Date.now() / 1000) + 365 * 86_400,
      httpOnly: false,
      secure: false,
      sameSite: "Lax" as const,
    },
  ],
  origins: [],
};

/**
 * `@visual` specs wait for a WebGL scene to draw, which on a machine running other agents' gates takes longer than any
 * test budget: they would fail on the load, not on a bug (T280). They are left out while the load is that high, and
 * the run says so. `VISUAL_WHEN_BUSY=1` runs them anyway.
 */
const skipVisual = !process.env.VISUAL_WHEN_BUSY && machineBusy(SCENE_BUSY);
if (skipVisual) console.log(`@visual specs skipped: the machine is busy (load ${Math.max(...loadavg().slice(0, 2)).toFixed(0)} on ${cpus().length} cores). Set VISUAL_WHEN_BUSY=1 to run them.`);
const leftOut = skipVisual ? /@perf|@visual/ : /@perf/;

const phone = {
  ...devices["Desktop Chrome"],
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  use: {
    baseURL,
    trace: "retain-on-failure",
    serviceWorkers: "block",
    storageState: consentAnswered,
    extraHTTPHeaders: bypass
      ? {
          "x-vercel-protection-bypass": bypass,
          "x-vercel-set-bypass-cookie": "true",
          "x-vercel-skip-toolbar": "1",
        }
      : undefined,
  },
  projects: [
    { name: "desktop", grepInvert: leftOut, use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", grepInvert: leftOut, use: phone },
    {
      name: "landing-fallback",
      testMatch: /landing-walls\.spec\.ts$/,
      grepInvert: /@perf/,
      use: {
        ...devices["Desktop Firefox"],
        launchOptions: {
          firefoxUserPrefs: {
            "layout.css.scroll-driven-animations.enabled": false,
          },
        },
      },
    },
    {
      name: "iphone",
      testMatch: /(-mobile|smoke)\.spec\.ts$/,
      use: { ...devices["iPhone 15"] },
    },
    {
      name: "tablet",
      testMatch: /-tablet\.spec\.ts$/,
      use: { ...devices["iPad (gen 7)"] },
    },
    {
      name: "mobile-perf",
      grep: /@perf/,
      dependencies: ["desktop", "mobile", "landing-fallback", "iphone"],
      use: phone,
    },
  ],
});
