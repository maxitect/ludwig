import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { seedCasebook } from "./helpers/casebook";
import { databaseAvailable } from "./helpers/db";
import { hydrated } from "./helpers/solve";
import { withoutWebGL } from "./helpers/webgl";

/**
 * While the Desk's or the Casebook's scene loads, the hero holds a still of the empty scene, never the shelves, the
 * hero's link lists or the plain Casebook (T284). No WebGL is needed: the WebGL 2 probe is answered, and the scene's
 * chunk (the scripts carrying three.js) is held, so the hero stays in its holding state. The fallback shows where no
 * scene will: no WebGL 2, reduced motion, the plain view, a failed chunk, and the time limit.
 */
const THREE_MARKER = "THREE.";
/** `SCENE_LIMIT_MS` in `lazy-scene.tsx`. */
const LIMIT_MS = 8_000;

/** Answers the WebGL 2 probe, so the hero expects its scene on any GL. */
function answerWebGL(page: Page) {
  return page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type === "webgl2") return { getExtension: () => null } as unknown as WebGL2RenderingContext;
      return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
    } as typeof original;
  });
}

/** What happens to the scene's chunk: held unanswered, or failed. */
async function sceneChunk(page: Page, answer: "hold" | "fail") {
  await page.route(/\/_next\/static\/.*\.js(\?|$)/, async (route) => {
    const response = await route.fetch().catch(() => null);
    if (!response) return;
    const body = await response.text();
    if (!body.includes(THREE_MARKER)) return route.fulfill({ response, body });
    if (answer === "fail") return route.abort();
  });
}

const poster = (page: Page) => page.locator("[data-scene-poster]:visible");
const failed = (page: Page) => page.locator("[data-desk-failed]");

/** Whether any of `selector` is on screen: displayed, not transparent and not hidden, at any ancestor. */
const anyShown = (page: Page, selector: string) =>
  page.evaluate(
    (css) => [...document.querySelectorAll(css)].some((node) => node.checkVisibility({ opacityProperty: true, visibilityProperty: true })),
    selector,
  );

/** The 2D fallback: the hero's link lists, the Desk's shelves and the plain Casebook's sections. */
const FALLBACK = [
  "section[aria-labelledby$=hero-title] nav",
  "section[aria-labelledby=continue]",
  "section[aria-labelledby=today]",
  "section[aria-labelledby=this-week]",
  "section[aria-labelledby=recommended]",
  "section[aria-labelledby=drawers]",
  "[data-section]",
].join(", ");

/** A player with solves, so the plain Casebook has its sections to keep out of sight. */
async function signedIn(page: Page, flow: string) {
  const email = uniqueEmail(flow);
  await signUp(page, email);
  await seedCasebook(email);
}

async function expectHolding(page: Page, what: string) {
  await expect(poster(page), what).toHaveCount(1);
  await expect(failed(page), what).toHaveCount(0);
  expect(await anyShown(page, FALLBACK), `${what}: no 2D fallback on screen`).toBe(false);
  const still = (await poster(page).boundingBox())!;
  const frame = (await page.locator("[data-desk-scene], [data-board-scene]").locator("visible=true").boundingBox())!;
  /** The still fills the hero's box inside its 2 px foot border. */
  for (const [side, by] of [["x", 0], ["y", 0], ["width", 0], ["height", 2]] as const) {
    expect(Math.abs(frame[side] - still[side] - by), `${what}: the still's ${side}`).toBeLessThanOrEqual(0.5);
  }
}

/** Holds for three seconds, checking all the while that the still holds and no fallback shows. */
async function holdsFor(page: Page, what: string, ms = 3_000) {
  /** A navigation's stage streams in after its URL commits, later under load. */
  await expect(poster(page), what).toHaveCount(1, { timeout: 15_000 });
  const until = Date.now() + ms;
  while (Date.now() < until) {
    await expectHolding(page, what);
    await page.waitForTimeout(250);
  }
}

async function expectFallback(page: Page, reason: string | null, path: "/" | "/casebook") {
  if (reason) await expect(failed(page).first()).toHaveAttribute("data-desk-failed", reason, { timeout: 15_000 });
  await expect(poster(page)).toHaveCount(0);
  if (path === "/") await expect(page.getByRole("heading", { level: 2, name: "Today", exact: true })).toBeVisible();
  else await expect(page.getByRole("heading", { level: 2, name: "Streaks and totals" })).toBeVisible();
}

