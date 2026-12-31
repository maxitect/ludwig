import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { regionCentre } from "../src/puzzles/_shared/regions";
import { scenes } from "../src/puzzles/spot-difference/scenes";
import { content as spotContent, meta as spotMeta } from "../content/spot-difference/fixture-clandon";
import { analyticsOn } from "./helpers/analytics";
import { PASSWORD, signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle, crosswordBySlug, firstPublishedSlug, sudokuPuzzle, uncapturePuzzle } from "./helpers/content";
import { clickCheck, hydrated, typeAnagram, pageReady } from "./helpers/solve";

test.use({ serviceWorkers: "allow" });

const OFFLINE_LINE = "Offline. Your answer is checked when you reconnect.";

async function waitForControl(page: Page) {
  await page.goto("/about");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
}

const savedPaths = (page: Page) =>
  page.evaluate(async () => {
    const cache = await caches.open("puzzles");
    return (await cache.keys()).map(({ url }) => new URL(url).pathname);
  });

const savedPages = (page: Page) =>
  page.evaluate(async () => {
    const cache = await caches.open("puzzles");
    return Promise.all(
      (await cache.keys()).map(async (request) => ({
        path: new URL(request.url).pathname,
        body: await (await cache.match(request))!.text(),
      })),
    );
  });

/** Opens a solve page online and waits for the worker to keep it. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect.poll(() => savedPaths(page), { timeout: 15_000 }).toContain(path);
}

/** Loads a solve page and waits for its solver to take input. */
async function load(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByTestId("solver")).toBeAttached();
  await hydrated(page.getByRole("button", { name: "Report a problem" }).first());
  // The solver is a chunk of its own, and hydrates after the chrome.
  await hydrated(page.getByTestId("solver").locator("> *").first());
}

type Move = { path: string; make(page: Page): Promise<void>; find(page: Page): Promise<void> };

async function moves(): Promise<Move[]> {
  const sudoku = await sudokuPuzzle();
  const chess = await uncapturePuzzle();
  const empty = sudoku.solution.find(
    ({ row, col }) => !sudoku.givens.some((g) => g.row === row && g.col === col),
  )!;
  const sudokuCell = (page: Page) =>
    page.locator(`[role="gridcell"][aria-label^="Row ${empty.row + 1}, column ${empty.col + 1},"]`);
  const crossword = await crosswordBySlug(await firstPublishedSlug("crossword"));
  const letter = (page: Page) =>
    page.locator(`[role="gridcell"][aria-label^="Row ${crossword.cells[0].row + 1}, column ${crossword.cells[0].col + 1},"]`);
  const square = (page: Page, name: string) => page.locator(`[role="group"][aria-label^="${name},"]`);
  const { width, height } = scenes[spotContent.sceneKey];
  const spot = regionCentre(spotContent.differences[0]);

  return [
    {
      path: `/puzzles/crossword/${crossword.slug}`,
      async make(page) {
        await expect(async () => {
          await letter(page).click();
          await page.keyboard.type("Q");
          await expect(letter(page)).toHaveAttribute("aria-label", /, Q$/, { timeout: 1000 });
        }).toPass();
      },
      async find(page) {
        await expect(letter(page)).toHaveAttribute("aria-label", /, Q$/);
      },
    },
    {
      path: `/puzzles/sudoku/${sudoku.slug}`,
      async make(page) {
        await expect(async () => {
          await sudokuCell(page).click();
          await page.keyboard.press(String(empty.digit));
          await expect(sudokuCell(page)).toHaveAttribute("aria-label", new RegExp(`, ${empty.digit}\\b`), { timeout: 1000 });
        }).toPass();
      },
      async find(page) {
        await expect(sudokuCell(page)).toHaveAttribute("aria-label", new RegExp(`, ${empty.digit}\\b`));
      },
    },
    {
      path: `/puzzles/reverse-chess/${chess.slug}`,
      async make(page) {
        await page.getByRole("application", { name: "Chess board" }).scrollIntoViewIfNeeded();
        await expect(async () => {
          const from = (await square(page, chess.to).boundingBox())!;
          const to = (await square(page, chess.from).boundingBox())!;
          await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
          await page.mouse.down();
          await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 });
          await page.mouse.up();
          await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled({ timeout: 1000 });
        }).toPass({ timeout: 15_000 });
        const uncaptured = page.getByRole("radio", { name: `${chess.sideToMove} ${chess.uncapture}` });
        await expect(async () => {
          await uncaptured.click();
          await expect(uncaptured).toBeChecked({ timeout: 1000 });
        }).toPass({ timeout: 15_000 });
      },
      async find(page) {
        await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled();
      },
    },
    {
      path: `/puzzles/spot-difference/${spotMeta.slug}`,
      async make(page) {
        const scene = page.getByRole("img", { name: "Scene two" });
        await expect(async () => {
          const box = (await scene.boundingBox())!;
          await scene.click({ position: { x: (spot.x / width) * box.width, y: (spot.y / height) * box.height } });
          await expect(page.getByTestId("pending-mark")).toHaveCount(2, { timeout: 1000 });
        }).toPass();
        // The pictures were kept with the page.
        expect(
          await page.evaluate(async () => (await (await caches.open("puzzle-pictures")).keys()).length),
        ).toBeGreaterThanOrEqual(2);
      },
      async find(page) {
        await expect(page.getByTestId("pending-mark")).toHaveCount(2);
      },
    },
  ];
}

