import { expect, type BrowserContext, type Page, test } from "@playwright/test";
import { CONSENT_COOKIE, NOTICE_VERSION, VISITOR_COOKIE } from "../src/config/analytics";
import { analyticsOn } from "./helpers/analytics";
import { sudokuPuzzle } from "./helpers/content";
import { databaseAvailable, eventRowsFor } from "./helpers/db";
import { appInstalled, offerPrompt, standalone, typeAnagramAnswer } from "./helpers/install";
import { checkSolved, hydrated } from "./helpers/solve";

test.use({ storageState: { cookies: [], origins: [] } });

const CHROME = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const OLD_ID = "0b0f1f4e-9d0f-4c52-8a6f-6c2f1e0b7a11";
const QUESTION = "whether you install and open the app";

const banner = (page: Page) => page.getByTestId("consent-banner");

/** The cookies a visitor who answered the previous notice still holds. */
const answeredBefore = (context: BrowserContext, baseURL: string, decision: "granted" | "rejected") =>
  context.addCookies([
    { name: CONSENT_COOKIE, value: `${decision}.${NOTICE_VERSION - 1}`, url: baseURL },
    ...(decision === "granted" ? [{ name: VISITOR_COOKIE, value: OLD_ID, url: baseURL }] : []),
  ]);

const visitorCookie = async (context: BrowserContext) =>
  (await context.cookies()).find(({ name }) => name === VISITOR_COOKIE)?.value;

/** The bodies of the events sent, with beacons turned into fetches so that their bodies can be read. */
async function events(page: Page) {
  await page.addInitScript(() => {
    navigator.sendBeacon = () => false;
  });
  const posts = await analyticsOn(page);
  return () => posts.map((post) => JSON.parse(post) as { kind: string; visitorId?: string });
}

const kinds = (sent: Awaited<ReturnType<typeof events>>) => sent().map(({ kind }) => kind);

for (const [decision, answer] of [
  ["granted", "Reject"],
  ["rejected", "Accept"],
] as const) {
  test(`a visitor who ${decision} the old notice is asked once more, and not again`, async ({ page, context, baseURL }) => {
    await answeredBefore(context, baseURL!, decision);
    await page.goto("/about");
    await expect(banner(page)).toContainText(QUESTION);
    await banner(page).getByRole("button", { name: answer }).click();
    await expect(banner(page)).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("button", { name: "Cookie settings" })).toBeVisible();
    await expect(banner(page)).toHaveCount(0);
    await page.goto("/puzzles");
    await expect(banner(page)).toHaveCount(0);
  });
}

test("a new visitor is asked, with nothing kept until they answer", async ({ page, context }) => {
  await page.goto("/about");
  await expect(banner(page)).toContainText(QUESTION);
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => Object.keys(sessionStorage))).toEqual([]);
});

test.describe("with the old notice's cookies left in place", () => {
  test.use({ userAgent: CHROME });

  test("no event carries an ID until the new notice is accepted, and Accept keeps the old ID", async ({ page, context, baseURL }) => {
    await answeredBefore(context, baseURL!, "granted");
    const sent = await events(page);
    await typeAnagramAnswer(page);
    await offerPrompt(page, "pending");
    await checkSolved(page);
    // Left unanswered, the notice can lie over the line on a phone: the keyboard reaches it.
    await page.getByTestId("install-line").getByRole("button", { name: /Install$/ }).press("Enter");
    await appInstalled(page);
    await expect
      .poll(() => kinds(sent))
      .toEqual(expect.arrayContaining(["puzzle_started", "puzzle_solved", "install_offered", "install_prompted", "installed"]));
    expect(sent().filter(({ visitorId }) => visitorId)).toEqual([]);
    expect(await visitorCookie(context)).toBe(OLD_ID);

    await banner(page).getByRole("button", { name: "Accept" }).click();
    expect(await visitorCookie(context)).toBe(OLD_ID);
  });

  test("a launch of the installed app carries no ID", async ({ page, context, baseURL }) => {
    await answeredBefore(context, baseURL!, "granted");
    await standalone(page);
    const sent = await events(page);
    await page.goto("/about");
    await expect.poll(() => kinds(sent)).toContain("app_opened");
    expect(sent().filter(({ visitorId }) => visitorId)).toEqual([]);
  });
});

