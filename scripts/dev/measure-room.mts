import { chromium } from "@playwright/test";
import type { Plan, Scene } from "../../src/puzzles/scene-difference/schema";

/** Sums each frame's calls and triangles, and keeps the dearest. A string, as the script runner's own helpers are not on the page. */
const COUNTER = `
  let frame = { triangles: 0, calls: 0 };
  window.__most = frame;
  const proto = WebGL2RenderingContext.prototype;
  for (const [name, at] of [["drawArrays", 2], ["drawElements", 1]]) {
    const draw = proto[name];
    proto[name] = function (...args) {
      frame.calls += 1;
      if (args[0] === 4) frame.triangles += args[at] / 3;
      return draw.apply(this, args);
    };
  }
  const request = window.requestAnimationFrame.bind(window);
  let last = 0;
  window.requestAnimationFrame = (callback) => request((now) => {
    if (now !== last) {
      if (frame.triangles > window.__most.triangles) window.__most = frame;
      frame = { triangles: 0, calls: 0 };
      last = now;
    }
    callback(now);
  });
`;

/**
 * Counts what one room costs to draw, at the WebGL calls on the dev-only route: the triangles and the draw calls of its
 * dearest frame from the opening view, its shadow pass included, in each version. The ceilings for a room alone are
 * 60,000 triangles and 150 calls (`docs/research/three-js-set-pieces.md`).
 */
export async function openMeter(base: string) {
  const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 });
  await page.addInitScript({ content: COUNTER });
  await page.goto(`${base}/dev/scene-difference`);
  await page.locator('html[data-scene-stage="ready"]').waitFor({ timeout: 60_000 });
  let id = 0;
  return {
    async measure(plan: Plan, viewpoint: Scene["viewpoints"][number]["key"], altered: boolean) {
      id += 1;
      await page.evaluate((detail) => window.dispatchEvent(new CustomEvent("scene-shot", { detail })), { id, scene: plan, viewpoint, altered });
      await page.locator(`canvas[data-shot="${id}"]`).waitFor({ timeout: 60_000 });
      // The frames that brought the new room in may have drawn some of the last one: count only settled ones.
      await page.evaluate("window.__most = { triangles: 0, calls: 0 }");
      await page.waitForTimeout(300);
      return page.evaluate(() => (window as unknown as { __most: { triangles: number; calls: number } }).__most);
    },
    close: () => browser.close(),
  };
}
