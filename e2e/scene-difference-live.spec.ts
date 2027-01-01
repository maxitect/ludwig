import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { content, meta } from "../content/scene-difference/room-12-3d";
import { content as dining, meta as diningMeta } from "../content/scene-difference/the-dining-room";
import {
  type CameraStep,
  cameraSteps,
  clampCamera,
  frameRegion,
  insideBox,
  OPENING,
  poseOf,
  poseOfView,
  projectBox,
} from "../src/puzzles/scene-difference/derive";
import { tapView } from "../src/puzzles/scene-difference/generate/fairness";
import type { Box, Viewpoint } from "../src/puzzles/scene-difference/schema";
import { scenes } from "../src/puzzles/scene-difference/scenes/all";
import { databaseAvailable, puzzleIsPublished } from "./helpers/db";
import { hydrated, openPuzzle } from "./helpers/solve";
import { withoutWebGL } from "./helpers/webgl";

const puzzle = { typeKey: "scene-difference", slug: meta.slug };
const scene = scenes[content.sceneKey];
const opening = poseOfView(scene.viewpoints[0]);
const count = content.differences.length;
const SHOTS = ".verification/T260/live";
const HINT_SHOTS = ".verification/T260/live";
/** The two differences that carry step 3's fact: the window and the fire. */
const FACTS = [0, 1];

/** A hardware GPU (ANGLE on Metal on a Mac), as the Desk's specs: the `@perf` pace means nothing on software GL. */
test.use({ launchOptions: { args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } });

type Position = { x: number; y: number; z: number };

/**
 * The type's live mode, on Room 12 (T245): the greybox room is a draft no player sees. Room 12 opens with step 3, so
 * its tests run only where the trail is released (seed with `TRAIL_AIR_DATE` in the past). The generated rooms below
 * are not on the trail, and run wherever they are published.
 */
async function onlyOnceReleased({ page }: { page: Page }) {
  test.skip(
    (await page.request.get(`/puzzles/${puzzle.typeKey}/${puzzle.slug}`)).status() === 404,
    "step 3 is not released here (seed with TRAIL_AIR_DATE in the past)",
  );
}
type Counted = { __webglCanvases?: Set<HTMLCanvasElement> };

