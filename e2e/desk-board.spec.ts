import { expect, type Locator, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle, sudokuPuzzle } from "./helpers/content";
import { databaseAvailable, saveSudokuAttemptsFor, seedAttemptsFor } from "./helpers/db";
import { openPuzzle, typeAnagram } from "./helpers/solve";
import { forceContext } from "./helpers/webgl";

/** three.js's log prefix, in every chunk that carries it; the desk's and the board's chunks print their own words. */
const THREE_MARKER = "THREE.";
const DESK_MARKER = '"tray"';
const BOARD_MARKER = '"A BLANK SHEET"';

test.skip(({ isMobile }) => !isMobile, "the drawing board is the phone Desk");

const saved = (page: Page) =>
  page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      "next-action" in response.request().headers() &&
      response.status() === 200,
  );

/** Two puzzles in progress: the anagram, then the sudoku, so the sudoku is the first card on the Continue board. */
async function twoInProgress(page: Page) {
  const anagram = await anagramPuzzle();
  await openPuzzle(page, anagram);
  const first = saved(page);
  await typeAnagram(page, anagram.letters.slice(0, 2));
  await first;
  const sudoku = await sudokuPuzzle();
  const empty = sudoku.solution.find(
    ({ row, col }) => !sudoku.givens.some((g) => g.row === row && g.col === col),
  )!;
  await openPuzzle(page, sudoku);
  await page
    .locator(`[role="gridcell"][aria-label^="Row ${empty.row + 1}, column ${empty.col + 1},"]`)
    .click();
  const second = saved(page);
  await page.keyboard.press(String(empty.digit === 1 ? 2 : 1));
  await second;
  return { anagram, sudoku };
}

/** Seven sudokus in progress, so the Continue group runs to a second board and the board count shows. */
async function twoBoards(email: string) {
  await seedAttemptsFor(email, "sudoku", Array.from({ length: 7 }, () => ({ startedDaysAgo: 1 })));
  await saveSudokuAttemptsFor(email);
}

const boardCount = (page: Page) => page.locator("[data-board-count]");

const board = (page: Page) => page.locator("[data-board-scene]");
const status = (page: Page) => page.locator("[data-board-status]");

/** Waits for the board's first frame, then scrolls it to fill the screen under the sticky header. */
async function ready(page: Page) {
  await expect(board(page)).toHaveAttribute("data-board-scene", "webgl", { timeout: 45_000 });
  await expect(board(page)).toHaveAttribute("data-anchors", /card0:/);
  await board(page).evaluate((node) => {
    const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
    window.scrollTo(0, node.getBoundingClientRect().top + window.scrollY - header);
  });
}

/** Where a card (`card<i>`) or the held card (`held`) is on screen, from the scene's published anchors. */
async function anchor(scene: Locator, key: string) {
  await expect(scene).toHaveAttribute("data-anchors", new RegExp(`(^| )${key}:`));
  const anchors = (await scene.getAttribute("data-anchors")) ?? "";
  const match = new RegExp(`(?:^| )${key}:([\\d.]+),([\\d.]+)`).exec(anchors)!;
  const box = (await scene.boundingBox())!;
  return { x: box.x + Number(match[1]) * box.width, y: box.y + Number(match[2]) * box.height };
}

async function tap(page: Page, key: string) {
  const { x, y } = await anchor(board(page), key);
  await page.touchscreen.tap(x, y);
}

/** A sideways swipe across the board with real touch events. */
async function swipe(page: Page, from: number, to: number) {
  const box = (await board(page).boundingBox())!;
  const client = await page.context().newCDPSession(page);
  const y = box.y + box.height * 0.45;
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x: number) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x: box.x + box.width * x, y }],
    });
  await touch("touchStart", from);
  for (const step of [0.25, 0.5, 0.75, 1]) await touch("touchMove", from + (to - from) * step);
  await touch("touchEnd", to);
}

const chunks = (page: Page) => {
  const seen = { three: 0, desk: 0, board: 0 };
  page.on("response", async (response) => {
    if (!response.url().endsWith(".js")) return;
    const body = await response.text().catch(() => "");
    if (body.includes(THREE_MARKER)) seen.three++;
    if (body.includes(DESK_MARKER)) seen.desk++;
    if (body.includes(BOARD_MARKER)) seen.board++;
  });
  return seen;
};

