import { expect, type Locator, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { checkSolved, typeAnagram, pageReady } from "./helpers/solve";

/**
 * The jammed drawer in 3D (T317), on the desk and on the easel's plan chest: three pulls free the torn label, solving it
 * opens the drawer on the case file. It needs the second case released, so it runs on the ticket gate's released build.
 */
test.beforeEach(async ({ request }) => {
  const label = await request.get(`/puzzles/${LABEL.typeKey}/${LABEL.slug}`);
  test.skip(label.status() === 404, "the second case is not released here (seed with SECOND_CASE_DATE in the past)");
});

const LABEL = { typeKey: "anagram", slug: "exhibit-1", title: "Exhibit 1", letters: "windingkey" };
const CASE = { slug: "the-missing-moon", title: "The Missing Moon" };
const PLACE = "right-bottom";
const PULLS = ["Something is caught behind it.", "It gave a little.", "The paper comes away."];
const HANGS = "A torn label hangs from the drawer.";
const FREED = "Reach behind and lift out the winding key.";
const FIND = "find:[0-9a-f-]+";

const desk = (page: Page) => page.locator("main [data-desk-scene]");
const easel = (page: Page) => page.locator("main [data-board-scene]");
const list = (page: Page) => page.getByRole("navigation", { name: "In the drawers" });
const place = (page: Page) => list(page).getByRole("button", { name: /^Right bottom drawer/ });
const labelLink = (page: Page) => list(page).getByRole("link", { name: new RegExp(LABEL.title) });
const report = (page: Page) => page.getByRole("dialog", { name: CASE.title });

const anchorOf = (key: string) => new RegExp(`(?:^| )${key}:([\\d.]+),([\\d.]+)`);

/** Where a published anchor is on screen, once the scene has come to rest. */
async function anchor(scene: Locator, key: string) {
  await expect(scene).toHaveAttribute("data-anchors", anchorOf(key), { timeout: 60_000 });
  const match = anchorOf(key).exec((await scene.getAttribute("data-anchors")) ?? "")!;
  const box = (await scene.boundingBox())!;
  return { x: box.x + Number(match[1]) * box.width, y: box.y + Number(match[2]) * box.height };
}

async function solveLabel(page: Page) {
  await page.waitForURL(`**/puzzles/${LABEL.typeKey}/${LABEL.slug}`);
  await pageReady(page);
  await typeAnagram(page, LABEL.letters);
  await checkSolved(page);
}

/** Counts the frames three.js draws, through the hook it calls on every renderer it makes. */
function countRenders(page: Page) {
  return page.addInitScript(() => {
    type Renderer = { isWebGLRenderer?: boolean; render: (...args: unknown[]) => void };
    const counted = window as unknown as { __renders: number; __THREE_DEVTOOLS__: EventTarget };
    counted.__renders = 0;
    counted.__THREE_DEVTOOLS__ = new EventTarget();
    counted.__THREE_DEVTOOLS__.addEventListener("observe", (event) => {
      const renderer = (event as CustomEvent<Renderer>).detail;
      if (!renderer.isWebGLRenderer) return;
      const render = renderer.render.bind(renderer);
      renderer.render = (...args) => {
        counted.__renders += 1;
        render(...args);
      };
    });
  });
}

const renders = (page: Page) => page.evaluate(() => (window as unknown as { __renders: number }).__renders);

/** The scene draws nothing for a second and a half, once whatever last moved has settled. */
async function expectIdle(page: Page) {
  await expect
    .poll(
      async () => {
        const before = await renders(page);
        // Time is what is tested: a still drawer draws no frame for this long.
        await page.waitForTimeout(1500);
        return (await renders(page)) - before;
      },
      { timeout: 60_000 },
    )
    .toBe(0);
}

test.describe("the jammed drawer in 3D", { tag: "@visual" }, () => {

  test.describe("on the desk", () => {
    test.skip(({ isMobile }) => isMobile, "the desk is the landscape Desk");
    test.use({ viewport: { width: 1280, height: 800 } });

    async function ready(page: Page) {
      await expect(desk(page)).toHaveAttribute("data-desk-scene", "webgl", { timeout: 60_000 });
      await expect(desk(page)).toHaveAttribute("data-anchors", /casebook:/, { timeout: 60_000 });
    }

    test("gives on three pulls by pointer, stands still between them, and opens once its label is solved", async ({ page }) => {
      test.setTimeout(300_000);
      await countRenders(page);
      await signUp(page, uniqueEmail("jam-pointer"));
      await page.goto("/");
      await expect(page.locator('[data-scene-poster="desk"] [data-jam-still]')).toBeAttached();
      await ready(page);
      const scene = desk(page);
      await expectIdle(page);
      await expect(scene).not.toHaveAttribute("data-anchors", anchorOf(FIND));

      await page.getByRole("button", { name: "Look at the drawers" }).click();
      const drawer = await anchor(scene, `drawer-${PLACE}`);
      for (const words of PULLS) {
        await expect(scene).not.toHaveAttribute("data-anchors", anchorOf(FIND));
        const before = await renders(page);
        await page.mouse.click(drawer.x, drawer.y);
        await expect(page.locator("[data-desk-status]")).toContainText(`Right bottom drawer is stuck. ${words}`);
        await expect(place(page).locator("xpath=..")).toContainText(words);
        /** The pull wakes the idle loop. How many frames it gets in its second is the machine's doing: software GL under load drew three. */
        await expect.poll(async () => (await renders(page)) - before).toBeGreaterThan(0);
        await expect(scene).not.toHaveAttribute("data-open", /./);
        await expectIdle(page);
        await expect(labelLink(page)).toHaveCount(words === PULLS[2] ? 1 : 0);
      }
      await expect(page.locator("[data-desk-status]")).toContainText(HANGS);

      const label = await anchor(scene, FIND);
      await page.mouse.click(label.x, label.y);
      await solveLabel(page);

      await page.goto("/");
      await ready(page);
      await expect(page.locator("[data-jam-still]")).toHaveCount(0);
      await page.getByRole("button", { name: "Look at the drawers" }).click();
      const open = await anchor(scene, `drawer-${PLACE}`);
      await page.mouse.click(open.x, open.y);
      await expect(scene).toHaveAttribute("data-open", PLACE);
      await expect(page.locator("[data-desk-note]")).toContainText(FREED);
      await expect(page.locator("[data-desk-status]")).toContainText(FREED);
      const file = await anchor(scene, `case:${CASE.slug}`);
      await page.mouse.click(file.x, file.y);
      await expect(report(page)).toBeVisible();
    });

    test("gives on three pulls by keyboard, and its label opens from the list", async ({ page }) => {
      test.setTimeout(240_000);
      await signUp(page, uniqueEmail("jam-keys"));
      await page.goto("/");
      await ready(page);
      await place(page).focus();
      await expect(desk(page)).toHaveAttribute("data-view", "drawers");
      for (const words of PULLS) {
        await expect(labelLink(page)).toHaveCount(0);
        await page.keyboard.press("Enter");
        await expect(page.locator("[data-desk-status]")).toContainText(words);
      }
      await page.keyboard.press("Tab");
      await expect(labelLink(page)).toBeFocused();
      await page.keyboard.press("Enter");
      await solveLabel(page);
      await page.goto("/");
      await ready(page);
      await place(page).focus();
      await page.keyboard.press("Enter");
      await expect(desk(page)).toHaveAttribute("data-open", PLACE);
    });
  });

  test.describe("on the plan chest", () => {
    test.skip(({ isMobile }) => !isMobile, "the easel is the portrait Desk");
    test.use({ viewport: { width: 390, height: 844 } });

    async function ready(page: Page) {
      await expect(easel(page)).toHaveAttribute("data-board-scene", "webgl", { timeout: 60_000 });
      await expect(easel(page)).toHaveAttribute("data-anchors", anchorOf("chest"), { timeout: 60_000 });
    }

    async function tap(page: Page, key: string) {
      const { x, y } = await anchor(easel(page), key);
      await page.touchscreen.tap(x, y);
    }

    test("gives on three pulls by touch, hands over its label, and opens once it is solved", async ({ page }) => {
      test.setTimeout(300_000);
      await countRenders(page);
      await signUp(page, uniqueEmail("jam-touch"));
      await page.goto("/");
      await expect(page.locator('[data-scene-poster="easel"] [data-jam-still]')).toBeAttached();
      await ready(page);
      const scene = easel(page);
      const caption = page.locator("[data-easel-caption]");
      await expectIdle(page);
      await tap(page, "chest");
      await expect(scene).toHaveAttribute("data-view", "drawers");
      for (const words of PULLS) {
        await expect(scene).not.toHaveAttribute("data-anchors", anchorOf(FIND));
        await tap(page, `drawer-${PLACE}`);
        await expect(caption).toContainText(`Stuck. ${words}`);
        await expect(scene).not.toHaveAttribute("data-open", /./);
        await expectIdle(page);
        await expect(labelLink(page)).toHaveCount(words === PULLS[2] ? 1 : 0);
      }

      await tap(page, FIND);
      await expect(scene).toHaveAttribute("data-held", /^find:/);
      await expect(caption).toContainText(LABEL.title);
      await page.getByRole("button", { name: "Put back", exact: true }).tap();
      await expect(scene).not.toHaveAttribute("data-held", /./);
      await tap(page, FIND);
      await expect(scene).toHaveAttribute("data-held", /^find:/);
      await tap(page, "held");
      await solveLabel(page);

      await page.goto("/");
      await ready(page);
      await tap(page, "chest");
      await tap(page, `drawer-${PLACE}`);
      await expect(scene).toHaveAttribute("data-open", PLACE);
      await expect(caption).toContainText(FREED);
      await tap(page, `case:${CASE.slug}`);
      await expect(report(page)).toBeVisible();
    });

    test("gives on three pulls by keyboard, and its label is taken by focus and opened by Enter", async ({ page }) => {
      test.setTimeout(240_000);
      await signUp(page, uniqueEmail("jam-chest-keys"));
      await page.goto("/");
      await ready(page);
      await place(page).focus();
      for (const words of PULLS) {
        await page.keyboard.press("Enter");
        await expect(page.locator("[data-board-status]")).toContainText(`Right bottom drawer: Stuck. ${words}`);
      }
      await expect(page.locator("[data-board-status]")).toContainText(HANGS);
      await page.keyboard.press("Tab");
      await expect(labelLink(page)).toBeFocused();
      await expect(easel(page)).toHaveAttribute("data-held", /^find:/);
      await page.keyboard.press("Escape");
      await expect(easel(page)).not.toHaveAttribute("data-held", /./);
      await page.keyboard.press("Enter");
      await page.waitForURL(`**/puzzles/${LABEL.typeKey}/${LABEL.slug}`);
    });
  });
});

test.describe("the jammed drawer with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("draws no scene, so nothing slides, and three pulls still free the label", async ({ page }) => {
    await signUp(page, uniqueEmail("jam-still"));
    await page.goto("/");
    const shelf = page.getByRole("region", { name: "In the drawers" });
    const drawer = shelf.getByRole("button", { name: /^Right bottom drawer/ });
    for (const words of PULLS) {
      await drawer.click();
      await expect(shelf).toContainText(words);
    }
    await expect(page.locator("[data-desk-scene] canvas, [data-board-scene] canvas")).toHaveCount(0);
  });
});
