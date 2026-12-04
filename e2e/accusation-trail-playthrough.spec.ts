import { expect, test, type Page } from "@playwright/test";
import { openCaseFile } from "./helpers/case-file";
import { clickCheck } from "./helpers/solve";

const solved = (page: Page) => expect(page.getByText(/Solved in/).filter({ visible: true })).toBeVisible();
const facts = (page: Page) => page.locator("[data-fact]").filter({ visible: true });

async function next(page: Page, name: string, url: string) {
  await page.getByRole("link", { name, exact: true }).click();
  await page.waitForURL(`**${url}`);
  await page.waitForLoadState("networkidle");
}

test("the whole trail, played through the page's links, signed out", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "the seven solvers are driven with a mouse and keyboard");
  test.skip(
    (await page.request.get("/puzzles/accusation/the-accusation")).status() === 404,
    "the trail is not released here (seed with TRAIL_AIR_DATE in the past)",
  );
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/snowed-in");
  await expect(facts(page)).toHaveCount(0);
  await expect(page.locator("li[data-state=locked]")).toHaveCount(6);
  await openCaseFile(page);

  // 1 acrostic
  await next(page, "The Guest Register", "/puzzles/acrostic/the-guest-register");
  const input = page.getByRole("textbox", { name: "The hidden message" });
  await input.click();
  await page.keyboard.type("bell away room eleven sealed");
  await page.keyboard.press("Enter");
  await solved(page);
  await expect(page.getByTestId("trail-fact").filter({ visible: true })).toContainText("Ines Bell went on leave");

  // 2 caesar
  await next(page, "Next clue", "/puzzles/caesar/the-note-under-the-door");
  const plaintext = "come at eleven when the carols are done. not by the corridor. bring what you owe.";
  const plain = [...new Set(plaintext.replace(/[^a-z]/g, ""))];
  const shift = (letter: string) => String.fromCharCode(((letter.charCodeAt(0) - 97 + 9) % 26) + 97);
  const key = plain.map((letter) => [shift(letter), letter]).sort(([a], [b]) => a.localeCompare(b));
  await expect(page.getByRole("group", { name: "Cipher key" })).toBeVisible();
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => document.activeElement?.getAttribute("aria-label")?.startsWith("Cipher letter"))) break;
  }
  await page.keyboard.type(key.map(([, letter]) => letter).join(""));
  await clickCheck(page);
  await solved(page);
  await expect(page.getByTestId("trail-fact").filter({ visible: true })).toContainText("come at eleven");

  // 3 spot the difference
  await next(page, "Next clue", "/puzzles/spot-difference/room-12");
  const two = page.getByRole("img", { name: "Scene two" });
  for (const d of [
    { x: 696, y: 320, width: 104, height: 120 }, { x: 120, y: 440, width: 72, height: 120 },
    { x: 104, y: 120, width: 96, height: 200 }, { x: 574, y: 176, width: 64, height: 144 },
    { x: 908, y: 356, width: 64, height: 64 }, { x: 224, y: 512, width: 80, height: 118 },
    { x: 320, y: 544, width: 80, height: 64 },
  ]) {
    const box = (await two.boundingBox())!;
    await two.click({ position: { x: ((d.x + d.width / 2) / 1000) * box.width, y: ((d.y + d.height / 2) / 630) * box.height } });
  }
  await page.getByText(/Solved in/).filter({ visible: true }).waitFor({ timeout: 4000 }).catch(() => clickCheck(page));
  await solved(page);
  await expect(page.getByTestId("trail-fact").filter({ visible: true })).toContainText("The window was frozen shut");

  // back to the landing: three facts
  await next(page, "The case file", "/snowed-in");
  await expect(facts(page)).toHaveCount(3);
  await expect(page.locator("li[data-state=solved]").filter({ visible: true })).toHaveCount(3);
  await page.screenshot({ path: ".verification/T185/play-3-landing.png", fullPage: true });

  // 4 gear train
  await next(page, "The Hall Clock", "/puzzles/gear-train/the-hall-clock");
  const board = page.getByRole("group", { name: "Pegboard" });
  for (const cog of [{ row: 2, col: 4, teeth: 16 }, { row: 6, col: 7, teeth: 24 }, { row: 10, col: 7, teeth: 8 }]) {
    await page.getByRole("button", { name: new RegExp(`^${cog.teeth}-tooth cog`) }).click();
    const box = (await board.boundingBox())!;
    await page.mouse.click(box.x + ((cog.col + 0.5) / 11) * box.width, box.y + ((cog.row + 0.5) / 12) * box.height);
  }
  await clickCheck(page);
  await solved(page);
  await expect(page.getByTestId("trail-fact").filter({ visible: true })).toContainText("The lift runs off the hall clock");

  // 5 reverse chess
  await next(page, "Next clue", "/puzzles/reverse-chess/the-lounge-game");
  const square = (name: string) => page.locator(`[role="group"][aria-label^="${name},"]`).filter({ visible: true });
  await expect(async () => {
    const from = (await square("f3").boundingBox())!;
    const to = (await square("e4").boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 });
    await page.mouse.up();
    await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  const knight = page.getByRole("radio", { name: /knight/i });
  await expect(async () => {
    await knight.click();
    await expect(knight).toBeChecked({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await clickCheck(page);
  await solved(page);
  await expect(page.getByTestId("trail-fact").filter({ visible: true })).toContainText("Thorne and the Colonel");

  // 6 rota
  await next(page, "Next clue", "/puzzles/rota/the-night-rota");
  for (const [a, b] of [["Ada", "Tobias Crane"], ["Hester Pym", "Tobias Crane"], ["Enid", "Hester Pym"], ["Hester Pym", "Dora"]]) {
    await page.getByTestId(`token-${a}`).filter({ visible: true }).click();
    await page.getByTestId(`token-${b}`).filter({ visible: true }).click();
  }
  await page.getByTestId("rota-accusation").filter({ visible: true }).getByLabel("Hester Pym").check();
  await clickCheck(page);
  await solved(page);
  await expect(page.getByTestId("trail-fact").filter({ visible: true })).toContainText("Mrs Pym reshuffled");

  // 7 accusation: wrong, then right
  await next(page, "Make the accusation", "/puzzles/accusation/the-accusation");
  const accuse = page.getByRole("button", { name: "Accuse" });
  await page.getByRole("radio", { name: "Jasper Thorne" }).check({ force: true });
  await page.getByRole("radio", { name: "By the old service lift" }).check({ force: true });
  await page.getByRole("radio", { name: "Between eleven and midnight" }).check({ force: true });
  await accuse.click();
  await expect(page.getByText("Not quite. Keep going.")).toBeVisible();
  await page.getByRole("radio", { name: "Dr Nell Maddox" }).check({ force: true });
  await accuse.click();
  await solved(page);
  await expect(page.getByTestId("epilogue").filter({ visible: true })).toContainText("Josiah Marrable");

  await next(page, "The case file", "/snowed-in");
  await expect(page.locator("li[data-state=solved]").filter({ visible: true })).toHaveCount(7);
  await expect(facts(page)).toHaveCount(6);
  await expect(page.getByTestId("case-closed").filter({ visible: true })).toContainText("You named Dr Nell Maddox");
  await page.waitForTimeout(800);
  await page.screenshot({ path: ".verification/T185/play-7-landing.png", fullPage: true });
});