test("a card is taken, browsed, opened and put back by touch, and the back gesture puts it back", { tag: "@visual" }, async ({ page }) => {
  await signUp(page, uniqueEmail("board-touch"));
  const { anagram, sudoku } = await twoInProgress(page);
  await page.goto("/");
  await ready(page);
  const scene = board(page);
  await expect(page.getByRole("navigation", { name: "Continue", exact: true }).getByRole("link")).toHaveText([
    new RegExp(sudoku.title),
    new RegExp(anagram.title),
  ]);
  await expect(page.getByRole("region", { name: "Continue" })).toBeHidden();
  await expect(scene).toHaveAttribute("data-group", "continue");

  await tap(page, "card0");
  await expect(scene).toHaveAttribute("data-held", "0");
  await expect(status(page)).toContainText(`Holding ${sudoku.title}, card 1 of 2 in Continue`);

  await swipe(page, 0.8, 0.2);
  await expect(status(page)).toContainText(`Holding ${anagram.title}, card 2 of 2`);
  await swipe(page, 0.2, 0.8);
  await expect(status(page)).toContainText(`Holding ${sudoku.title}, card 1 of 2`);
  await page.getByRole("button", { name: "Next", exact: true }).tap();
  await expect(status(page)).toContainText(`Holding ${anagram.title}, card 2 of 2`);
  await page.getByRole("button", { name: "Previous", exact: true }).tap();
  await expect(status(page)).toContainText(`Holding ${sudoku.title}, card 1 of 2`);

  await page.getByRole("button", { name: "Put back", exact: true }).tap();
  await expect(scene).not.toHaveAttribute("data-held");
  await expect(page).toHaveURL(/\/$/);

  await tap(page, "card1");
  await expect(scene).toHaveAttribute("data-held", "1");
  await page.goBack();
  await expect(scene).not.toHaveAttribute("data-held");
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole("radio", { name: "This week" }).tap();
  await expect(scene).toHaveAttribute("data-group", "week");
  await expect(status(page)).toContainText("This week on the board");
  await page.getByRole("radio", { name: "Continue" }).tap();

  await tap(page, "card0");
  await expect(scene).toHaveAttribute("data-held", "0");
  await tap(page, "held");
  await page.waitForURL(`**/puzzles/sudoku/${sudoku.slug}`);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(board(page)).toBeVisible();
});

test("the keyboard takes a card by focusing its link, browses with the arrows, puts it back with Escape and opens with Enter", { tag: "@visual" }, async ({ page }) => {
  await signUp(page, uniqueEmail("board-keys"));
  const { anagram, sudoku } = await twoInProgress(page);
  await page.goto("/");
  await ready(page);
  const scene = board(page);
  const [first, second] = await page.getByRole("navigation", { name: "Continue", exact: true }).getByRole("link").all();

  await first.focus();
  await expect(scene).toHaveAttribute("data-held", "0");
  await expect(first).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("ArrowRight");
  await expect(second).toBeFocused();
  await expect(status(page)).toContainText(`Holding ${anagram.title}, card 2 of 2`);
  await page.keyboard.press("ArrowLeft");
  await expect(first).toBeFocused();
  await expect(status(page)).toContainText(`Holding ${sudoku.title}, card 1 of 2`);

  await page.keyboard.press("Escape");
  await expect(scene).not.toHaveAttribute("data-held");

  await page.keyboard.press("Tab");
  await expect(second).toBeFocused();
  await expect(scene).toHaveAttribute("data-held", "1");
  await page.keyboard.press("Enter");
  await page.waitForURL(`**/puzzles/anagram/${anagram.slug}`);
});

test("in portrait no chunk is in the page's first scripts and the desk's is never requested", async ({ page, request }) => {
  await signUp(page, uniqueEmail("board-chunk"));
  const html = await (await page.request.get("/")).text();
  const scripts = [...new Set(html.match(/\/_next\/static\/(?:immutable\/)?chunks\/[\w./-]+\.js/g))];
  expect(scripts.length).toBeGreaterThan(0);
  for (const script of scripts) {
    expect((await (await request.get(script)).text()).includes(THREE_MARKER), script).toBe(false);
  }
  const seen = chunks(page);
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: "Recommended", exact: true }).getByRole("link").first(),
  ).toHaveAttribute("href", /^\/puzzles\//);
  await page.waitForTimeout(2000);
  await expect(page.locator('[data-desk-scene="webgl"]')).toHaveCount(0);
  expect(seen.desk).toBe(0);
});

