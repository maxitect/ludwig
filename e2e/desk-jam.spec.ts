import { expect, type Locator, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { checkSolved, typeAnagram } from "./helpers/solve";

/** The second case's jam: a scrap behind the right bottom drawer is its key. Skips until the case is released. */
const LABEL = { href: "/puzzles/anagram/exhibit-1", title: "Exhibit 1", letters: "windingkey" };
const CASE = "The Missing Moon";
const CASE_SLUG = "the-missing-moon";
const PULLS = ["Something is caught behind it.", "It gave a little.", "The paper comes away."];
const FREED = "Reach behind and lift out the winding key.";

test.beforeEach(async ({ request }) => {
  test.skip((await request.get(LABEL.href)).status() === 404, "the second case is not released here (seed with SECOND_CASE_DATE in the past)");
});

const shelf = (page: Page) => page.getByRole("region", { name: "In the drawers" });
const chest = (page: Page) => shelf(page).getByRole("group", { name: "Drawers" });
const jam = (page: Page) => chest(page).getByRole("button", { name: /Right bottom drawer/ });
const said = (page: Page) => shelf(page).locator("[data-chest-status]");

/** Three presses, each heard, and only the last gives up the label. Nothing of the case file is sent meanwhile. */
async function free(page: Page, pull: (drawer: Locator) => Promise<void>) {
  await page.goto("/");
  await expect(jam(page)).toHaveAccessibleName("Right bottom drawer, stuck");
  const label = shelf(page).getByRole("link", { name: new RegExp(LABEL.title) });
  for (const [index, words] of PULLS.entries()) {
    await expect(label).toHaveCount(0);
    await pull(jam(page));
    const tail = index === PULLS.length - 1 ? " A torn label lies below the desk." : "";
    await expect(said(page)).toHaveText(`Right bottom drawer is stuck. ${words}${tail}`);
    await expect(jam(page)).toBeFocused();
  }
  await expect(page.locator("[data-caught]")).toHaveCount(0);
  await expect(page.getByText(CASE)).toHaveCount(0);
  await expect(page.getByText(FREED)).toHaveCount(0);
  for (const path of ["/", LABEL.href]) {
    const html = await (await page.request.get(path)).text();
    expect(html, path).not.toContain(CASE);
    expect(html, path).not.toContain(CASE_SLUG);
  }
  return label;
}

/** The solved label leads to the case file it freed. */
async function led(page: Page, pull: (drawer: Locator) => Promise<void>) {
  await pull(page.getByRole("link", { name: "The case file" }));
  const report = page.getByRole("dialog", { name: CASE });
  await expect(report).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(report).toHaveCount(0);
}

async function opened(page: Page, pull: (drawer: Locator) => Promise<void>) {
  await page.goto("/");
  await expect(jam(page)).toHaveAccessibleName("Right bottom drawer");
  await pull(jam(page));
  await expect(jam(page)).toHaveAttribute("aria-expanded", "true");
  await expect(said(page)).toHaveText(FREED);
  await expect(shelf(page).getByText(FREED).last()).toBeVisible();
  const file = shelf(page).getByRole("button", { name: `Case file: ${CASE}, open` });
  await pull(file);
  await expect(page.getByRole("dialog", { name: CASE })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(file).toBeFocused();
}

test.describe("the jammed drawer in the plain view", () => {
  test.use({ reducedMotion: "reduce" });

  test("three presses by pointer or touch free the label, and solving it opens the drawer", async ({ page, isMobile }) => {
    const press = (target: Locator) => (isMobile ? target.tap() : target.click());
    await signUp(page, uniqueEmail("jam-pointer"));
    const label = await free(page, press);
    await press(label);
    await page.waitForURL(`**${LABEL.href}`);
    await page.waitForLoadState("networkidle");
    await typeAnagram(page, LABEL.letters);
    await checkSolved(page);
    await led(page, press);
    await opened(page, press);
  });

  test("the same by keyboard", async ({ page }) => {
    const press = async (target: Locator) => {
      await target.focus();
      await page.keyboard.press("Enter");
    };
    await signUp(page, uniqueEmail("jam-keys"));
    const label = await free(page, press);
    await press(label);
    await page.waitForURL(`**${LABEL.href}`);
    await page.waitForLoadState("networkidle");
    await typeAnagram(page, LABEL.letters);
    await page.getByRole("button", { name: "Check", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText(/Solved in/)).toBeVisible();
    await led(page, press);
    await opened(page, press);
  });
});

test.describe("the jammed drawer in the hero's lists", { tag: "@visual" }, () => {
  /** Waits on a WebGL scene's first frame, which other jobs on the machine can delay past any budget (T280). */
  test.describe.configure({ retries: 1 });
  test.skip(({ isMobile }) => isMobile, "the desk's link lists show from the landscape layout");
  test.use({ viewport: { width: 1280, height: 800 } });

  test("announce each pull and carry the label's link after the third", async ({ page }) => {
    test.setTimeout(180_000);
    await signUp(page, uniqueEmail("jam-hero"));
    await page.goto("/");
    await expect(page.locator("[data-desk-scene]")).toHaveAttribute("data-desk-scene", "webgl", { timeout: 45_000 });
    const lists = page.getByRole("navigation", { name: "In the drawers" });
    const drawer = lists.getByRole("button", { name: "Right bottom drawer, stuck" });
    const label = lists.getByRole("link", { name: new RegExp(LABEL.title) });
    for (const [index, words] of PULLS.entries()) {
      await expect(label).toHaveCount(0);
      await drawer.focus();
      await page.keyboard.press("Enter");
      const tail = index === PULLS.length - 1 ? " A torn label hangs from the drawer." : "";
      await expect(page.locator("[data-desk-status]")).toHaveText(`Right bottom drawer is stuck. ${words}${tail}`);
    }
    await expect(label).toHaveAttribute("href", LABEL.href);
  });
});
