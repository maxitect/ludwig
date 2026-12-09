import { expect, test, type Locator, type Page } from "@playwright/test";
import { content, meta } from "../content/scene-difference/room-12-3d";
import { poseOfView, projectBox } from "../src/puzzles/scene-difference/derive";
import { scenes } from "../src/puzzles/scene-difference/scenes";
import { hydrated, openPuzzle } from "./helpers/solve";

const puzzle = { typeKey: "scene-difference", slug: meta.slug };
const scene = scenes[content.sceneKey];
const opening = poseOfView(scene.viewpoints[0]);
const count = content.differences.length;

/** Room 12 opens with step 3, so it is only here on a build seeded with the trail released (the CI `trail` target). */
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

test("without WebGL: Room 12 is solved from the opening view, each note showing once its difference is found", async ({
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
  await expect(page.getByRole("heading", { name: /Room 12 in 3D/i })).toBeVisible();
  const root = page.locator("[data-scene-mode]");
  const one = page.getByRole("img", { name: "Room one" });
  const two = page.getByRole("img", { name: "Room two" });
  await hydrated(one);
  await page.waitForTimeout(600);
  await expect(root).toHaveAttribute("data-scene-mode", "static");
  const list = page.getByRole("list", { name: "Found differences" });

  for (let i = 0; i < count; i++) {
    for (const { note } of content.differences.slice(i)) await expect(page.getByText(note)).toHaveCount(0);
    await tapAt(page, i % 2 ? one : two, centreOf(i), isMobile);
    if (i < count - 1) await expect(page.getByText(`Found ${i + 1} of ${count} differences.`)).toBeVisible();
    await expect(list.getByText(content.differences[i].note)).toBeVisible();
  }
  await expect(page.getByText(/Solved in/)).toBeVisible();
});

test("is listed with its type once step 3 is open", async ({ page }) => {
  await page.goto(`/puzzles/${puzzle.typeKey}`);
  await expect(page.locator(`a[href="/puzzles/${puzzle.typeKey}/${puzzle.slug}"]`).first()).toBeAttached();
});
