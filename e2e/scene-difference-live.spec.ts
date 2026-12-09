import { expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { content, meta } from "../content/scene-difference/room-12-3d";
import { clampCamera, frameRegion, insideBox, OPENING, poseOf, poseOfView, projectBox } from "../src/puzzles/scene-difference/derive";
import { scenes } from "../src/puzzles/scene-difference/scenes";
import { hydrated, openPuzzle } from "./helpers/solve";

const puzzle = { typeKey: "scene-difference", slug: meta.slug };
const scene = scenes[content.sceneKey];
const opening = poseOfView(scene.viewpoints[0]);
const count = content.differences.length;
const SHOTS = ".verification/T257/live";
/** The two differences that carry step 3's fact: the window and the fire. */
const FACTS = [0, 1];

/** A hardware GPU (ANGLE on Metal on a Mac), as the Desk's specs: the `@perf` pace means nothing on software GL. */
test.use({ launchOptions: { args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } });

type Position = { x: number; y: number; z: number };

/**
 * The type's live mode, on Room 12 (T245): the greybox room is a draft no player sees. Room 12 opens with step 3, so
 * these run only where the trail is released (seed with `TRAIL_AIR_DATE` in the past).
 */
test.beforeEach(async ({ page }) => {
  test.skip(
    (await page.request.get(`/puzzles/${puzzle.typeKey}/${puzzle.slug}`)).status() === 404,
    "step 3 is not released here (seed with TRAIL_AIR_DATE in the past)",
  );
});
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
  const root = page.locator("[data-scene-mode]");
  await expect(root).toHaveAttribute("data-scene-mode", "live", { timeout: 45_000 });
  await hydrated(page.getByRole("img", { name: "Room one" }));
  return root;
}

/** The scene-interaction specs wait for WebGL to draw, so they are @visual: local only, never in CI (T222). */
test.describe("spot the difference in 3D, live", { tag: "@visual" }, () => {
  for (const theme of ["paper", "ink"] as const) {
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
        await expect(list.getByText(content.differences[i].note)).toBeVisible();
        if (!FACTS.includes(i)) continue;
        await list.getByRole("button", { name: `Difference ${i + 1}` }).click();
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
        await list.getByText(content.differences[i].note).scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${SHOTS}/${size}-${theme}-found-${i === 0 ? "window" : "fire"}.png`, fullPage: isMobile });
        await page.getByRole("group", { name: "The two rooms" }).focus();
        await page.keyboard.press("0");
        await expect.poll(async () => (await cameraOf(root)).z, { timeout: 3000 }).toBeCloseTo(start.z, -1);
        await page.waitForTimeout(800);
      }
      await expect(page.getByText(/Solved in/)).toBeVisible();
      await page.screenshot({ path: `${SHOTS}/${size}-${theme}-solved.png`, fullPage: isMobile });
      testInfo.annotations.push({ type: "shots", description: SHOTS });
    });
  }
  for (const theme of ["paper", "ink"] as const) {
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
    await page.waitForTimeout(500);
    await expect(page.getByText(`Found 0 of ${count} differences.`)).toBeVisible();

    const group = page.getByRole("group", { name: "The two rooms" });
    await group.focus();
    await page.keyboard.press("0");
    await expect.poll(async () => (await cameraOf(root)).x, { timeout: 3000 }).toBeCloseTo(start.x, -1);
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
    await expect(root.getByRole("status")).toHaveText("Back to the whole room.");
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
    await expect(list.getByText(content.differences[1].note)).toBeVisible();

    await list.getByRole("button", { name: "Difference 1" }).click();
    await page.waitForTimeout(100);
    const midway = await cameraOf(root);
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
    await page.waitForTimeout(60);
    expect(await cameraOf(root)).toEqual(arrived);
  });

  for (const theme of ["paper", "ink"] as const) {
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
      await page.waitForTimeout(800);
      const atWindow = await cameraOf(root);
      const { width } = page.viewportSize()!;
      await back.evaluate((node) => node.scrollIntoView({ block: "center" }));
      await page.screenshot({ path: `.verification/T246/back-${width}-${theme}.png` });

      for (const name of ["Room one", "Room two"]) {
        const pane = (await page.getByRole("img", { name }).boundingBox())!;
        const button = (await back.boundingBox())!;
        expect(button.y + button.height <= pane.y || button.y >= pane.y + pane.height).toBe(true);
      }
      await back.click();
      await expect(root.getByRole("status")).toHaveText("Back to the whole room.");
      await expect.poll(() => cameraOf(root), { timeout: 3000 }).toEqual(start);

      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.reload();
      await expect(root).toHaveAttribute("data-scene-mode", "live", { timeout: 45_000 });
      await hydrated(list.getByRole("button", { name: "Difference 1" }));
      await list.getByRole("button", { name: "Difference 1" }).click();
      await page.waitForTimeout(60);
      expect(await cameraOf(root)).toEqual(atWindow);
      await back.focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(60);
      expect(await cameraOf(root)).toEqual(start);
    });
  }

  test("a pinch zooms and a one-finger drag at the opening zoom leaves the page to scroll", async ({ page, isMobile }) => {
    test.skip(!isMobile, "touch only");
    const root = await openLive(page);
    const two = page.getByRole("img", { name: "Room two" });
    await expect(two).toHaveCSS("touch-action", "pan-y");
    const box = (await two.boundingBox())!;
    const start = await cameraOf(root);
    const cdp = await page.context().newCDPSession(page);
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const points = (spread: number) => [
      { x: cx - spread, y: cy, id: 0 },
      { x: cx + spread, y: cy, id: 1 },
    ];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points(20) });
    for (let spread = 30; spread <= 120; spread += 10) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: points(spread) });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(async () => (await cameraOf(root)).z).toBeLessThan(start.z - 200);
    await expect(page.getByText(`Found 0 of ${count} differences.`)).toBeVisible();
    await expect(two).toHaveCSS("touch-action", "none");
    expect(insideBox(scene.freeAir, await cameraOf(root))).toBe(true);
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

/** Room 12's budget on a throttled phone with a hardware GPU (`mobile-perf`): triangles, draw calls and frame pace. */
test.describe("Room 12 on a throttled phone", () => {
  test("flies to the fire within a phone's frame budget", { tag: "@perf" }, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "CPU throttling is Chromium's");
    test.setTimeout(120_000);
    await page.goto("/");
    const renderer = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "none";
    });
    test.skip(/swiftshader|llvmpipe|software|none/i.test(renderer), `needs a hardware GPU, got ${renderer}`);
    await openLive(page);
    const one = page.getByRole("img", { name: "Room one" });
    const box = (await one.boundingBox())!;
    const fire = centreOf(1);
    await one.tap({ position: { x: fire.x * box.width, y: fire.y * box.height } });
    await expect(page.getByText(`Found 1 of ${count} differences.`)).toBeVisible();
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