test.describe("a puzzle opened online", () => {
  test.skip(({ isMobile }) => isMobile, "moves by mouse and hardware keys");

  for (const signedIn of [false, true]) {
    test(`opens offline, takes a move and keeps it over a reload, signed ${signedIn ? "in" : "out"}`, async ({
      page,
      context,
    }) => {
      test.slow();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await waitForControl(page);
      if (signedIn) await signUp(page, uniqueEmail("offline-solve"), "Zebediah Quill");
      const all = await moves();
      for (const { path } of all) await open(page, path);

      for (const { path, body } of await savedPages(page)) {
        expect(body, path).toContain('<div data-guest-menu=""');
        expect(body, path).not.toContain("Zebediah");
      }

      await context.setOffline(true);
      for (const move of all) {
        await load(page, move.path);
        await move.make(page);
        await page.reload();
        await load(page, move.path);
        await move.find(page);
      }
      expect(errors).toEqual([]);
    });
  }
});

test("no saved copy holds an attempt, and a locked drawer's copy is the locked page", async ({ page, isMobile }) => {
  test.skip(isMobile, "types by hardware keys");
  test.slow();
  await waitForControl(page);
  await signUp(page, uniqueEmail("offline-clean"), "Zebediah Quill");
  const all = await moves();
  const sudoku = all[1];
  await load(page, sudoku.path);
  const autosave = page.waitForResponse((response) => response.request().method() === "POST" && response.url().includes("/puzzles/sudoku/"));
  await sudoku.make(page);
  await autosave;
  await page.evaluate(() => caches.delete("puzzles"));
  for (const { path } of all) await open(page, path);
  await open(page, "/puzzles/anagram/hindsight");

  const pages = await savedPages(page);
  expect(pages).toHaveLength(all.length + 1);
  for (const { path, body } of pages) {
    expect(body, path).toContain('<div data-guest-menu=""');
    expect(body, path).not.toContain("Zebediah");
    if (path.endsWith("/hindsight")) {
      expect(body).toContain("A locked drawer");
      expect(body).not.toContain("puzzleId");
    } else {
      expect(body, path).toContain('\\"initialState\\":null');
      expect(body, path).toContain('\\"completion\\":null');
      expect(body, path).toContain('\\"signedIn\\":false');
    }
  }
});

test("Check pressed offline says so, and runs once when the connection returns", async ({ page, context, isMobile }) => {
  test.skip(isMobile, "types by hardware keys");
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const anagram = await anagramPuzzle();
  const path = `/puzzles/anagram/${anagram.slug}`;
  await waitForControl(page);
  await open(page, path);
  await load(page, path);
  let checks = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.headers()["next-action"]) checks++;
  });
  await context.setOffline(true);
  await typeAnagram(page, anagram.letters);
  await clickCheck(page);
  await expect(page.getByRole("status").filter({ hasText: OFFLINE_LINE })).toBeVisible();
  expect(checks).toBe(0);

  await context.setOffline(false);
  await expect(page.getByTestId("solved-stamp")).toContainText("Solved.");
  expect(checks).toBe(1);
  expect(errors).toEqual([]);
});

