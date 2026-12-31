import { expect, type Locator, type Page, test } from "@playwright/test";
import { content as note } from "../content/caesar/the-note-by-the-till";
import { lettersOf } from "../src/puzzles/_shared/cipher-key/cipher-key";
import { deriveCiphertext } from "../src/puzzles/caesar/derive";
import { signUp, uniqueEmail } from "./helpers/auth";
import { hiddenPuzzle } from "./helpers/content";
import { checkSolved, openPuzzle, typeAnagram } from "./helpers/solve";

/** The content this spec walks through: a find under the calendar pad that is the key to the left top drawer. */
const KEY = { typeKey: "anagram", slug: "under-the-pad", letters: "keyhole" };
const LOOSE = { typeKey: "odd-one-out", slug: "odds-and-ends", title: "Odds and Ends" };
const CASE = { slug: "the-pawnbrokers-window", title: "The Pawnbroker's Window" };
const CASE_PUZZLE = { typeKey: "caesar", slug: "the-note-by-the-till", title: "The Note by the Till" };

const hero = (page: Page) => page.locator("[data-desk-scene]");

async function ready(page: Page) {
  await expect(hero(page)).toHaveAttribute("data-desk-scene", "webgl", { timeout: 45_000 });
  await expect(hero(page)).toHaveAttribute("data-anchors", /casebook:/);
}

/** Waits for the scene to come to rest with `key` published, then presses it. */
async function press(scene: Locator, key: string) {
  const pattern = new RegExp(`(?:^| )${key}:([\\d.]+),([\\d.]+)`);
  // The anchors are published by the first frame, which takes tens of seconds on software GL while other jobs hold the CPU (T280).
  await expect(scene).toHaveAttribute("data-anchors", pattern, { timeout: 60_000 });
  const match = pattern.exec((await scene.getAttribute("data-anchors")) ?? "")!;
  const box = (await scene.boundingBox())!;
  await scene.click({ position: { x: Number(match[1]) * box.width, y: Number(match[2]) * box.height } });
}

const drawers = (page: Page) => page.getByRole("navigation", { name: "In the drawers" });
const shelf = (page: Page) => page.getByRole("region", { name: "In the drawers" });
const status = (page: Page) => page.locator("[data-desk-status]");

/** The Desk's document as served, with the RSC payload inlined in it. */
const deskDocument = async (page: Page) => (await page.request.get("/")).text();

