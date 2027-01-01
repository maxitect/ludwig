import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";
import { NOTICE_VERSION } from "./src/config/analytics";
import { samplePayloads } from "./src/puzzles/sample-payloads";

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
      value: `rejected.${NOTICE_VERSION}`,
      domain: new URL(baseURL).hostname,
      path: "/",
      expires: Math.floor(Date.now() / 1000) + 365 * 86_400,
      httpOnly: false,
      secure: false,
      sameSite: "Lax" as const,
    },
  ],
  // Likewise every type's rules start folded, as for a returning player; `how-to-play.spec.ts` starts without this.
  origins: [
    {
      origin: new URL(baseURL).origin,
      localStorage: [{ name: "ludwig:rules-seen", value: Object.keys(samplePayloads).join(" ") }],
    },
  ],
};

/** Headless Chromium draws WebGL on the CPU unless asked: on a Mac the 3D scenes then take tens of seconds a frame. */
const gpu = process.platform === "darwin" ? { launchOptions: { args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } } : {};

const desktop = { ...devices["Desktop Chrome"], ...gpu };

const phone = {
  ...desktop,
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};

/**
 * The specs whose pages differ on a phone. The rest run once, on the desktop: a phone would only repeat them. A new spec
 * of phone behaviour is named `*-mobile.spec.ts`.
 */
const phoneSpecs = [
  /-mobile\.spec\.ts$/,
  /\/(a11y|smoke|consent-again|consent-banner|how-to-play|share-result|feedback|detective-scene|device-copy|puzzle-keyboard)\.spec\.ts$/,
  /\/(acrostic|word-wheel|word-search|sightlines-brief|gears-layout|trail-landing|scene-difference-live|desk-board|desk-board-chest|desk-holding|desk-layout|desk-trail|desk-view-switch)\.spec\.ts$/,
  /\/(desk-jam|desk-jam-scene|casebook|casebook-book|casebook-flat|casebook-pick-up|landing-walls)\.spec\.ts$/,
];

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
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
    { name: "desktop", grepInvert: /@perf/, use: desktop },
    { name: "mobile", testMatch: phoneSpecs, grepInvert: /@perf/, use: phone },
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
      dependencies: ["desktop", "mobile", "iphone"],
      use: phone,
    },
  ],
});