test("a request that never arrives counts as offline, and the next one that does clears it", async ({ page, isMobile }) => {
  test.skip(isMobile, "types by hardware keys");
  const anagram = await anagramPuzzle();
  await load(page, `/puzzles/anagram/${anagram.slug}`);
  await page.route("**/puzzles/anagram/**", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await typeAnagram(page, anagram.letters);
  await clickCheck(page);
  await expect(page.getByRole("status").filter({ hasText: OFFLINE_LINE })).toBeVisible();
  await page.unroute("**/puzzles/anagram/**");
  await clickCheck(page);
  await expect(page.getByTestId("solved-stamp")).toContainText("Solved.");
});

/** A context with an address of its own, so sign-in's rate limit counts each run apart. */
const newDevice = (browser: Browser) =>
  browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 254) + 1}` },
  });

async function signInElsewhere(context: BrowserContext, email: string) {
  const page = await context.newPage();
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-in"));
  return page;
}

test("a signed-in player's offline work reaches their account", async ({ page, context, browser, isMobile }) => {
  test.skip(isMobile, "types by hardware keys");
  test.slow();
  const email = uniqueEmail("offline-merge");
  const sudoku = (await moves())[1];
  await waitForControl(page);
  await signUp(page, email);
  await open(page, sudoku.path);

  await context.setOffline(true);
  await load(page, sudoku.path);
  await sudoku.make(page);
  await context.setOffline(false);
  await page.goto("/puzzles");
  await expect
    .poll(() => page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("ludwig:progress:")).length))
    .toBe(0);

  const other = await newDevice(browser);
  const second = await signInElsewhere(other, email);
  await load(second, sudoku.path);
  await sudoku.find(second);
  await other.close();
});

test("work carried on offline from the account's own state replaces it on reconnecting", async ({ page, context, browser, isMobile }) => {
  test.skip(isMobile, "types by hardware keys");
  test.slow();
  const email = uniqueEmail("offline-continue");
  const sudoku = (await moves())[1];
  await signUp(page, email);
  await load(page, sudoku.path);
  await context.setOffline(true);
  await sudoku.make(page);
  const saved = page.waitForResponse((response) => response.request().method() === "POST" && response.url().includes("/puzzles/sudoku/"));
  await context.setOffline(false);
  await saved;

  const other = await newDevice(browser);
  const second = await signInElsewhere(other, email);
  await load(second, sudoku.path);
  await sudoku.find(second);
  await other.close();
});

test("offline work never replaces what another device saved meanwhile, and the player is told", async ({ page, context, browser, isMobile }) => {
  test.skip(isMobile, "types by hardware keys");
  test.slow();
  const email = uniqueEmail("offline-two");
  const [crossword] = await moves();
  const letters = page.locator('[role="gridcell"][aria-label^="Row "]');
  await signUp(page, email);
  await load(page, crossword.path);
  const first = page.waitForResponse((response) => response.request().method() === "POST" && response.url().includes("/puzzles/crossword/"));
  await crossword.make(page);
  await first;

  const other = await newDevice(browser);
  const second = await signInElsewhere(other, email);
  await load(second, crossword.path);
  await crossword.find(second);

  await context.setOffline(true);
  await letters.nth(3).click();
  await page.keyboard.type("Z");

  const saved = second.waitForResponse((response) => response.request().method() === "POST" && response.url().includes("/puzzles/crossword/"));
  await second.locator('[role="gridcell"][aria-label^="Row "]').nth(5).click();
  await second.keyboard.type("X");
  await saved;

  await context.setOffline(false);
  await expect(page.getByRole("status").filter({ hasText: "You carried on with this puzzle elsewhere." })).toBeVisible();
  await load(page, crossword.path);
  await expect(letters.nth(5)).toHaveAttribute("aria-label", /, X$/);
  await expect(letters.nth(3)).not.toHaveAttribute("aria-label", /, Z$/);
  await other.close();
});

test("a saved copy tells a signed-in player their earlier progress is not in it, and carries on what was done offline", async ({ page, context, isMobile }) => {
  test.skip(isMobile, "types by hardware keys");
  test.slow();
  const note = page.getByRole("status").filter({ hasText: "Offline copy. If you are signed in" });
  const [crossword] = await moves();
  await waitForControl(page);
  await signUp(page, uniqueEmail("offline-copy"));
  await open(page, crossword.path);
  await load(page, crossword.path);
  await expect(note).toHaveCount(0);

  await context.setOffline(true);
  await load(page, crossword.path);
  await expect(note).toBeVisible();
  await crossword.make(page);
  await load(page, crossword.path);
  await crossword.find(page);
  await expect(note).toHaveCount(0);

  await context.setOffline(false);
  await load(page, crossword.path);
  await crossword.find(page);
  await expect(note).toHaveCount(0);
});

test("a deploy has no more than ten copies fetched again, and none twice in a day", async ({ page, isMobile }) => {
  test.skip(isMobile, "one project counts it");
  test.slow();
  await waitForControl(page);
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>[^<]*?(\/puzzles\/[^/<]+\/[^/<]+)<\/loc>/g)].map(([, path]) => path).slice(0, 14);
  const ask = (message: object) =>
    page.evaluate(async (body) => {
      const { active } = await navigator.serviceWorker.ready;
      return new Promise<void>((resolve) => {
        const { port1, port2 } = new MessageChannel();
        port1.onmessage = () => resolve();
        active!.postMessage(body, [port2]);
      });
    }, message);
  /** Every copy as an earlier build left it, `hours` ago. */
  const age = (hours: number) =>
    page.evaluate(async (fetched) => {
      const cache = await caches.open("puzzles");
      for (const request of await cache.keys()) {
        const copy = (await cache.match(request))!;
        const headers = new Headers(copy.headers);
        headers.set("x-saved-build", "earlier");
        headers.set("x-saved-at", String(fetched));
        await cache.put(request, new Response(copy.body, { headers }));
      }
      await caches.open("previous-static");
    }, Date.now() - hours * 3_600_000);
  const stale = () =>
    page.evaluate(async () => {
      const cache = await caches.open("puzzles");
      const builds = await Promise.all((await cache.keys()).map(async (key) => (await cache.match(key))!.headers.get("x-saved-build")));
      return [builds.filter((build) => build === "earlier").length, await caches.has("previous-static")];
    });

  await ask({ type: "save", paths });
  await age(1);
  await ask({ type: "refresh" });
  expect(await stale()).toEqual([14, true]);

  await age(25);
  await ask({ type: "refresh" });
  expect(await stale()).toEqual([4, true]);
  await ask({ type: "refresh" });
  expect(await stale()).toEqual([4, true]);
});

test("the worker's own requests count no launch, and one launched offline is counted at most once", async ({ page, context, isMobile }) => {
  test.skip(isMobile, "one project counts it");
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await context.addInitScript(standalone);
  await context.addInitScript(() => {
    navigator.sendBeacon = () => false;
  });
  const posts = await analyticsOn(page);
  const launches = () => posts.filter((post) => JSON.parse(post).kind === "app_opened").length;
  await waitForControl(page);
  await expect.poll(launches).toBe(1);
  // The app fetches the week's set by itself.
  await expect.poll(() => page.evaluate(() => localStorage.getItem("ludwig:week-kept")), { timeout: 30_000 }).not.toBeNull();
  const [first] = await savedPaths(page);
  expect(launches()).toBe(1);

  await context.setOffline(true);
  await page.goto("/offline");
  await expect.poll(launches).toBe(2);
  await page.locator(`[data-saved-list] a[href="${first}"]`).click();
  await expect(page.getByTestId("solver")).toBeAttached();
  await page.reload();
  await expect(page.getByTestId("solver")).toBeAttached();
  // Time is what is tested: nothing says when the worker has fetched its copies, or that it will fetch none.
  await page.waitForTimeout(1000);
  expect(launches()).toBe(2);
  expect(errors).toEqual([]);
});

test("/offline lists what can be played, and an unsaved puzzle still lands there", async ({ page, context }) => {
  const anagram = await anagramPuzzle();
  const path = `/puzzles/anagram/${anagram.slug}`;
  await waitForControl(page);
  await page.goto("/puzzles/anagram");
  await open(page, path);
  await page.goto("/puzzles/anagram");

  await context.setOffline(true);
  await page.reload();
  await pageReady(page);
  const kept = page.locator(`a[href="${path}"]`).first();
  await expect(kept).toHaveAttribute("data-saved-offline", "");
  await kept.click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(anagram.title);

  await page.goto("/offline");
  await page.getByRole("region", { name: "Saved on this device" }).getByRole("link", { name: new RegExp(anagram.title) }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(anagram.title);

  await page.goto("/puzzles/crossword/never-opened");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Offline");
});

/** The week's set as the server lists it, and how often the worker asked for it. */
function countWeekRequests(context: BrowserContext) {
  const seen: string[] = [];
  context.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/week-set") seen.push(request.url());
  });
  return seen;
}

const weekSet = async (page: Page) =>
  ((await (await page.request.get("/api/week-set")).json()) as { paths: string[] }).paths;

const standalone = () => {
  const media = window.matchMedia.bind(window);
  window.matchMedia = (query) => {
    const result = media(query);
    if (query !== "(display-mode: standalone)") return result;
    return Object.defineProperty(result, "matches", { value: true });
  };
};

const savingData = () =>
  Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true });

test.describe("this week's set", () => {
  test.skip(({ isMobile }) => isMobile, "one project counts it");

  test("is fetched once a day by the installed app without a press", async ({ page, context }) => {
    test.slow();
    const requests = countWeekRequests(context);
    await context.addInitScript(standalone);
    await waitForControl(page);
    const paths = await weekSet(page);
    expect(paths.length).toBeGreaterThan(0);
    await expect.poll(() => savedPaths(page), { timeout: 30_000 }).toEqual(expect.arrayContaining(paths));
    await expect.poll(() => page.evaluate(() => localStorage.getItem("ludwig:week-kept"))).not.toBeNull();
    expect(requests).toHaveLength(1);

    await page.reload();
    // Time is what is tested: nothing says when the worker has fetched its copies, or that it will fetch none.
    await page.waitForTimeout(5000);
    expect(requests).toHaveLength(1);

    // Kept but never opened: its solver still hydrates offline.
    await context.setOffline(true);
    for (const path of paths) await load(page, path);
  });

  test("is not fetched with the data saver on", async ({ page, context }) => {
    const requests = countWeekRequests(context);
    await context.addInitScript(standalone);
    await context.addInitScript(savingData);
    await waitForControl(page);
    // Time is what is tested: nothing says when the worker has fetched its copies, or that it will fetch none.
    await page.waitForTimeout(5000);
    expect(requests).toHaveLength(0);
    expect(await savedPaths(page)).toEqual([]);
  });

  test("is fetched in a tab only after the button", async ({ page, context }) => {
    test.slow();
    const requests = countWeekRequests(context);
    await waitForControl(page);
    await page.goto("/this-week");
    // Time is what is tested: nothing says when the worker has fetched its copies, or that it will fetch none.
    await page.waitForTimeout(3000);
    expect(requests).toHaveLength(0);
    expect(await savedPaths(page)).toEqual([]);

    await page.getByRole("button", { name: "Keep this week's puzzles for offline" }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Kept \d+ for offline/ })).toBeVisible({ timeout: 30_000 });
    expect(requests).toHaveLength(1);
    expect(await savedPaths(page)).toEqual(expect.arrayContaining(await weekSet(page)));
  });

  test("the saved puzzles never exceed their cap, oldest out first", async ({ page }) => {
    test.slow();
    await waitForControl(page);
    const sitemap = await (await page.request.get("/sitemap.xml")).text();
    const paths = [...sitemap.matchAll(/<loc>[^<]*?(\/puzzles\/[^/<]+\/[^/<]+)<\/loc>/g)].map(([, path]) => path).slice(0, 45);
    expect(paths).toHaveLength(45);
    const kept = await page.evaluate(async (all) => {
      const { active } = await navigator.serviceWorker.ready;
      return new Promise<number>((resolve) => {
        const { port1, port2 } = new MessageChannel();
        port1.onmessage = ({ data }) => resolve(data.kept.length);
        active!.postMessage({ type: "save", paths: all }, [port2]);
      });
    }, paths);
    expect(kept).toBe(45);
    expect(await savedPaths(page)).toEqual(paths.slice(5));
    const bytes = await page.evaluate(async () => {
      let total = 0;
      for (const name of ["puzzles", "puzzle-pictures"]) {
        const cache = await caches.open(name);
        for (const request of await cache.keys()) total += (await (await cache.match(request))!.blob()).size;
      }
      return total;
    });
    console.log(`full cache: ${bytes} bytes in ${40} pages`);
  });
});
