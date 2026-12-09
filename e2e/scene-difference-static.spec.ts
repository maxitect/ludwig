import { expect, test, type Locator, type Page } from "@playwright/test";
import { content, meta } from "../content/scene-difference/fixture-box-room";
import { poseOfView, projectBox } from "../src/puzzles/scene-difference/derive";
import { scenes } from "../src/puzzles/scene-difference/scenes";
import { hydrated, openPuzzle } from "./helpers/solve";

const puzzle = { typeKey: "scene-difference", slug: meta.slug };
const scene = scenes[content.sceneKey];
const opening = poseOfView(scene.viewpoints[0]);
const count = content.differences.length;

/** The centre of a difference's region as the opening view shows it, as a fraction of the pane. */
function centreOf(index: number) {
  const rect = projectBox(scene, opening, content.differences[index].region)!;
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

async function tapAt(page: Page, pane: Locator, point: { x: number; y: number }, isMobile: boolean) {
  const box = (await pane.boundingBox())!;
  const position = { x: point.x * box.width, y: point.y * box.height };
  if (isMobile) await pane.tap({ position });
  else await pane.click({ position });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type === "webgl2" || type === "webgl") return null;
      return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
    } as typeof original;
  });
});

test("without WebGL: finds all three, misses once, keeps finds and notes over a reload, and solves", async ({
  page,
  isMobile,
}) => {
  await openPuzzle(page, puzzle);
  const root = page.locator("[data-scene-mode]");
  const one = page.getByRole("img", { name: "Room one" });
  const two = page.getByRole("img", { name: "Room two" });
  await expect(one).toBeVisible();
  await hydrated(one);
  // The live chunk is never fetched without WebGL 2; the mode stays static.
  await page.waitForTimeout(600);
  await expect(root).toHaveAttribute("data-scene-mode", "static");
  await expect(page.locator("canvas")).toHaveCount(0);

  await tapAt(page, two, { x: 0.5, y: 0.08 }, isMobile);
  await expect(page.getByRole("status").filter({ hasText: "Nothing there." })).toBeVisible();

  await tapAt(page, two, centreOf(0), isMobile);
  await expect(page.getByText(`Found 1 of ${count} differences.`)).toBeVisible();
  await tapAt(page, one, centreOf(1), isMobile);
  await expect(page.getByText(`Found 2 of ${count} differences.`)).toBeVisible();
  const list = page.getByRole("list", { name: "Found differences" });
  await expect(list.getByText(content.differences[0].note)).toBeVisible();
  await expect(list.getByText(content.differences[1].note)).toBeVisible();
  await expect(page.getByTestId("found-mark")).toHaveCount(4);

  await page.reload();
  await hydrated(page.getByRole("img", { name: "Room one" }));
  await expect(page.getByText(`Found 2 of ${count} differences.`)).toBeVisible();
  await expect(list.getByText(content.differences[0].note)).toBeVisible();
  await expect(list.getByText(content.differences[1].note)).toBeVisible();
  await expect(list.getByText(content.differences[2].note)).toHaveCount(0);

  // A found mark takes the view to the one that shows it best.
  await page.getByTestId("found-mark").first().click();
  await expect(page.getByRole("radio", { name: "The right side" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", { name: "The whole room" }).click();

  await tapAt(page, page.getByRole("img", { name: "Room two" }), centreOf(2), isMobile);
  await expect(page.getByText(/Solved in/)).toBeVisible();
  await expect(list.getByText(content.differences[2].note)).toBeVisible();
});

test("shows no note in the page before its difference is found", async ({ page }) => {
  await openPuzzle(page, puzzle);
  const html = await page.content();
  for (const { note } of content.differences) expect(html).not.toContain(note);
});