test.describe("hidden puzzles", () => {
  test("are listed nowhere", async ({ page, request }) => {
    for (const path of ["/puzzles", `/puzzles/${LOOSE.typeKey}`, `/puzzles/${CASE_PUZZLE.typeKey}`, "/this-week", "/sitemap.xml"]) {
      const body = await (await request.get(path)).text();
      expect(body, path).not.toContain(LOOSE.slug);
      expect(body, path).not.toContain(CASE_PUZZLE.slug);
      expect(body, path).not.toContain(KEY.slug);
    }
    for (let i = 0; i < 6; i++) {
      await page.goto(`/play/${LOOSE.typeKey}`);
      await page.waitForURL(/\/puzzles\/odd-one-out\/[^/]+$/);
      expect(page.url()).not.toContain(LOOSE.slug);
    }
  });

  test("a puzzle in a locked drawer sends nothing of itself until the drawer opens", async ({ page, request }) => {
    const html = await (await request.get(`/puzzles/${CASE_PUZZLE.typeKey}/${CASE_PUZZLE.slug}`)).text();
    expect(html).toContain("A locked drawer");
    expect(html).not.toContain(CASE_PUZZLE.title);
    expect(html).not.toContain("Caesar");
    await page.goto(`/puzzles/${CASE_PUZZLE.typeKey}/${CASE_PUZZLE.slug}`);
    await expect(page.getByRole("heading", { name: "A locked drawer" })).toBeVisible();
    await expect(page.getByText(CASE_PUZZLE.title)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Check", exact: true })).toHaveCount(0);
  });
});

test.describe("the desk's drawers", { tag: "@visual" }, () => {
  /** Waits on a WebGL scene's first frame, which other jobs on the machine can delay past any budget: one retry, local only (@visual never runs in CI, T280). */
  test.describe.configure({ retries: 1 });
  test.skip(({ isMobile }) => isMobile, "phones keep the shelves");
  test.use({ viewport: { width: 1280, height: 800 } });

  test("open by pointer, and a locked one opens once its key is found", async ({ page }) => {
    test.setTimeout(240_000);
    await hiddenPuzzle(KEY.typeKey, KEY.slug);
    await signUp(page, uniqueEmail("drawers-pointer"));
    await page.goto("/");
    await ready(page);
    const scene = hero(page);

    await page.getByRole("button", { name: "Look at the drawers" }).click();
    await expect(scene).toHaveAttribute("data-view", "drawers");
    await press(scene, "drawer-left-top");
    await expect(status(page)).toContainText("Left top drawer is locked. The key is somewhere on this desk");
    await expect(scene).not.toHaveAttribute("data-open", /./);

    await press(scene, "drawer-left-middle");
    await expect(scene).toHaveAttribute("data-open", "left-middle");
    await expect(status(page)).toContainText(LOOSE.title);
    await press(scene, `find:[0-9a-f-]+`);
    await page.waitForURL(`**/puzzles/${LOOSE.typeKey}/${LOOSE.slug}`);
    await expect(page.getByRole("heading", { name: new RegExp(LOOSE.title, "i") })).toBeVisible();

    await page.goto("/");
    await ready(page);
    await press(scene, "pad");
    await expect(scene).toHaveAttribute("data-open", "under-pad");
    await press(scene, "find:[0-9a-f-]+");
    await page.waitForURL(`**/puzzles/${KEY.typeKey}/${KEY.slug}`);
    await typeAnagram(page, KEY.letters);
    await checkSolved(page);

    await page.goto("/");
    await ready(page);
    await page.getByRole("button", { name: "Look at the drawers" }).click();
    await press(scene, "drawer-left-top");
    await expect(scene).toHaveAttribute("data-open", "left-top");
    await press(scene, `case:${CASE.slug}`);
    const report = page.getByRole("dialog", { name: CASE.title });
    await expect(report).toBeVisible();
    await report.getByRole("link", { name: CASE_PUZZLE.title }).click();
    await page.waitForURL(`**/puzzles/${CASE_PUZZLE.typeKey}/${CASE_PUZZLE.slug}`);
    await expect(page.getByRole("heading", { name: "A locked drawer" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Check", exact: true })).toBeVisible();
  });

  test("open by keyboard from the hero's lists", async ({ page }) => {
    test.setTimeout(120_000);
    await signUp(page, uniqueEmail("drawers-keys"));
    await page.goto("/");
    await ready(page);
    const scene = hero(page);
    const middle = drawers(page).getByRole("button", { name: /Left middle drawer/ });
    await middle.focus();
    await expect(scene).toHaveAttribute("data-view", "drawers");
    await page.keyboard.press("Enter");
    await expect(scene).toHaveAttribute("data-open", "left-middle");
    await expect(middle).toHaveAttribute("aria-expanded", "true");
    const find = drawers(page).getByRole("link", { name: new RegExp(LOOSE.title) });
    await expect(find).toBeAttached();
    await page.keyboard.press("Escape");
    await expect(scene).not.toHaveAttribute("data-open", /./);
    await page.keyboard.press("Escape");
    await expect(scene).toHaveAttribute("data-view", "desk");

    const locked = drawers(page).getByRole("button", { name: /Left top drawer, locked/ });
    await locked.focus();
    await page.keyboard.press("Enter");
    await expect(status(page)).toContainText("Left top drawer is locked.");
    await expect(drawers(page)).toContainText("The key is somewhere on this desk");
  });
});

test.describe("the drawers where the scene does not show", () => {
  test.skip(({ isMobile }) => isMobile, "phones keep the shelves; this checks the reduced-motion desk");
  test.use({ reducedMotion: "reduce" });

  test("a locked drawer sends its hint alone, and opens once its key is solved", async ({ page }) => {
    await hiddenPuzzle(KEY.typeKey, KEY.slug);
    await signUp(page, uniqueEmail("drawers-shelf"));
    const before = await deskDocument(page);
    expect(before).toContain("The key is somewhere on this desk");
    expect(before).toContain("Opens with 20 solves (you have 0)");
    for (const secret of [CASE.title, CASE_PUZZLE.slug, "the-pawnbrokers-window", "hindsight", "After the Fact"]) {
      expect(before).not.toContain(secret);
    }

    await page.goto("/");
    const list = shelf(page);
    await expect(list.getByRole("button", { name: /Left top drawer, locked/ })).toBeVisible();
    await expect(list).toContainText("The key is somewhere on this desk");
    await expect(list.getByRole("button", { name: /Right top drawer, locked/ })).toBeVisible();
    await list.getByRole("button", { name: /Left middle drawer/ }).click();
    await expect(list.getByRole("link", { name: new RegExp(LOOSE.title) })).toBeVisible();

    await openPuzzle(page, KEY);
    await typeAnagram(page, KEY.letters);
    await checkSolved(page);

    expect(await deskDocument(page)).toContain(CASE.title);
    await page.goto("/");
    const top = shelf(page).getByRole("button", { name: /Left top drawer/ });
    await expect(top).not.toHaveAccessibleName(/locked/);
    await top.click();
    await shelf(page).getByRole("button", { name: `Case file: ${CASE.title}, open` }).click();
    const report = page.getByRole("dialog", { name: CASE.title });
    await expect(report).toBeVisible();
    await expect(report).toHaveAccessibleDescription(/This case is open/);
    await expect(report).not.toContainText("Case closed.");
    await report.getByRole("link", { name: CASE_PUZZLE.title }).click();
    await page.waitForURL(`**/puzzles/${CASE_PUZZLE.typeKey}/${CASE_PUZZLE.slug}`);
    await expect(page.getByRole("heading", { name: "A locked drawer" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Check", exact: true })).toBeVisible();
  });

  test("a solved case puzzle leads back to its case file, which a shut drawer never gives up", async ({ page }) => {
    const fileLink = "/#case-left-top";
    const report = page.getByRole("dialog", { name: CASE.title });
    await signUp(page, uniqueEmail("drawers-file-link"));
    await page.goto(fileLink);
    await expect(shelf(page)).toBeVisible();
    await expect(report).toHaveCount(0);
    await openPuzzle(page, KEY);
    await typeAnagram(page, KEY.letters);
    await checkSolved(page);
    await expect(page.getByRole("link", { name: "The case file" })).toHaveCount(0);

    await openPuzzle(page, CASE_PUZZLE);
    const plain = lettersOf(note.plaintext);
    const pairs = new Map([...lettersOf(deriveCiphertext(note.plaintext, note.shift))].map((letter, index) => [letter, plain[index]]));
    await page.getByRole("textbox", { name: /^Cipher letter/ }).first().focus();
    await page.keyboard.type([...pairs].sort(([x], [y]) => x.localeCompare(y)).map(([, letter]) => letter).join(""));
    await checkSolved(page);
    const link = page.getByRole("link", { name: "The case file" });
    await expect(link).toHaveAttribute("href", fileLink);
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(report).toContainText("written in a simple shift of the alphabet");

    await page.goBack();
    await page.waitForURL(`**/puzzles/${CASE_PUZZLE.typeKey}/${CASE_PUZZLE.slug}`);
    await expect(report).toHaveCount(0);
    await page.goForward();
    await expect(report).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(report).toHaveCount(0);
    await page.reload();
    await expect(shelf(page)).toBeVisible();
    await expect(report).toHaveCount(0);
    await page.goto(fileLink);
    await expect(report).toBeVisible();
  });

  test("finding the key before signing up opens the drawer on the new desk", async ({ page }) => {
    await openPuzzle(page, KEY);
    await typeAnagram(page, KEY.letters);
    await checkSolved(page);
    await signUp(page, uniqueEmail("drawers-merge"));
    await page.waitForFunction(() => !Object.keys(localStorage).some((key) => key.startsWith("ludwig:progress:")));
    await page.goto("/");
    const top = shelf(page).getByRole("button", { name: /Left top drawer/ });
    await expect(top).not.toHaveAccessibleName(/locked/);
    await top.click();
    await expect(shelf(page).getByRole("button", { name: `Case file: ${CASE.title}` })).toBeVisible();
  });
});

test.describe("the plain Desk's chest", () => {
  test.use({ reducedMotion: "reduce" });

  const chest = (page: Page) => shelf(page).getByRole("group", { name: "Drawers" });

  test("draws every place, opens each by click and by keyboard, and keeps a locked drawer's contents out", async ({ page }) => {
    await signUp(page, uniqueEmail("drawers-chest"));
    const before = await deskDocument(page);
    await page.goto("/");
    const places = chest(page).getByRole("button");
    await expect(places).toHaveCount(7);

    const locked = chest(page).getByRole("button", { name: /Left top drawer, locked/ });
    await expect(locked).not.toHaveAttribute("aria-expanded", /./);
    await locked.click();
    await expect(shelf(page).getByText("The key is somewhere on this desk")).toBeVisible();
    for (const secret of [CASE.title, CASE_PUZZLE.slug]) {
      expect(before).not.toContain(secret);
      await expect(page.getByText(secret)).toHaveCount(0);
    }

    const middle = chest(page).getByRole("button", { name: /Left middle drawer/ });
    await middle.click();
    await expect(middle).toHaveAttribute("aria-expanded", "true");
    await expect(shelf(page).getByRole("link", { name: new RegExp(LOOSE.title) })).toBeVisible();
    await middle.click();
    await expect(middle).toHaveAttribute("aria-expanded", "false");

    const pad = chest(page).getByRole("button", { name: /Under the calendar pad/ });
    await pad.focus();
    await page.keyboard.press("Enter");
    await expect(pad).toHaveAttribute("aria-expanded", "true");
    await expect(shelf(page).getByRole("region", { name: /Under the calendar pad, contents/ })).toBeVisible();
    await middle.focus();
    await page.keyboard.press("Space");
    await expect(middle).toHaveAttribute("aria-expanded", "true");
    await expect(pad).toHaveAttribute("aria-expanded", "false");
  });

  for (const width of [390, 360]) {
    test(`drawer fronts are at least 44 px tall and nothing overflows at ${width}`, async ({ page, isMobile }) => {
      await page.setViewportSize({ width, height: 800 });
      await signUp(page, uniqueEmail("drawers-size"));
      await page.goto("/");
      await chest(page).getByRole("button", { name: /Left middle drawer/ }).click();
      const buttons = chest(page).getByRole("button");
      for (let i = 0; i < (await buttons.count()); i++) {
        const box = (await buttons.nth(i).boundingBox())!;
        expect(box.height, `button ${i}`).toBeGreaterThanOrEqual(44);
      }
      const section = (await shelf(page).boundingBox())!;
      expect(section.x + section.width).toBeLessThanOrEqual(width);
      // The desktop project's 360 px header is wider than the screen on its own; the phone project owns the page-wide check.
      if (!isMobile) return;
      const { scroll, inner } = await page.evaluate(() => ({
        scroll: document.scrollingElement!.scrollWidth,
        inner: window.innerWidth,
      }));
      expect(scroll).toBe(inner);
    });
  }
});
