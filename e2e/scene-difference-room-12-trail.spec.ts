import { expect, test, type Locator, type Page } from "@playwright/test";
import { content, meta } from "../content/scene-difference/room-12-3d";
import { poseOfView, projectBox } from "../src/puzzles/scene-difference/derive";
import { scenes } from "../src/puzzles/scene-difference/scenes";
import { hydrated, openPuzzle } from "./helpers/solve";

const puzzle = { typeKey: "scene-difference", slug: meta.slug };
const scene = scenes[content.sceneKey];
const opening = poseOfView(scene.viewpoints[0]);
const count = content.differences.length;

/**
 * The type's static mode, on Room 12. Room 12 opens with step 3, so it is only here on a build seeded with the trail
 * released (the CI `trail` target); the type's greybox room is a draft that no player sees.
 */
test.beforeEach(async ({ page }) => {
  test.skip(
    (await page.request.get(`/puzzles/${puzzle.typeKey}/${puzzle.slug}`)).status() === 404,
    "step 3 is not released here (seed with TRAIL_AIR_DATE in the past)",
  );
});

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

test("without WebGL: misses once, keeps finds and notes over a reload, shows each note only once found, and solves", async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type === "webgl2" || type === "webgl") return null;
      return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
    } as typeof original;
  });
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
  const list = page.getByRole("list", { name: "Found differences" });

  await tapAt(page, two, { x: 0.5, y: 0.04 }, isMobile);
  await expect(page.getByRole("status").filter({ hasText: "Nothing there." })).toBeVisible();

  for (const i of [0, 1]) {
    await expect(page.getByText(content.differences[i].note)).toHaveCount(0);
    await tapAt(page, i ? one : two, centreOf(i), isMobile);
    await expect(page.getByText(`Found ${i + 1} of ${count} differences.`)).toBeVisible();
    await expect(list.getByText(content.differences[i].note)).toBeVisible();
  }
  await expect(page.getByTestId("found-mark")).toHaveCount(4);

  await page.reload();
  await hydrated(page.getByRole("img", { name: "Room one" }));
  await expect(page.getByText(`Found 2 of ${count} differences.`)).toBeVisible();
  await expect(list.getByText(content.differences[0].note)).toBeVisible();
  await expect(list.getByText(content.differences[1].note)).toBeVisible();
  for (const { note } of content.differences.slice(2)) await expect(page.getByText(note)).toHaveCount(0);

  // A found mark takes the view to the one that shows it best.
  await page.getByTestId("found-mark").first().click();
  await expect(page.getByRole("radio", { name: "The whole room" })).toHaveAttribute("aria-checked", "false");
  await page.getByRole("radio", { name: "The whole room" }).click();

  for (let i = 2; i < count; i++) {
    await expect(page.getByText(content.differences[i].note)).toHaveCount(0);
    await tapAt(page, i % 2 ? page.getByRole("img", { name: "Room one" }) : page.getByRole("img", { name: "Room two" }), centreOf(i), isMobile);
    if (i < count - 1) await expect(page.getByText(`Found ${i + 1} of ${count} differences.`)).toBeVisible();
    await expect(list.getByText(content.differences[i].note)).toBeVisible();
  }
  await expect(page.getByText(/Solved in/)).toBeVisible();
});

test("shows no note in the page before its difference is found", async ({ page }) => {
  await openPuzzle(page, puzzle);
  const html = await page.content();
  for (const { note } of content.differences) expect(html).not.toContain(note);
});

test("is listed with its type once step 3 is open", async ({ page }) => {
  await page.goto(`/puzzles/${puzzle.typeKey}`);
  await expect(page.locator(`a[href="/puzzles/${puzzle.typeKey}/${puzzle.slug}"]`).first()).toBeAttached();
});
