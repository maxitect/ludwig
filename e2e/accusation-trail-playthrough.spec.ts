import { expect, test, type Page } from "@playwright/test";
import { content } from "../content/scene-difference/room-12-3d";
import { poseOfView, projectBox } from "../src/puzzles/scene-difference/derive";
import { scenes } from "../src/puzzles/scene-difference/scenes";
import { openCaseFile } from "./helpers/case-file";
import { clickCheck } from "./helpers/solve";

const scene = scenes[content.sceneKey];
const opening = poseOfView(scene.viewpoints[0]);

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
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type === "webgl2" || type === "webgl") return null;
      return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
    } as typeof original;
  });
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

  // 3 Room 12 in 3D, in the type's static mode: the trail has to be solvable without WebGL
  await next(page, "Next clue", "/puzzles/scene-difference/room-12-3d");
  await expect(page.locator("[data-scene-mode]")).toHaveAttribute("data-scene-mode", "static");
  const panes = [page.getByRole("img", { name: "Room two" }), page.getByRole("img", { name: "Room one" })];
  for (const [i, { region }] of content.differences.entries()) {
    const pane = panes[i % 2];
    const box = (await pane.boundingBox())!;
    const rect = projectBox(scene, opening, region)!;
    await pane.click({
      position: { x: (rect.x + rect.width / 2) * box.width, y: (rect.y + rect.height / 2) * box.height },
    });
  }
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