test("in portrait the board's chunk loads after hydration", { tag: "@visual" }, async ({ page }) => {
  await signUp(page, uniqueEmail("board-chunk"));
  const seen = chunks(page);
  await page.goto("/");
  await expect.poll(() => seen.board, { timeout: 45_000 }).toBeGreaterThan(0);
  expect(seen.desk).toBe(0);
});

test("a lost WebGL context that is restored draws the same board and held card again", { tag: "@visual" }, async ({ page }) => {
  await signUp(page, uniqueEmail("board-restore"));
  await twoInProgress(page);
  await page.goto("/");
  await ready(page);
  const scene = board(page);
  await tap(page, "card0");
  await expect(scene).toHaveAttribute("data-held", "0");
  await page.waitForTimeout(1500);
  const before = await scene.screenshot();

  await forceContext(scene, "lose");
  await page.waitForTimeout(1000);
  await forceContext(scene, "restore");

  await expect.poll(async () => (await scene.screenshot()).equals(before), { timeout: 10_000 }).toBe(true);
  await page.waitForTimeout(4000);
  await expect(scene).toHaveAttribute("data-board-scene", "webgl");
  await expect(page.locator("[data-desk-failed]")).toHaveCount(0);
});

test("a lost WebGL context that is not restored brings the shelves back", { tag: "@visual" }, async ({ page }) => {
  await signUp(page, uniqueEmail("board-lost"));
  await page.goto("/");
  await ready(page);
  await forceContext(board(page), "lose");
  await expect(page.locator("[data-desk-failed]")).toHaveAttribute("data-desk-failed", "context-lost", { timeout: 10_000 });
  await expect(page.getByRole("region", { name: "This week" })).toBeVisible();
});

for (const [name, use] of [
  ["reduced motion", { reducedMotion: "reduce" }],
  ["no WebGL", {}],
] as const) {
  test(`with ${name} the shelves stay and three.js is never fetched`, async ({ page }) => {
    await page.emulateMedia(use);
    if (name === "no WebGL") {
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
          if (type.startsWith("webgl")) return null;
          return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
        } as typeof original;
      });
    }
    const seen = chunks(page);
    await signUp(page, uniqueEmail("board-fallback"));
    await page.goto("/");
    await expect(page.getByRole("region", { name: "This week" })).toBeVisible();
    await page.waitForTimeout(2000);
    await expect(page.locator('[data-board-scene="webgl"]')).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "This week", exact: true })).toBeHidden();
    expect(seen.three).toBe(0);
  });
}

test("a wood texture that fails to load brings the shelves back", async ({ page }) => {
  await page.route("**/textures/wood/**", (route) => route.abort());
  await signUp(page, uniqueEmail("board-wood"));
  await page.goto("/");
  await expect(page.getByRole("region", { name: "This week" })).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('[data-board-scene="webgl"]')).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "This week", exact: true })).toBeHidden();
});

const deskScene = (page: Page) => page.locator("[data-desk-scene]");

/** Console errors and uncaught exceptions from here on. */
const errors = (page: Page) => {
  const seen: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") seen.push(message.text());
  });
  page.on("pageerror", (error) => seen.push(String(error)));
  return seen;
};

type Box = { x: number; y: number; width: number; height: number };
const inside = (box: Box, outer: Box) =>
  box.x >= outer.x - 0.5 &&
  box.y >= outer.y - 0.5 &&
  box.x + box.width <= outer.x + outer.width + 0.5 &&
  box.y + box.height <= outer.y + outer.height + 0.5;

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width - 0.5 && a.x + a.width > b.x + 0.5 && a.y < b.y + b.height - 0.5 && a.y + a.height > b.y + 0.5;

/**
 * The board count's box is clear of the drawn board (from its published top and side edges down), every control and
 * caption, the page title, the view switch and every place the scene publishes (the cards, the file, the chest's finds).
 */
