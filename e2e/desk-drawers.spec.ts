import { expect, type Locator, type Page, test } from "@playwright/test";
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
  await expect(scene).toHaveAttribute("data-anchors", pattern);
  const match = pattern.exec((await scene.getAttribute("data-anchors")) ?? "")!;
  const box = (await scene.boundingBox())!;
  await scene.click({ position: { x: Number(match[1]) * box.width, y: Number(match[2]) * box.height } });
}

const drawers = (page: Page) => page.getByRole("navigation", { name: "In the drawers" });
const status = (page: Page) => page.locator("[data-desk-status]");

/** The Desk's document and every RSC payload fetched while it loads, as text. */
function payloads(page: Page) {
  const bodies: string[] = [];
  page.on("response", async (response) => {
    const type = response.headers()["content-type"] ?? "";
    if (!/text\/(html|x-component)/.test(type)) return;
    bodies.push(await response.text().catch(() => ""));
  });
  return bodies;
}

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

  test("a puzzle in a locked drawer sends nothing of itself until the drawer opens", async ({ page }) => {
    await page.goto(`/puzzles/${CASE_PUZZLE.typeKey}/${CASE_PUZZLE.slug}`);
    await expect(page.getByRole("heading", { name: "A locked drawer" })).toBeVisible();
    await expect(page.getByText(CASE_PUZZLE.title)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Check", exact: true })).toHaveCount(0);
  });
});

test.describe("the desk's drawers", () => {
  test.skip(({ isMobile }) => isMobile, "phones keep the shelves");
  test.use({ viewport: { width: 1280, height: 800 } });

  test("open by pointer, and a locked one opens once its key is found", async ({ page }) => {
    test.setTimeout(120_000);
    await hiddenPuzzle(KEY.typeKey, KEY.slug);
    await signUp(page, uniqueEmail("drawers-pointer"));
    const bodies = payloads(page);
    await page.goto("/");
    await ready(page);
    for (const body of bodies) {
      expect(body).not.toContain(CASE.title);
      expect(body).not.toContain(CASE_PUZZLE.slug);
    }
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

test.describe("signed-out progress", () => {
  test.skip(({ isMobile }) => isMobile, "phones keep the shelves");
  test.use({ viewport: { width: 1280, height: 800 } });

  test("finding the key before signing up opens the drawer on the new desk", async ({ page }) => {
    await openPuzzle(page, KEY);
    await typeAnagram(page, KEY.letters);
    await checkSolved(page);
    await signUp(page, uniqueEmail("drawers-merge"));
    await page.waitForFunction(() => !Object.keys(localStorage).some((key) => key.startsWith("ludwig:progress:")));
    await page.goto("/");
    await ready(page);
    await expect(drawers(page).getByRole("button", { name: /Left top drawer/ })).not.toHaveAccessibleName(/locked/);
    await page.getByRole("button", { name: "Look at the drawers" }).click();
    await press(hero(page), "drawer-left-top");
    await expect(hero(page)).toHaveAttribute("data-open", "left-top");
    await expect(status(page)).toContainText(`case file, ${CASE.title}`);
  });
});
