import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * T232's plan chest prototype in the kitchen sink, at 390 x 844: the note under the pad, a locked and an unlocked
 * drawer, a hidden card and a case file, by touch and by keyboard. A three.js scene interaction spec: local only.
 */
test.skip(({ isMobile }) => !isMobile, "the easel is the portrait Desk");
test.use({ viewport: { width: 390, height: 844 } });

const SHOTS = ".verification/T232/ac2";
const stage = (page: Page) => page.locator("[data-easel-stage]");

async function openPrototype(page: Page) {
  await page.goto("/dev/kitchen-sink");
  await page.getByRole("button", { name: "easel-drawers" }).click();
  await page.getByRole("button", { name: "Stage" }).click();
  await expect(stage(page)).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
  await expect(stage(page)).toHaveAttribute("data-anchors", /(^| )chest:/, { timeout: 30_000 });
}

/** Where a published anchor is on screen, once the scene has come to rest with it. */
async function anchor(scene: Locator, key: string) {
  await expect(scene).toHaveAttribute("data-anchors", new RegExp(`(^| )${key}:`));
  const anchors = (await scene.getAttribute("data-anchors")) ?? "";
  const match = new RegExp(`(?:^| )${key}:([\\d.]+),([\\d.]+)`).exec(anchors)!;
  const box = (await scene.boundingBox())!;
  return { x: box.x + Number(match[1]) * box.width, y: box.y + Number(match[2]) * box.height };
}

/** Taps an anchor once the camera has stopped: the anchors clear while it moves and come back at rest. */
async function tap(page: Page, key: string) {
  await page.waitForTimeout(1200);
  const { x, y } = await anchor(stage(page), key);
  await page.touchscreen.tap(x, y);
}

const shoot = (page: Page, name: string) => page.screenshot({ path: `${SHOTS}/${name}.png` });

test("the note, a locked and an unlocked drawer, a hidden card and a case file open by touch", { tag: "@visual" }, async ({ page }) => {
  await openPrototype(page);
  await shoot(page, "touch-0-easel");

  const heading = page.locator("[data-easel-heading]");
  await expect(heading).toHaveCSS("opacity", "1");
  await tap(page, "chest");
  await expect(stage(page)).toHaveAttribute("data-view", "drawers");
  await expect(heading).toHaveCSS("opacity", "0");

  await tap(page, "drawer-right-top");
  await expect(stage(page)).toHaveAttribute("data-tried", "right-top");
  await expect(page.locator("[data-easel-caption]")).toContainText("Locked. Opens with 20 solves");
  await shoot(page, "touch-1-locked");

  await tap(page, "drawer-left-top");
  await expect(stage(page)).toHaveAttribute("data-open", "left-top");
  await tap(page, "case:the-pawnbrokers-window");
  const report = page.getByRole("dialog", { name: "The Pawnbroker's Window" });
  await expect(report).toBeVisible();
  await shoot(page, "touch-2-case-file");
  await report.getByRole("button", { name: "Close" }).first().tap();
  await expect(report).toBeHidden();

  await tap(page, "drawer-left-middle");
  await expect(stage(page)).toHaveAttribute("data-open", "left-middle");
  await tap(page, "find:spike-odds-and-ends");
  await expect(stage(page)).toHaveAttribute("data-held", "find:spike-odds-and-ends");
  await shoot(page, "touch-3-hidden-card");
  await page.getByRole("button", { name: "Put back", exact: true }).tap();
  await expect(stage(page)).not.toHaveAttribute("data-held", /./);

  await page.getByRole("button", { name: "Back to the board", exact: true }).tap();
  await expect(stage(page)).toHaveAttribute("data-view", "desk");
  await tap(page, "pad");
  await expect(stage(page)).toHaveAttribute("data-open", "under-pad");
  await tap(page, "find:spike-under-the-pad");
  await expect(stage(page)).toHaveAttribute("data-held", "find:spike-under-the-pad");
  await shoot(page, "touch-4-note");
});

test("the same places open from the keyboard through the drawer list", { tag: "@visual" }, async ({ page }) => {
  await openPrototype(page);
  const place = (name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) });

  await place("Under the calendar pad").focus();
  await page.keyboard.press("Enter");
  await expect(stage(page)).toHaveAttribute("data-open", "under-pad");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: /Under the Pad/ })).toBeFocused();
  await expect(stage(page)).toHaveAttribute("data-held", "find:spike-under-the-pad");
  await page.waitForTimeout(1200);
  await shoot(page, "keys-0-note");

  await place("Right top drawer").focus();
  await expect(stage(page)).toHaveAttribute("data-view", "drawers");
  await page.keyboard.press("Enter");
  await expect(stage(page)).toHaveAttribute("data-tried", "right-top");
  await page.waitForTimeout(1200);
  await shoot(page, "keys-1-locked");

  await place("Left top drawer").focus();
  await page.keyboard.press("Enter");
  await expect(stage(page)).toHaveAttribute("data-open", "left-top");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: /Case file: The Pawnbroker's Window/ })).toBeFocused();
  await page.keyboard.press("Enter");
  const report = page.getByRole("dialog", { name: "The Pawnbroker's Window" });
  await expect(report).toBeVisible();
  await shoot(page, "keys-2-case-file");
  await page.keyboard.press("Escape");
  await expect(report).toBeHidden();

  await place("Left middle drawer").focus();
  await page.keyboard.press("Enter");
  await expect(stage(page)).toHaveAttribute("data-open", "left-middle");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: /Odds and Ends/ })).toBeFocused();
  await expect(stage(page)).toHaveAttribute("data-held", "find:spike-odds-and-ends");
  await page.waitForTimeout(1200);
  await shoot(page, "keys-3-hidden-card");

  await page.keyboard.press("Escape");
  await expect(stage(page)).not.toHaveAttribute("data-held", /./);
});