async function expectCountClear(page: Page, hero: Locator, size: string) {
  await expect(boardCount(page), size).toHaveText("Board 1 of 2");
  await expect(hero).toHaveAttribute("data-anchors", /board-top:/);
  const count = (await boardCount(page).boundingBox())!;
  const scene = (await hero.boundingBox())!;
  const anchors = (await hero.getAttribute("data-anchors")) ?? "";
  const places = new Map(
    [...anchors.matchAll(/(\S+):([\d.-]+),([\d.-]+)(?= |$)/g)].map(([, key, x, y]) => [
      key,
      { x: scene.x + Number(x) * scene.width, y: scene.y + Number(y) * scene.height },
    ]),
  );
  const [top, left, right] = ["board-top", "board-left", "board-right"].map((key) => places.get(key)!);
  const drawn = { x: left.x, y: top.y, width: right.x - left.x, height: scene.y + scene.height - top.y };
  expect(overlaps(count, drawn), `${size}: the count covers the board`).toBe(false);
  const others = [
    ...(await heroControls(hero)),
    { name: "the title", box: (await page.getByRole("heading", { level: 1, name: "Your Desk" }).boundingBox())! },
    { name: "the view switch", box: (await page.locator("[data-view-switch]:visible").boundingBox())! },
  ];
  for (const { name, box } of others) expect(overlaps(count, box), `${size}: the count covers ${name}`).toBe(false);
  await expect(hero.locator("[data-easel-caption]"), size).toHaveCount(0);
  for (const [key, at] of places) {
    expect(overlaps(count, { ...at, width: 1, height: 1 }), `${size}: the count covers ${key}`).toBe(false);
  }
}

/** Every button and group toggle shown in the hero, with its box; the link lists' buttons (the drawer list) sit unseen under the scene. */
async function heroControls(hero: Locator) {
  const boxes: { name: string; box: Box }[] = [];
  for (const control of [...(await hero.getByRole("button").all()), ...(await hero.getByRole("radio").all())]) {
    if (!(await control.isVisible())) continue;
    if (await control.evaluate((node) => node.closest("nav") !== null)) continue;
    const name = (await control.textContent()) || ((await control.getAttribute("aria-label")) ?? "");
    boxes.push({ name, box: (await control.boundingBox())! });
  }
  return boxes;
}

test("turning the screen swaps the easel and the desk in place, puts the held card back, and logs no error", { tag: "@visual" }, async ({ page }) => {
  test.slow();
  const seen = chunks(page);
  const logged = errors(page);
  await signUp(page, uniqueEmail("board-turn"));
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/");
  await expect(board(page)).toHaveAttribute("data-board-scene", "webgl", { timeout: 45_000 });
  await expect(board(page)).toHaveAttribute("data-anchors", /card0:/);
  await tap(page, "card0");
  await expect(board(page)).toHaveAttribute("data-held", "0");
  expect(seen.desk).toBe(0);

  await page.setViewportSize({ width: 1180, height: 820 });
  await expect(deskScene(page)).toHaveAttribute("data-desk-scene", "webgl", { timeout: 45_000 });
  await expect(board(page)).toBeHidden();
  await expect(board(page)).not.toHaveAttribute("data-held");
  expect(seen.desk).toBeGreaterThan(0);
  await expect(page).toHaveURL(/\/$/);

  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(board(page)).toBeVisible();
  await expect(deskScene(page)).toBeHidden();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(deskScene(page)).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(board(page)).toHaveAttribute("data-board-scene", "webgl");
  await expect(page.locator("[data-desk-failed]")).toHaveCount(0);
  expect(await page.evaluate(() => performance.getEntriesByType("navigation").length)).toBe(1);
  expect(logged).toEqual([]);
});

test("at every portrait size the easel and its buttons are on one screen, clear of the file at its foot", { tag: "@visual" }, async ({ page }) => {
  test.skip(!databaseAvailable, "seeds seven puzzles in progress into the local database");
  test.setTimeout(240_000);
  const email = uniqueEmail("board-fit");
  await signUp(page, email);
  await twoBoards(email);
  for (const [width, height] of [[360, 780], [375, 667], [390, 844], [412, 915], [430, 932], [768, 1024], [820, 1180], [1024, 1366]]) {
    const size = `${width}x${height}`;
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const hero = board(page);
    await expect(hero).toHaveAttribute("data-board-scene", "webgl", { timeout: 45_000 });
    await expect(hero).toHaveAttribute("data-anchors", /card0:/, { timeout: 30_000 });
    expect(await page.evaluate(() => window.scrollY), size).toBe(0);
    const header = (await page.locator("[data-site-header]").boundingBox())!;
    const box = (await hero.boundingBox())!;
    expect(Math.abs(box.y - (header.y + header.height)), size).toBeLessThanOrEqual(1);
    expect(box.y + box.height, size).toBeLessThanOrEqual(height);
    const trail = /(?:^| )trail:/.test((await hero.getAttribute("data-anchors")) ?? "") ? await anchor(hero, "trail") : null;
    const check = async (state: string) => {
      const controls = await heroControls(hero);
      expect(controls.length, `${size} ${state}`).toBeGreaterThan(0);
      for (const { name, box: control } of controls) {
        expect(inside(control, box), `${size} ${state}: ${name} inside the hero`).toBe(true);
        if (!trail) continue;
        const covers = trail.x >= control.x && trail.x <= control.x + control.width && trail.y >= control.y && trail.y <= control.y + control.height;
        expect(covers, `${size} ${state}: ${name} covers the file`).toBe(false);
      }
    };
    await check("groups");
    await expectCountClear(page, hero, size);
    await tap(page, "card0");
    await expect(hero).toHaveAttribute("data-held", "0");
    await expect(page.getByRole("button", { name: "Put back", exact: true })).toBeVisible();
    await check("held");
  }
});