function centreOf(index: number) {
  const rect = projectBox(scene, opening, content.differences[index].region)!;
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

const cameraOf = async (root: Locator) => JSON.parse((await root.getAttribute("data-camera")) ?? "null") as Position;

/** The fraction of pixels that differ between two screenshots of the same size, channel by channel beyond a tolerance. */
async function difference(a: Buffer, b: Buffer) {
  const [x, y] = await Promise.all([a, b].map((image) => sharp(image).greyscale().raw().toBuffer()));
  let changed = 0;
  const length = Math.min(x.length, y.length);
  for (let i = 0; i < length; i++) if (Math.abs(x[i] - y[i]) > 24) changed++;
  return changed / length;
}

async function tapAt(page: Page, pane: Locator, point: { x: number; y: number }, isMobile: boolean) {
  const box = (await pane.boundingBox())!;
  const position = { x: point.x * box.width, y: point.y * box.height };
  if (isMobile) await pane.tap({ position });
  else await pane.click({ position });
}

async function openLive(page: Page) {
  await openPuzzle(page, puzzle);
  const root = page.locator("main [data-scene-mode]");
  await expect(root).toHaveAttribute("data-scene-mode", "live", { timeout: 45_000 });
  await hydrated(page.getByRole("img", { name: "Room one" }));
  return root;
}

/** The camera buttons, by step, as the page names them and as a screen reader hears once each has moved (T259). */
const BUTTONS: Record<CameraStep, { name: string; said: string }> = {
  "move-left": { name: "Move left", said: "Moved left." },
  "move-up": { name: "Move up", said: "Moved up." },
  "move-down": { name: "Move down", said: "Moved down." },
  "move-right": { name: "Move right", said: "Moved right." },
  "turn-left": { name: "Turn left", said: "Turned left." },
  "turn-up": { name: "Turn up", said: "Turned up." },
  "turn-down": { name: "Turn down", said: "Turned down." },
  "turn-right": { name: "Turn right", said: "Turned right." },
  "zoom-in": { name: "Zoom in", said: "Zoomed in." },
  "zoom-out": { name: "Zoom out", said: "Zoomed out." },
};
/** The buttons in tab order: the move pad, the turn pad, then zoom. */
const ORDER = Object.keys(BUTTONS) as CameraStep[];

/** Where one press of a step from the opening puts the camera, by the same maths the board uses. */
const expected = (step: CameraStep) => poseOf(scene, clampCamera(scene, OPENING, cameraSteps[step](scene, OPENING))).position;

async function expectPose(root: Locator, want: Position) {
  await expect
    .poll(async () => {
      const pose = await cameraOf(root);
      return Math.max(...(["x", "y", "z"] as const).map((axis) => Math.abs(pose[axis] - want[axis])));
    }, { timeout: 3000 })
    .toBeLessThan(3);
}

/** The scene-interaction specs wait for WebGL to draw, so they are @visual: local only, never in CI (T222). */
test.describe("spot the difference in 3D, live", { tag: "@visual" }, () => {
  test.beforeEach(onlyOnceReleased);
  // Room 12 is trail step 3: until its day the page opens but the server refuses every tap, so the game cannot be played (seed with TRAIL_AIR_DATE in the past to run these early).
  test.beforeEach(async () => {
    test.skip(databaseAvailable && !(await puzzleIsPublished(puzzle.typeKey, puzzle.slug)), "room-12-3d is not published yet (the trail's step 3)");
  });

  for (const theme of ["paper"] as const) {
    test(`is solved in live mode, and the window and the fire are found and read (${theme})`, async ({ page, isMobile }, testInfo) => {
      const size = isMobile ? "390" : "1440";
      if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      await mkdir(SHOTS, { recursive: true });
      const root = await openLive(page);
      const one = page.getByRole("img", { name: "Room one" });
      const two = page.getByRole("img", { name: "Room two" });
      const list = page.getByRole("list", { name: "Found differences" });
      const start = await cameraOf(root);
      await page.screenshot({ path: `${SHOTS}/${size}-${theme}-opening.png` });

      for (const [step, i] of [...FACTS, 2, 3, 4, 5, 6].entries()) {
        await expect(page.getByText(content.differences[i].note)).toHaveCount(0);
        await tapAt(page, step % 2 ? one : two, centreOf(i), isMobile);
        if (step < count - 1) await expect(page.getByText(`Found ${step + 1} of ${count} differences.`)).toBeVisible();
        await expect(root.getByRole("status")).toContainText(content.differences[i].note);
        if (!FACTS.includes(i)) continue;
        await list.getByRole("button", { name: `Difference ${i + 1}` }).click();
        // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
        await page.waitForTimeout(1000);
        const arrived = await cameraOf(root);
        expect(arrived.z).toBeLessThan(start.z - 500);
        expect(insideBox(scene.freeAir, arrived)).toBe(true);
        if (i === 0) {
          // The window is set in the side wall: the fly ends square on to it, level, with the glass filling the pane.
          const square = poseOf(scene, clampCamera(scene, OPENING, frameRegion(scene, content.differences[0].region)));
          expect(square.forward.x).toBeCloseTo(1, 3);
          for (const axis of ["x", "y", "z"] as const) expect(arrived[axis]).toBeCloseTo(square.position[axis], -1);
          await page.screenshot({ path: `${SHOTS}/${size}-${theme}-window-square.png` });
        }
        await page.screenshot({ path: `${SHOTS}/${size}-${theme}-found-${i === 0 ? "window" : "fire"}.png`, fullPage: isMobile });
        await page.getByRole("group", { name: "The two rooms" }).focus();
        await page.keyboard.press("0");
        await expect.poll(async () => (await cameraOf(root)).z, { timeout: 3000 }).toBeCloseTo(start.z, -1);
        // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
        await page.waitForTimeout(800);
      }
      await expect(page.getByText(/Solved in/)).toBeVisible();
      await page.screenshot({ path: `${SHOTS}/${size}-${theme}-solved.png`, fullPage: isMobile });
      testInfo.annotations.push({ type: "shots", description: SHOTS });
    });
  }
  for (const theme of ["paper"] as const) {
    test(`one context draws both rooms, and they move together (${theme})`, async ({ page, isMobile }, testInfo) => {
      if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
      await page.addInitScript((value) => {
        localStorage.setItem("theme", value);
        const kept = window as unknown as Counted;
        kept.__webglCanvases = new Set();
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
          const context = (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
          if (context && type.startsWith("webgl")) kept.__webglCanvases!.add(this);
          return context;
        } as typeof original;
      }, theme);
      const root = await openLive(page);
      const one = page.getByRole("img", { name: "Room one" });
      const two = page.getByRole("img", { name: "Room two" });

      await expect(page.locator("canvas")).toHaveCount(1);
      const contexts = await page.evaluate(
        () => [...((window as unknown as Counted).__webglCanvases ?? [])].filter((canvas) => canvas.isConnected).length,
      );
      expect(contexts).toBe(1);
      await page.screenshot({ path: testInfo.outputPath(`opening-${theme}.png`) });

      const start = await cameraOf(root);
      expect(start.x).toBeCloseTo(opening.position.x, -1);
      expect(start.z).toBeCloseTo(opening.position.z, -1);
      const before = await one.screenshot();

      const box = (await two.boundingBox())!;
      await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6);
      await page.mouse.wheel(0, -600);
      await expect.poll(async () => (await cameraOf(root)).z).toBeLessThan(start.z - 200);
      // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
      await page.waitForTimeout(300);
      const [zoomedOne, zoomedTwo] = [await one.screenshot(), await two.screenshot()];
      expect(await difference(before, zoomedOne)).toBeGreaterThan(0.05);
      // The same camera draws both: the zoomed rooms are nearer each other than a zoomed room is to an unzoomed one.
      expect(await difference(zoomedOne, zoomedTwo)).toBeLessThan(await difference(before, zoomedTwo));
      await page.screenshot({ path: testInfo.outputPath(`zoomed-${theme}.png`) });
      expect(insideBox(scene.freeAir, await cameraOf(root))).toBe(true);
    });
  }

  test("a drag pans and finds nothing; a tap finds; the keyboard zooms, pans and resets", async ({ page, isMobile }) => {
    test.skip(isMobile, "pointer and keyboard on desktop");
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openLive(page);
    const two = page.getByRole("img", { name: "Room two" });
    const box = (await two.boundingBox())!;
    const start = await cameraOf(root);

    const glass = centreOf(0);
    await page.mouse.move(box.x + glass.x * box.width, box.y + glass.y * box.height);
    await page.mouse.down();
    await page.mouse.move(box.x + glass.x * box.width - 120, box.y + glass.y * box.height, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => (await cameraOf(root)).x).toBeGreaterThan(start.x + 50);
    // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
    await page.waitForTimeout(500);
    await expect(page.getByText(`Found 0 of ${count} differences.`)).toBeVisible();

    const group = page.getByRole("group", { name: "The two rooms" });
    await group.focus();
    await page.keyboard.press("0");
    await expect.poll(async () => (await cameraOf(root)).x, { timeout: 3000 }).toBeCloseTo(start.x, -1);
    // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
    await page.waitForTimeout(800);

    await page.mouse.click(box.x + glass.x * box.width, box.y + glass.y * box.height);
    await expect(page.getByText(`Found 1 of ${count} differences.`)).toBeVisible();

    await group.focus();
    await page.keyboard.press("+");
    await expect.poll(async () => (await cameraOf(root)).z).toBeLessThan(start.z - 100);
    const zoomed = await cameraOf(root);
    await page.keyboard.press("Shift+ArrowRight");
    await expect.poll(async () => (await cameraOf(root)).x).not.toBeCloseTo(zoomed.x, 0);
    await page.keyboard.press("0");
    await expect.poll(async () => (await cameraOf(root)).z, { timeout: 3000 }).toBeCloseTo(start.z, -1);
  });

  test("flies to a found difference and reads its note; with reduced motion the move cuts", async ({ page, isMobile }, testInfo) => {
    if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openLive(page);
    const one = page.getByRole("img", { name: "Room one" });
    const box = (await one.boundingBox())!;
    const start = await cameraOf(root);
    const fire = centreOf(1);
    if (isMobile) await one.tap({ position: { x: fire.x * box.width, y: fire.y * box.height } });
    else await one.click({ position: { x: fire.x * box.width, y: fire.y * box.height } });
    await expect(page.getByText(`Found 1 of ${count} differences.`)).toBeVisible();
    const list = page.getByRole("list", { name: "Found differences" });
    await expect(root.getByRole("status")).toContainText(content.differences[1].note);

    await list.getByRole("button", { name: "Difference 1" }).click();
    // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
    await page.waitForTimeout(100);
    const midway = await cameraOf(root);
    // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
    await page.waitForTimeout(900);
    const arrived = await cameraOf(root);
    expect(arrived.z).toBeLessThan(start.z - 500);
    expect(midway.z).toBeGreaterThan(arrived.z);
    expect(insideBox(scene.freeAir, arrived)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath("flown.png") });

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await expect(root).toHaveAttribute("data-scene-mode", "live", { timeout: 45_000 });
    await hydrated(list.getByRole("button", { name: "Difference 1" }));
    expect(await cameraOf(root)).toEqual(start);
    await list.getByRole("button", { name: "Difference 1" }).click();
    // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
    await page.waitForTimeout(60);
    expect(await cameraOf(root)).toEqual(arrived);
  });

  for (const theme of ["paper"] as const) {
    test(`the button takes the camera from the window back to the whole room; with reduced motion it cuts (${theme})`, async ({
      page,
      isMobile,
    }) => {
      if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      const root = await openLive(page);
      const start = await cameraOf(root);
      const back = page.getByRole("button", { name: "Back to the whole room" });
      await expect(back).toBeVisible();
      await tapAt(page, page.getByRole("img", { name: "Room two" }), centreOf(0), isMobile);
      await expect(page.getByText(`Found 1 of ${count} differences.`)).toBeVisible();
      const list = page.getByRole("list", { name: "Found differences" });
      await list.getByRole("button", { name: "Difference 1" }).click();
      await expect.poll(async () => (await cameraOf(root)).z).toBeLessThan(start.z - 500);
      // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
      await page.waitForTimeout(800);
      const atWindow = await cameraOf(root);
      const { width } = page.viewportSize()!;
      await mkdir(SHOTS, { recursive: true });
      await page.screenshot({ path: `${SHOTS}/back-${width}-${theme}.png` });

      for (const name of ["Room one", "Room two"]) {
        const pane = (await page.getByRole("img", { name }).boundingBox())!;
        const button = (await back.boundingBox())!;
        expect(button.y + button.height <= pane.y || button.y >= pane.y + pane.height).toBe(true);
      }
      const feedback = root.locator("[data-feedback]");
      const before = await feedback.textContent();
      const live = await root.getByRole("status").textContent();
      await back.click();
      await expect.poll(() => cameraOf(root), { timeout: 3000 }).toEqual(start);
      expect(await feedback.textContent()).toBe(before);
      expect(await root.getByRole("status").textContent()).toBe(live);

      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.reload();
      await expect(root).toHaveAttribute("data-scene-mode", "live", { timeout: 45_000 });
      await hydrated(list.getByRole("button", { name: "Difference 1" }));
      await list.getByRole("button", { name: "Difference 1" }).click();
      // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
      await page.waitForTimeout(60);
      expect(await cameraOf(root)).toEqual(atWindow);
      await back.focus();
      await page.keyboard.press("Enter");
      // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
      await page.waitForTimeout(60);
      expect(await cameraOf(root)).toEqual(start);
    });
  }

  test("every camera button moves the camera as its gesture does, within the limits, and says so", async ({ page, isMobile }) => {
    if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openLive(page);
    const start = await cameraOf(root);
    const status = root.getByRole("status");
    const camera = page.getByRole("group", { name: "Camera" });
    for (const [step, { name, said }] of Object.entries(BUTTONS) as [CameraStep, (typeof BUTTONS)[CameraStep]][]) {
      const button = camera.getByRole("button", { name, exact: true });
      if (isMobile) await button.tap();
      else await button.click();
      await expect(status).toHaveText(said);
      await expectPose(root, expected(step));
      expect(insideBox(scene.freeAir, await cameraOf(root))).toBe(true);
      await camera.getByRole("button", { name: "Back to the whole room" }).click();
      await expect.poll(() => cameraOf(root), { timeout: 3000 }).toEqual(start);
    }
    // Pressed past the limits, a button stops in free air and says so.
    const zoomIn = camera.getByRole("button", { name: "Zoom in", exact: true });
    for (let i = 0; i < 40 && (await status.textContent())?.trim() !== "As far as it goes."; i++) {
      await zoomIn.click();
      // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
      await page.waitForTimeout(60);
    }
    await expect(status).toHaveText("As far as it goes.");
    expect(insideBox(scene.freeAir, await cameraOf(root))).toBe(true);
  });

  test("every camera move has a key: Shift and an arrow moves, Alt and an arrow turns, plus and minus zoom", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard on desktop");
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openLive(page);
    const start = await cameraOf(root);
    const group = page.getByRole("group", { name: "The two rooms" });
    const status = root.getByRole("status");
    for (const [key, step] of [
      ["Shift+ArrowLeft", "move-left"],
      ["Shift+ArrowRight", "move-right"],
      ["Shift+ArrowUp", "move-up"],
      ["Shift+ArrowDown", "move-down"],
      ["Alt+ArrowLeft", "turn-left"],
      ["Alt+ArrowRight", "turn-right"],
      ["Alt+ArrowUp", "turn-up"],
      ["Alt+ArrowDown", "turn-down"],
    ] as const) {
      await group.focus();
      await page.keyboard.press(key);
      await expect(status).toHaveText(BUTTONS[step].said);
      await expectPose(root, expected(step));
      await page.keyboard.press("0");
      await expect.poll(() => cameraOf(root), { timeout: 3000 }).toEqual(start);
    }
    expect(page.url()).toContain(puzzle.slug);
    await group.focus();
    await page.keyboard.press("+");
    await expect(status).toHaveText("Zoomed in.");
    await expect.poll(async () => (await cameraOf(root)).z).toBeLessThan(start.z - 100);
    await page.keyboard.press("0");
    await expect.poll(() => cameraOf(root), { timeout: 3000 }).toEqual(start);
    await page.keyboard.press("-");
    await expect(status).toHaveText("Zoomed out.");
    await expect.poll(async () => (await cameraOf(root)).z).toBeGreaterThan(start.z + 100);
  });

  test("the keyboard alone reaches and runs every camera button; with reduced motion each move cuts", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard on desktop");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const root = await openLive(page);
    const start = await cameraOf(root);
    const status = root.getByRole("status");
    await page.getByRole("group", { name: "The two rooms" }).focus();
    const names = [...ORDER.map((step) => BUTTONS[step].name), "Back to the whole room"];
    let model = OPENING;
    for (const [i, name] of names.entries()) {
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus")).toHaveAccessibleName(name);
      await page.keyboard.press(i % 2 ? "Space" : "Enter");
      // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
      await page.waitForTimeout(60);
      const step = ORDER[i];
      if (!step) {
        expect(await cameraOf(root)).toEqual(start);
        await expect(status).toHaveText(BUTTONS[ORDER.at(-1)!].said);
        continue;
      }
      await expect(status).toHaveText(BUTTONS[step].said);
      model = clampCamera(scene, model, cameraSteps[step](scene, model));
      const pose = await cameraOf(root);
      const want = poseOf(scene, model).position;
      for (const axis of ["x", "y", "z"] as const) expect(Math.abs(pose[axis] - want[axis])).toBeLessThan(3);
    }
  });

  for (const theme of ["paper"] as const) {
    test(`the hint shows the controls for the input in use, and nothing covers a pane or a note (${theme})`, async ({ page, isMobile }) => {
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      await mkdir(HINT_SHOTS, { recursive: true });
      const sizes = isMobile ? [390, 360] : [1440, 1024];
      for (const width of sizes) {
        await page.setViewportSize({ width, height: isMobile ? 844 : 900 });
        const root = await openLive(page);
        const hint = page.locator(`[data-controls-hint=${isMobile ? "touch" : "mouse"}]`);
        await expect(hint).toBeVisible();
        if (isMobile) await expect(hint.locator("ul").getByText("Two fingers")).toBeVisible();
        else await expect(hint.getByText("Right-drag")).toBeVisible();
        await page.screenshot({ path: `${HINT_SHOTS}/arrival-${width}-${theme}.png` });
        await tapAt(page, page.getByRole("img", { name: "Room two" }), centreOf(3), isMobile);
        await expect(page.getByText(`Found 1 of ${count} differences.`)).toBeVisible();
        const boxes = [
          await page.getByRole("img", { name: "Room one" }).boundingBox(),
          await page.getByRole("img", { name: "Room two" }).boundingBox(),
          await root.getByRole("status").boundingBox(),
        ];
        for (const control of [hint, page.getByRole("group", { name: "Camera" })]) {
          const box = (await control.boundingBox())!;
          for (const other of boxes) {
            const o = other!;
            const apart =
              box.x + box.width <= o.x || o.x + o.width <= box.x || box.y + box.height <= o.y || o.y + o.height <= box.y;
            expect(apart, `${width}px: a control overlaps a pane or the notes`).toBe(true);
          }
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        await page.screenshot({ path: `${HINT_SHOTS}/buttons-${width}-${theme}.png` });
        await expect(root).toHaveAttribute("data-scene-mode", "live");
      }
    });
  }

  test("screen readers hear the whole of the controls, orbit included, and axe finds nothing serious", async ({ page }) => {
    await openLive(page);
    const description = page.getByText(/^Drag to move the view, right-drag, Alt-drag or swipe with two fingers to turn it/);
    await expect(description).toHaveText(/Alt and an arrow key turns it/);
    await expect(description).toHaveText(/Camera buttons under the rooms move, turn and zoom/);
    for (const hint of await page.locator("[data-controls-hint]").all()) await expect(hint).toHaveAttribute("aria-hidden", "true");
    for (const name of [...ORDER.map((step) => BUTTONS[step].name), "Back to the whole room"]) {
      await expect(page.getByRole("group", { name: "Camera" }).getByRole("button", { name, exact: true })).toBeVisible();
    }
    for (const theme of ["paper"] as const) {
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      await page.reload();
      await expect(page.locator("main [data-scene-mode]")).toHaveAttribute("data-scene-mode", "live", { timeout: 45_000 });
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(violations.filter(({ impact }) => impact === "serious" || impact === "critical").map(({ id }) => id)).toEqual([]);
    }
  });

  test("on touch, two fingers together turn the camera, a pinch zooms and one finger pans", async ({ page, isMobile }) => {
    test.skip(!isMobile, "touch only");
    const root = await openLive(page);
    const two = page.getByRole("img", { name: "Room two" });
    await expect(two).toHaveCSS("touch-action", "none");
    const box = (await two.boundingBox())!;
    const start = await cameraOf(root);
    const { target } = scene.viewpoints[0];
    const azimuth = ({ x, z }: Position) => (Math.atan2(x - target.x, z - target.z) * 180) / Math.PI;
    const distance = ({ x, y, z }: Position) => Math.hypot(x - target.x, y - target.y, z - target.z);
    const cdp = await page.context().newCDPSession(page);
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    type Touch = { x: number; y: number; id: number };
    /** Touches from `at(0)` to `at(1)`, over twelve moves. */
    const drag = async (at: (u: number) => Touch[]) => {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
      for (let i = 1; i <= 12; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(i / 12) });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
      await page.waitForTimeout(200);
      const camera = await cameraOf(root);
      expect(insideBox(scene.freeAir, camera)).toBe(true);
      return camera;
    };
    const home = async () => {
      await page.getByRole("button", { name: "Back to the whole room" }).tap();
      await expect.poll(() => cameraOf(root), { timeout: 3000 }).toEqual(start);
    };
    const pair = (dx: number, dy: number, half = 30): Touch[] => [
      { x: middle.x - half + dx, y: middle.y + dy, id: 0 },
      { x: middle.x + half + dx, y: middle.y + dy, id: 1 },
    ];

    const turned = await drag((u) => pair(70 * u, 0));
    expect(azimuth(turned)).toBeLessThan(azimuth(start) - 5);
    expect(Math.abs(distance(turned) - distance(start))).toBeLessThan(3);
    await home();

    const tilted = await drag((u) => pair(0, 40 * u));
    expect(tilted.y).toBeGreaterThan(start.y + 50);
    expect(Math.abs(distance(tilted) - distance(start))).toBeLessThan(3);
    await home();

    const zoomed = await drag((u) => pair(0, 0, 20 + 90 * u));
    expect(distance(zoomed)).toBeLessThan(distance(start) - 200);
    expect(Math.abs(azimuth(zoomed) - azimuth(start))).toBeLessThan(0.5);
    await home();

    const panned = await drag((u) => [{ x: middle.x + 60 * u, y: middle.y + 50 * u, id: 0 }]);
    expect(panned.x).toBeLessThan(start.x - 100);
    expect(panned.y).toBeGreaterThan(start.y + 50);
    // Across and up the view, and not along it.
    const along = (["x", "y", "z"] as const).map((axis) => (panned[axis] - start[axis]) * opening.forward[axis]);
    expect(Math.abs(along[0] + along[1] + along[2])).toBeLessThan(3);
    await expect(page.getByText(`Found 0 of ${count} differences.`)).toBeVisible();
  });

  for (const [width, height, phone] of [[1280, 800, false], [360, 780, true]] as const) {
    for (const theme of ["paper"] as const) {
      test(`the whole game fits one screen, from arrival to the last difference (${width}x${height}, ${theme})`, async ({ page, isMobile }) => {
        test.skip(isMobile !== phone, "a phone's sizes on a phone, a desktop's on a desktop");
        test.setTimeout(90_000);
        await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
        await mkdir(SHOTS, { recursive: true });
        await page.setViewportSize({ width, height });
        const root = await openLive(page);
        const one = page.getByRole("img", { name: "Room one" });
        const two = page.getByRole("img", { name: "Room two" });
        const feedback = root.locator("[data-feedback]");
        const back = page.getByRole("button", { name: "Back to the whole room" });
        await expect(back).toBeEnabled();
        const panes = [(await one.boundingBox())!, (await two.boundingBox())!];

        const onOneScreen = async (state: string) => {
          const page_ = await page.evaluate(() => {
            const region = document.querySelector("[data-scene-mode]")!.closest("[role=region]");
            return {
              tall: document.scrollingElement!.scrollHeight,
              over: region ? region.scrollHeight - region.clientHeight : 0,
            };
          });
          await page.screenshot({ path: `${SHOTS}/${width}x${height}-${theme}-${state}-h${page_.tall}.png` });
          expect(page_.tall, `${width} ${state}`).toBeLessThanOrEqual(height);
          expect(page_.over, `${width} ${state}: the solver scrolls inside`).toBeLessThanOrEqual(0);
          // Nothing has moved the panes.
          expect([await one.boundingBox(), await two.boundingBox()]).toEqual(panes);
          for (const name of ["Check", "Reset"]) {
            const button = (await page.getByRole("button", { name, exact: true }).boundingBox())!;
            const title = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
            expect(button.y).toBeGreaterThanOrEqual(0);
            expect(button.x + button.width).toBeLessThanOrEqual(width);
            expect(button.y + button.height).toBeLessThanOrEqual(Math.min(panes[0].y, panes[1].y));
            expect(button.x).toBeGreaterThanOrEqual(title.x + title.width);
            expect(button.y).toBeLessThan(title.y + title.height);
          }
          const camera = (await page.getByRole("group", { name: "Camera" }).boundingBox())!;
          expect(camera.x).toBeGreaterThanOrEqual(0);
          expect(camera.y).toBeGreaterThanOrEqual(panes[0].y + panes[0].height);
          expect(camera.y + camera.height).toBeLessThanOrEqual(height);
          if (!isMobile) expect(camera.x + camera.width).toBeLessThanOrEqual(panes[0].x + panes[0].width);
          const notes = (await feedback.boundingBox())!;
          expect(notes.y + notes.height).toBeLessThanOrEqual(height);
        };

        await onOneScreen("arrival");
        // Every message lands in the one feedback line: the page has one status, and it is there.
        await expect(page.locator("section[data-solve-mode] [role=status]")).toHaveCount(1);
        await page.getByRole("button", { name: "Check", exact: true }).click();
        await expect(feedback.getByRole("status")).toHaveText(`Not finished: ${count} differences still to find.`);
        // The last find checks itself: hold that check back, so the seventh is seen before the solve.
        let last = false;
        await page.route("**/puzzles/**", async (route) => {
          if (last && route.request().method() === "POST" && route.request().postData()?.includes('"rays"')) await new Promise((done) => setTimeout(done, 6000));
          await route.continue();
        });
        for (let i = 0; i < count; i++) {
          last = i === count - 1;
          await tapAt(page, i % 2 ? one : two, centreOf(i), isMobile);
          await expect(page.getByText(`Found ${i + 1} of ${count} differences.`)).toBeVisible();
          await expect(feedback.getByRole("status")).toContainText(content.differences[i].note);
          if (i === 3) await onOneScreen("four");
        }
        await expect(page.getByTestId("solved-footer")).toHaveCount(0);
        await onOneScreen("seven");
        if (!isMobile) {
          const list = page.getByRole("list", { name: "Found differences" });
          await list.getByRole("button").first().focus();
          for (const [i, { note }] of content.differences.entries()) {
            await expect(page.locator(":focus")).toHaveAccessibleName(`Difference ${i + 1}: ${note}`);
            await page.keyboard.press("Enter");
            await expect(feedback.getByRole("status")).toContainText(note);
            await page.keyboard.press("Tab");
          }
        }
        await expect(page.getByText(/Solved in/)).toBeVisible({ timeout: 15_000 });
        // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
        await page.waitForTimeout(1200);
        await page.screenshot({ path: `${SHOTS}/${width}x${height}-${theme}-solved.png` });
        await expect(page.getByTestId("solved-footer")).toBeInViewport();
      });
    }
  }

  for (const [width, height, phone] of [[800, 700, false], [667, 375, true]] as const) {
    test(`a small window, a phone held sideways and a tablet fit one screen too (${width}x${height}${phone ? ", touch" : ""})`, async ({ page, isMobile }) => {
      test.skip(isMobile !== phone, "a touch screen's sizes on a phone, a mouse's on a desktop");
      await page.setViewportSize({ width, height });
      const root = await openLive(page);
      const panes = [page.getByRole("img", { name: "Room one" }), page.getByRole("img", { name: "Room two" })];
      const fits = async () => {
        expect(await page.evaluate(() => document.scrollingElement!.scrollHeight)).toBeLessThanOrEqual(height);
        for (const box of [...(await Promise.all(panes.map((pane) => pane.boundingBox()))), await root.locator("[data-feedback]").boundingBox()]) {
          expect(box!.y).toBeGreaterThanOrEqual(0);
          expect(box!.x).toBeGreaterThanOrEqual(0);
          expect(box!.y + box!.height).toBeLessThanOrEqual(height);
          expect(box!.x + box!.width).toBeLessThanOrEqual(width);
        }
      };
      await fits();
      const before = await panes[0].boundingBox();
      await tapAt(page, panes[1], centreOf(0), isMobile);
      await expect(page.getByText(`Found 1 of ${count} differences.`)).toBeVisible();
      await fits();
      expect(await panes[0].boundingBox()).toEqual(before);
      if (phone) await expect(panes[0]).toHaveCSS("touch-action", "none");
    });
  }

  test("a camera move leaves the note being read where it is; after the solve nothing more can be tried", async ({ page, isMobile }) => {
    if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openLive(page);
    const status = root.getByRole("status");
    const two = page.getByRole("img", { name: "Room two" });
    for (let i = 0; i < count; i++) {
      await tapAt(page, two, centreOf(i), isMobile);
      await expect(status).toContainText(content.differences[i].note);
      if (i > 0) continue;
      await page.getByRole("button", { name: "Move left" }).click();
      await expect(status).toContainText("Moved left.");
      await expect(status.getByText("Moved left.")).toHaveClass("sr-only");
      await expect(status).toContainText(content.differences[0].note);
      await page.getByRole("button", { name: "Back to the whole room" }).click();
      // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
      await page.waitForTimeout(1000);
    }
    await expect(page.getByText(/Solved in/)).toBeVisible();
    for (const name of ["Check", "Reset"]) await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
    const posts: string[] = [];
    page.on("request", (request) => request.method() === "POST" && posts.push(request.postData() ?? ""));
    const said = await status.textContent();
    await tapAt(page, two, { x: 0.5, y: 0.04 }, isMobile);
    await page.getByRole("group", { name: "The two rooms" }).focus();
    await page.keyboard.press("Enter");
    // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
    await page.waitForTimeout(800);
    expect(posts.filter((body) => body.includes(`"direction"`) || body.includes(`"rays"`))).toEqual([]);
    expect(await status.textContent()).toBe(said);
    await page.getByRole("list", { name: "Found differences" }).getByRole("button", { name: "Difference 1:" }).click();
    await expect(status).toContainText(content.differences[0].note);
  });

  test("no lead-in stands above the back link here", async ({ page }) => {
    await openPuzzle(page, puzzle);
    await expect(page.locator("[data-trail-lead-in]")).toHaveCount(0);
  });

  test("other trail steps keep their lead-ins", async ({ page }) => {
    const other = "/puzzles/acrostic/the-guest-register";
    test.skip((await page.request.get(other)).status() === 404, "step 1 is not released here");
    await page.goto(other);
    await expect(page.locator("[data-trail-lead-in]")).toBeVisible();
  });

  test("the camera stays in free air through a storm of moves", async ({ page, isMobile }) => {
    test.skip(isMobile, "wheel and mouse on desktop");
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openLive(page);
    const box = (await page.getByRole("img", { name: "Room one" }).boundingBox())!;
    for (let i = 0; i < 12; i++) {
      await page.mouse.move(box.x + box.width * ((i * 37) % 100) / 100, box.y + box.height * ((i * 61) % 100) / 100);
      await page.mouse.wheel(0, i % 3 === 0 ? 900 : -1500);
      await page.mouse.down({ button: i % 4 === 0 ? "right" : "left" });
      await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.9, { steps: 4 });
      await page.mouse.up({ button: i % 4 === 0 ? "right" : "left" });
      expect(insideBox(scene.freeAir, await cameraOf(root))).toBe(true);
    }
  });
});