test.describe("once the new notice is accepted", () => {
  test.use({ userAgent: CHROME });

  test("the offer, the prompt and the install carry the ID", async ({ page, context }) => {
    const sent = await events(page);
    await page.goto("/about");
    await banner(page).getByRole("button", { name: "Accept" }).click();
    const id = await visitorCookie(context);
    await typeAnagramAnswer(page);
    await offerPrompt(page, "pending");
    await checkSolved(page);
    await page.getByTestId("install-line").getByRole("button", { name: /Install$/ }).click();
    await appInstalled(page);
    for (const kind of ["install_offered", "install_prompted", "installed"]) {
      await expect.poll(() => sent().find((event) => event.kind === kind)?.visitorId, kind).toBe(id);
    }
  });

  test("an old ID accepted again is stored with its events", async ({ page, context, baseURL }) => {
    test.skip(!databaseAvailable, "reads the rows from the local database");
    const id = crypto.randomUUID();
    await context.addCookies([
      { name: CONSENT_COOKIE, value: `granted.${NOTICE_VERSION - 1}`, url: baseURL! },
      { name: VISITOR_COOKIE, value: id, url: baseURL! },
    ]);
    await analyticsOn(page);
    await page.goto("/about");
    await banner(page).getByRole("button", { name: "Accept" }).click();
    await typeAnagramAnswer(page);
    await checkSolved(page);
    await expect.poll(async () => (await eventRowsFor(id)).map(({ kind }) => kind)).toEqual(["puzzle_solved", "puzzle_started"]);
  });
});

test.describe("on a small phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 640 } });

  const answers = async (page: Page) => {
    const [accept, reject] = await Promise.all(
      ["Accept", "Reject"].map((name) => banner(page).getByRole("button", { name }).boundingBox()),
    );
    expect(accept!.width).toBeCloseTo(reject!.width, 0);
    expect(accept!.height).toBeCloseTo(reject!.height, 0);
    expect(accept!.y).toBeCloseTo(reject!.y, 0);
    expect(accept!.x + accept!.width).toBeLessThanOrEqual(360);
    expect(reject!.x + reject!.width).toBeLessThanOrEqual(360);
    expect(accept!.y + accept!.height).toBeLessThanOrEqual(640);
  };

  /** The trail's way in, whose words change with the date, can be seen whole above the notice. */
  const clearsNotice = async (page: Page, name: RegExp) => {
    const link = page.getByRole("link", { name }).filter({ visible: true }).first();
    await expect
      .poll(async () => {
        const [box, notice] = [await link.boundingBox(), await banner(page).boundingBox()];
        return box && notice ? box.y + box.height <= notice.y : false;
      })
      .toBe(true);
  };

  test("the notice leaves the home page's way into the trail clear at the foot of the page", async ({ page }) => {
    await page.goto("/");
    await expect(banner(page)).toBeVisible();
    await answers(page);
    await expect
      .poll(() =>
        page.evaluate(() => {
          window.scrollTo(0, document.documentElement.scrollHeight);
          return Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight;
        }),
      )
      .toBe(true);
    await clearsNotice(page, /^(Open the case|Meet the suspects)$/);
  });

  test("the notice leaves the trail's button clear on the first screen of /snowed-in", async ({ page }) => {
    await page.goto("/snowed-in");
    await expect(banner(page)).toBeVisible();
    await answers(page);
    const released = (await page.request.get("/puzzles/acrostic/the-guest-register")).status() !== 404;
    if (released) await clearsNotice(page, /^Play the first clue$/);
  });

  test("on a solve page the notice can be answered, and then leaves Check uncovered", async ({ page }) => {
    const sudoku = await sudokuPuzzle();
    await page.goto(`/puzzles/sudoku/${sudoku.slug}`);
    await expect(banner(page)).toBeVisible();
    await answers(page);
    await banner(page).getByRole("button", { name: "Reject" }).tap();
    await expect(banner(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Check", exact: true }).filter({ visible: true }).click({ trial: true });
  });
});

test.describe("a saved page opened offline", () => {
  test.use({ serviceWorkers: "allow" });

  async function savedSudoku(page: Page) {
    const sudoku = await sudokuPuzzle();
    const path = `/puzzles/sudoku/${sudoku.slug}`;
    await page.goto("/about");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
    await page.goto(path);
    await expect
      .poll(() => page.evaluate(async (url) => Boolean(await (await caches.open("puzzles")).match(url)), path), { timeout: 15_000 })
      .toBe(true);
    return path;
  }

  async function openedOffline(page: Page, path: string) {
    await page.goto(path);
    await expect(page.getByTestId("solver")).toBeAttached();
    await hydrated(page.getByTestId("solver").locator("> *").first());
  }

  test("does not ask again once the new notice is answered", async ({ page, context }) => {
    const path = await savedSudoku(page);
    await banner(page).getByRole("button", { name: "Reject" }).click();
    await context.setOffline(true);
    await openedOffline(page, path);
    await expect(banner(page)).toHaveCount(0);
  });

  test("that an earlier build made shows no notice, whose question would be the old one", async ({ page, context }) => {
    const path = await savedSudoku(page);
    await page.evaluate(async (url) => {
      const cache = await caches.open("puzzles");
      const held = (await cache.match(url))!;
      const headers = new Headers(held.headers);
      headers.set("x-saved-build", "an-earlier-build");
      await cache.put(url, new Response(await held.text(), { headers }));
    }, path);
    await context.setOffline(true);
    await openedOffline(page, path);
    // Drawn, since this visitor never answered, and hidden.
    await expect(banner(page)).toBeAttached();
    await expect(banner(page)).toBeHidden();
  });
});
