import { writeFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { databaseAvailable, saveSudokuAttemptsFor, seedAttemptsFor } from "./helpers/db";

/**
 * The easel's Previous and Next board arrows hold still through a press and a turn (T288), and first appear where they
 * rest (T291): sampled every animation frame, neither moves more than 4px from where it rests, which leaves the house's
 * 3px press offset. The `mobile` project presses by touch and the `desktop` one by mouse, both at portrait sizes. They
 * wait for the scene to draw, so they are `@visual`: local only, never in CI (T222).
 */

const SIZES = [
  [390, 844],
  [412, 915],
  [768, 1024],
] as const;
const ARROWS = ["Previous board", "Next board"] as const;
/** Furthest an arrow may stray from rest on either axis: the 3px press offset and a pixel of rounding. */
const STRAY_PX = 4;
const HOLD_MS = 250;
/** How long the sampler runs on once the turned board's anchors are back. */
const AFTER_MS = 500;

type Box = { x: number; y: number };
type Sample = { t: number; boxes: (Box | null)[] };
type Sampler = { __arrowSamples?: Sample[]; __arrowSampling?: boolean };

const hero = (page: Page) => page.locator("[data-board-scene]");

/** Records each arrow's box every animation frame until `stopSampling`. */
function startSampling(page: Page) {
  return page.evaluate((labels) => {
    const kept = window as unknown as Sampler;
    const samples: Sample[] = [];
    const start = performance.now();
    kept.__arrowSamples = samples;
    kept.__arrowSampling = true;
    const tick = () => {
      samples.push({
        t: Math.round(performance.now() - start),
        boxes: labels.map((label) => {
          const rect = document.querySelector(`button[aria-label="${label}"]`)?.getBoundingClientRect();
          return rect ? { x: rect.x, y: rect.y } : null;
        }),
      });
      if (kept.__arrowSampling) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, ARROWS);
}

/** Records each arrow's box every animation frame from the page's first frame, so its first draw is seen (T291). */
function sampleFromLoad(page: Page) {
  return page.addInitScript((labels) => {
    const samples: Sample[] = [];
    (window as unknown as { __firstDraw?: Sample[] }).__firstDraw = samples;
    const tick = () => {
      samples.push({
        t: Math.round(performance.now()),
        boxes: labels.map((label) => {
          const rect = document.querySelector(`button[aria-label="${label}"]`)?.getBoundingClientRect();
          return rect ? { x: rect.x, y: rect.y } : null;
        }),
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, ARROWS);
}

function stopSampling(page: Page) {
  return page.evaluate(() => {
    const kept = window as unknown as Sampler;
    kept.__arrowSampling = false;
    return kept.__arrowSamples ?? [];
  });
}

async function press(page: Page, label: (typeof ARROWS)[number], by: "touch" | "mouse") {
  const box = (await page.getByRole("button", { name: label, exact: true }).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (by === "mouse") {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.waitForTimeout(HOLD_MS);
    await page.mouse.up();
    return;
  }
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await page.waitForTimeout(HOLD_MS);
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await client.detach();
}

/** The furthest each arrow strays from its first sampled place, with the frame it happens at. */
function strays(samples: Sample[]) {
  return ARROWS.map((label, index) => {
    const rest = samples[0].boxes[index];
    let worst = { px: rest ? 0 : Infinity, t: 0, at: rest };
    for (const { t, boxes } of samples) {
      const box = boxes[index];
      const px = rest && box ? Math.max(Math.abs(box.x - rest.x), Math.abs(box.y - rest.y)) : Infinity;
      if (px > worst.px) worst = { px, t, at: box };
    }
    return { label, rest, worst };
  });
}

test("the board arrows hold still through a press and a turn, at every portrait size", { tag: "@visual" }, async ({ page, isMobile }, testInfo) => {
  test.skip(!databaseAvailable, "seeds seven puzzles in progress into the local database");
  test.slow();
  const by = isMobile ? "touch" : "mouse";
  const email = uniqueEmail("board-arrows");
  await signUp(page, email);
  await seedAttemptsFor(email, "sudoku", Array.from({ length: 7 }, () => ({ startedDaysAgo: 1 })));
  await saveSudokuAttemptsFor(email);
  const report: string[] = [];
  const frames: Record<string, Sample[]> = {};
  await sampleFromLoad(page);
  for (const [width, height] of SIZES) {
    const size = `${width}x${height}`;
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(hero(page)).toHaveAttribute("data-board-scene", "webgl", { timeout: 45_000 });
    await expect(page.getByText("Board 1 of 2", { exact: true })).toBeVisible();
    await expect(hero(page)).toHaveAttribute("data-anchors", /board-left:/);
    await page.waitForTimeout(AFTER_MS);
    const drawn = (await page.evaluate(() => (window as unknown as { __firstDraw?: Sample[] }).__firstDraw ?? [])).filter((sample) => sample.boxes.every(Boolean));
    expect(drawn.length, `${size} the arrows are drawn`).toBeGreaterThan(0);
    for (const { label: arrow, rest, worst } of strays(drawn)) {
      const line = `${size} first draw: ${arrow} first at ${rest?.x.toFixed(1)},${rest?.y.toFixed(1)}, worst ${worst.px.toFixed(1)}px at ${worst.t}ms (${drawn.length} frames)`;
      report.push(line);
      expect.soft(worst.px, line).toBeLessThanOrEqual(STRAY_PX);
    }
    for (const [label, to] of [["Next board", "Board 2 of 2"], ["Previous board", "Board 1 of 2"]] as const) {
      await startSampling(page);
      await press(page, label, by);
      await expect.soft(page.getByText(to, { exact: true }), `${size} ${by} ${label} turns the board`).toBeVisible();
      await expect(hero(page)).toHaveAttribute("data-anchors", /board-left:/);
      await page.waitForTimeout(AFTER_MS);
      const samples = await stopSampling(page);
      frames[`${size} ${by} ${label}`] = samples;
      for (const { label: arrow, rest, worst } of strays(samples)) {
        const line = `${size} ${by} ${label}: ${arrow} rest ${rest?.x.toFixed(1)},${rest?.y.toFixed(1)}, worst ${worst.px.toFixed(1)}px at ${worst.t}ms (${samples.length} frames)`;
        report.push(line);
        expect.soft(worst.px, line).toBeLessThanOrEqual(STRAY_PX);
      }
    }
  }
  console.log(report.join("\n"));
  await testInfo.attach("strays", { body: report.join("\n"), contentType: "text/plain" });
  const framesPath = testInfo.outputPath("frames.json");
  writeFileSync(framesPath, JSON.stringify(frames));
  await testInfo.attach("frames", { path: framesPath, contentType: "application/json" });
});