test("the board count is announced once, and is gone with one board, a sheet held and at the chest", { tag: "@visual" }, async ({ page }) => {
  test.skip(!databaseAvailable, "seeds seven puzzles in progress into the local database");
  test.slow();
  const email = uniqueEmail("board-count");
  await signUp(page, email);
  await page.goto("/");
  await ready(page);
  await expect(boardCount(page)).toHaveCount(0);
  await expect(status(page)).not.toContainText(/board \d of/);

  await twoBoards(email);
  await page.goto("/");
  await ready(page);
  const scene = board(page);
  await expect(boardCount(page)).toHaveText("Board 1 of 2");
  await expect(status(page)).toContainText("board 1 of 2");
  expect((await page.locator("body").ariaSnapshot()).match(/board 1 of 2/gi)).toHaveLength(1);

  await tap(page, "card0");
  await expect(scene).toHaveAttribute("data-held", "0");
  await expect(boardCount(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Put back", exact: true }).tap();
  await expect(boardCount(page)).toHaveText("Board 1 of 2");

  await tap(page, "chest");
  await expect(page.getByRole("button", { name: "Back to the board", exact: true })).toBeVisible();
  await expect(boardCount(page)).toHaveCount(0);
});

test("on a landscape phone the desk shows whole, and a pile and a drawer open by touch", { tag: "@visual" }, async ({ page }) => {
  test.slow();
  const logged = errors(page);
  await signUp(page, uniqueEmail("desk-landscape"));
  for (const [width, height] of [[844, 390], [667, 375], [932, 430]]) {
    const size = `${width}x${height}`;
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const hero = deskScene(page);
    await expect(hero).toHaveAttribute("data-desk-scene", "webgl", { timeout: 45_000 });
    const box = (await hero.boundingBox())!;
    expect(box.y + box.height, size).toBeLessThanOrEqual(height);
    expect(await page.evaluate(() => window.scrollY), size).toBe(0);
    for (const key of ["today", "nameplate", "drawer-left-middle", "drawer-right-bottom"]) {
      const at = await anchor(hero, key);
      expect(inside({ ...at, width: 0, height: 0 }, box), `${size}: ${key} in the hero`).toBe(true);
    }
    const look = page.getByRole("button", { name: "Look at the drawers" });
    const lookBox = (await look.boundingBox())!;
    expect(lookBox.height, size).toBeGreaterThanOrEqual(44);
    expect(inside(lookBox, box), size).toBe(true);

    const today = await anchor(hero, "today");
    await page.touchscreen.tap(today.x, today.y);
    await expect(hero).toHaveAttribute("data-held", "today");
    for (const name of ["Previous", "Next", "Put down"]) {
      const button = (await page.getByRole("button", { name, exact: true }).boundingBox())!;
      expect(button.height, `${size}: ${name}`).toBeGreaterThanOrEqual(44);
      expect(inside(button, box), `${size}: ${name}`).toBe(true);
    }
    await page.getByRole("button", { name: "Put down", exact: true }).tap();
    await expect(hero).not.toHaveAttribute("data-held");

    await look.tap();
    await expect(hero).toHaveAttribute("data-view", "drawers");
    await page.waitForTimeout(900);
    const drawer = await anchor(hero, "drawer-left-middle");
    await page.touchscreen.tap(drawer.x, drawer.y);
    await expect(hero).toHaveAttribute("data-open", "left-middle");
  }
  expect(logged).toEqual([]);
});
