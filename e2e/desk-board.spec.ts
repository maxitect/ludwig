import { expect, type Locator, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle, sudokuPuzzle } from "./helpers/content";
import { openPuzzle, typeAnagram } from "./helpers/solve";
import { forceContext } from "./helpers/webgl";

/** three.js's log prefix, in every chunk that carries it; the desk's and the board's chunks print their own words. */
const THREE_MARKER = "THREE.";
const DESK_MARKER = '"STREAK"';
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

test("under sm no chunk is in the page's first scripts and the desk's is never requested", async ({ page, request }) => {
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

test("under sm the board's chunk loads after hydration", { tag: "@visual" }, async ({ page }) => {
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