test.describe("the holding state", () => {
  test.skip(!databaseAvailable, "seeds solves");
  test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

  test("holds a still, never the lists or the plain Casebook, on a full load and on client navigation", async ({ page }) => {
    await answerWebGL(page);
    await sceneChunk(page, "hold");
    await signedIn(page, "holding");
    for (const path of ["/", "/casebook"] as const) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await holdsFor(page, `full load of ${path}`);
    }
    for (const path of ["/", "/casebook"] as const) {
      await page.goto("/puzzles", { waitUntil: "domcontentloaded" });
      // A click before the router has hydrated is a full load, whose `load` event waits on the held chunk until the
      // hero's time limit has passed.
      await hydrated(page.locator(`header a[href="${path}"]`).first());
      await page.evaluate((href) => {
        document.documentElement.dataset.sameDocument = "";
        document.querySelector<HTMLAnchorElement>(`header a[href="${href}"]`)!.click();
      }, path);
      await page.waitForURL((url) => url.pathname === path);
      await holdsFor(page, `client navigation to ${path}`);
      await expect(page.locator("html"), `${path} was reached without a full load`).toHaveAttribute("data-same-document");
    }
  });

  test("shows the lists to a keyboard while it holds, and the still under them", async ({ page, isMobile }) => {
    test.skip(isMobile, "a keyboard on the desktop");
    await answerWebGL(page);
    await sceneChunk(page, "hold");
    await signedIn(page, "holding-keys");
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expectHolding(page, "before focus");
    const first = page.locator("section[aria-labelledby=desk-hero-title] nav a").first();
    await first.focus();
    expect(await anyShown(page, "section[aria-labelledby=desk-hero-title] nav")).toBe(true);
    await page.keyboard.press("Shift+Tab");
    await expect.poll(() => anyShown(page, "section[aria-labelledby=desk-hero-title] nav")).toBe(false);
  });

  test("gives way to the shelves when the scene has not drawn within the time limit", async ({ page }) => {
    test.slow();
    await answerWebGL(page);
    await sceneChunk(page, "hold");
    await signedIn(page, "holding-limit");
    for (const path of ["/", "/casebook"] as const) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expectHolding(page, `${path} before the limit`);
      await page.waitForTimeout(LIMIT_MS - 2_000);
      await expectHolding(page, `${path} just before the limit`);
      await expectFallback(page, "timeout", path);
    }
  });

  test("gives way to the shelves when the chunk fails", async ({ page }) => {
    await answerWebGL(page);
    await sceneChunk(page, "fail");
    await signedIn(page, "holding-chunk");
    for (const path of ["/", "/casebook"] as const) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expectFallback(page, "chunk", path);
    }
  });

  test("is never shown without WebGL 2", async ({ page }) => {
    await withoutWebGL(page);
    await signedIn(page, "holding-webgl");
    for (const path of ["/", "/casebook"] as const) {
      await page.goto(path);
      await expectFallback(page, "webgl2", path);
    }
  });

  test("is never shown with reduced motion", async ({ page, browser }) => {
    await signedIn(page, "holding-motion");
    const context: BrowserContext = await browser.newContext({
      storageState: await page.context().storageState(),
      reducedMotion: "reduce",
      viewport: page.viewportSize(),
      isMobile: test.info().project.use.isMobile,
      hasTouch: test.info().project.use.hasTouch,
    });
    const other = await context.newPage();
    for (const path of ["/", "/casebook"] as const) {
      await other.goto(path);
      await expectFallback(other, null, path);
    }
    await context.close();
  });

  test("is never shown in the plain view", async ({ page }) => {
    await signedIn(page, "holding-plain");
    await page.goto("/settings");
    const on = page.getByRole("radiogroup", { name: "Plain pages instead of the 3D Desk and Casebook" }).getByRole("radio", { name: "On" });
    await on.click();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-flat-desk", "");
    for (const path of ["/", "/casebook"] as const) {
      await page.goto(path);
      await expectFallback(page, null, path);
    }
  });

  test("is never shown without JavaScript", async ({ browser, page }) => {
    await signedIn(page, "holding-nojs");
    const context = await browser.newContext({ storageState: await page.context().storageState(), javaScriptEnabled: false });
    const other = await context.newPage();
    await other.goto("/");
    await expect(other.locator("main")).toBeVisible();
    for (const still of await other.locator("[data-scene-poster]").all()) await expect(still).toBeHidden();
    await context.close();
  });
});