/** A generated room (T334), its plan sent in the payload: played to the end with WebGL and without. */
test.describe("a generated room", () => {
  const generated = scenes[dining.sceneKey];
  const [opening] = generated.viewpoints;
  const total = dining.differences.length;
  const room = { typeKey: "scene-difference", slug: diningMeta.slug };

  /** Finds every difference, in both rooms by turns and each from the view `from` gives, and reads each note once it is found and not before. */
  async function playThrough(page: Page, isMobile: boolean, from: (region: Box) => Promise<Viewpoint> | Viewpoint) {
    const root = page.locator("main [data-scene-mode]");
    const panes = [page.getByRole("img", { name: "Room one" }), page.getByRole("img", { name: "Room two" })];
    for (const [i, { region, note }] of dining.differences.entries()) {
      const rect = projectBox(generated, poseOfView(await from(region)), region)!;
      await expect(page.getByText(note)).toHaveCount(0);
      await tapAt(page, panes[i % 2], { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }, isMobile);
      if (i < total - 1) await expect(page.getByText(`Found ${i + 1} of ${total} differences.`)).toBeVisible();
      await expect(root.getByRole("status")).toContainText(note);
    }
    await expect(page.getByText(/Solved in/)).toBeVisible();
  }

  test("is solved live, and flies to what was found", { tag: "@visual" }, async ({ page, isMobile }) => {
    if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
    await openPuzzle(page, room);
    const root = page.locator("main [data-scene-mode]");
    await expect(root).toHaveAttribute("data-scene-mode", "live", { timeout: 45_000 });
    await hydrated(page.getByRole("img", { name: "Room one" }));
    const start = await cameraOf(root);
    expect(start.x).toBeCloseTo(opening.position.x, -1);
    const canvas = page.locator("canvas");
    expect(Number(await canvas.getAttribute("data-triangles"))).toBeLessThanOrEqual(250_000);
    expect(Number(await canvas.getAttribute("data-calls"))).toBeLessThanOrEqual(600);
    await playThrough(page, isMobile, () => opening);
    await page.getByRole("list", { name: "Found differences" }).getByRole("button", { name: "Difference 1:" }).click();
    await expect.poll(async () => (await cameraOf(root)).z, { timeout: 5000 }).toBeLessThan(start.z - 500);
    expect(insideBox(generated.freeAir, await cameraOf(root))).toBe(true);
  });

  test("is solved without WebGL, from its renders", async ({ page, isMobile }) => {
    await withoutWebGL(page);
    await openPuzzle(page, room);
    await hydrated(page.getByRole("img", { name: "Room one" }));
    await expect(page.locator("main [data-scene-mode]")).toHaveAttribute("data-scene-mode", "static");
    for (const { key, label } of generated.viewpoints.toReversed()) {
      await page.getByRole("radio", { name: label }).click();
      const drawn = page.getByRole("img", { name: "Room one" }).locator(`img[src*="/${dining.sceneKey}/${key}-"]:visible`);
      await expect(drawn).toHaveCount(1);
      await expect.poll(() => drawn.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    }
    // Each from the view that makes it a tap wide, as a player on a phone has to.
    await playThrough(page, isMobile, async (region) => {
      const view = tapView(generated, region);
      await page.getByRole("radio", { name: view.label }).click();
      return view;
    });
  });

  test("shows no region and no note in the page before its difference is found", async ({ page }) => {
    await openPuzzle(page, room);
    const html = await page.content();
    expect(html).toContain("place-setting");
    for (const { note, region } of dining.differences) {
      expect(html).not.toContain(note);
      expect(html).not.toContain(JSON.stringify(region).replaceAll('"', '\\"'));
    }
  });
});

/** A modelled room and a generated one. The generated one is open whatever the day, so no date starts its test: the dearest of the eight, The Morning Room, is a twelfth dearer to draw. */
const HEAVY = [
  { name: "Room 12", slug: meta.slug, content, fly: 1 },
  { name: "The Dining Room", slug: diningMeta.slug, content: dining, fly: 0 },
];

/** A room's budget on a throttled phone with a hardware GPU (`mobile-perf`): triangles, draw calls and frame pace. */
test.describe("a room on a throttled phone", () => {
  for (const { name, slug, content, fly } of HEAVY) test(`flies across ${name} within a phone's frame budget`, { tag: "@perf" }, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "CPU throttling is Chromium's");
    test.setTimeout(120_000);
    const heavy = scenes[content.sceneKey];
    const count = content.differences.length;
    test.skip((await page.request.get(`/puzzles/scene-difference/${slug}`)).status() === 404, `${name} is not published here`);
    await page.goto("/");
    const renderer = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "none";
    });
    test.skip(/swiftshader|llvmpipe|software|none/i.test(renderer), `needs a hardware GPU, got ${renderer}`);
    await openPuzzle(page, { typeKey: "scene-difference", slug });
    await expect(page.locator("main [data-scene-mode]")).toHaveAttribute("data-scene-mode", "live", { timeout: 45_000 });
    await hydrated(page.getByRole("img", { name: "Room one" }));
    const one = page.getByRole("img", { name: "Room one" });
    const box = (await one.boundingBox())!;
    const rect = projectBox(heavy, poseOfView(heavy.viewpoints[0]), content.differences[fly].region)!;
    await one.tap({ position: { x: (rect.x + rect.width / 2) * box.width, y: (rect.y + rect.height / 2) * box.height } });
    await expect(page.getByText(`Found 1 of ${count} differences.`)).toBeVisible();
    // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
    await page.waitForTimeout(300);
    const canvas = page.locator("canvas");
    const stats = { triangles: Number(await canvas.getAttribute("data-triangles")), calls: Number(await canvas.getAttribute("data-calls")) };
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const deltas: number[] = [];
    const list = page.getByRole("list", { name: "Found differences" });
    for (let round = 0; round < 3; round++) {
      await page.evaluate(() => {
        const record = window as unknown as { __deltas: number[]; __measuring: boolean };
        record.__deltas = [];
        record.__measuring = true;
        let last = performance.now();
        const tick = (now: number) => {
          if (!record.__measuring) return;
          record.__deltas.push(now - last);
          last = now;
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      await list.getByRole("button", { name: "Difference 1" }).tap();
      // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
      await page.waitForTimeout(750);
      deltas.push(
        ...(await page.evaluate(() => {
          const record = window as unknown as { __deltas: number[]; __measuring: boolean };
          record.__measuring = false;
          return record.__deltas.slice(2);
        })),
      );
      await page.getByRole("group", { name: "The two rooms" }).focus();
      await page.keyboard.press("0");
      // Time is what is tested: the camera eases to where it is going, and a move too far would show by then.
      await page.waitForTimeout(900);
    }
    const sorted = [...deltas].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const dropped = deltas.filter((delta) => delta > 25).length / deltas.length;
    console.log(
      `${renderer}: ${stats.triangles} triangles, ${stats.calls} draw calls a frame; fly median ${median.toFixed(1)} ms, worst ${sorted.at(-1)!.toFixed(1)} ms, ${Math.round(dropped * 100)} % over 25 ms`,
    );
    expect(stats.triangles).toBeLessThanOrEqual(250_000);
    expect(stats.calls).toBeLessThanOrEqual(600);
    expect(median).toBeLessThanOrEqual(20);
    expect(dropped).toBeLessThanOrEqual(0.1);
  });
});
