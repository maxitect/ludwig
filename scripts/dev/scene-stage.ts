import { type Browser, chromium, type Page } from "@playwright/test";
import type { Plan } from "../../src/puzzles/scene-difference/schema";
import { RENDER_WIDTH } from "../../src/puzzles/scene-difference/scenes/render-size";
import type { Theme, Version } from "../../src/puzzles/scene-difference/scenes";

/**
 * Draws rooms from their plans on the dev-only route, one page a theme, without reloading between shots. Drawn in
 * software by default, as `pnpm scenes:render` draws, so the same plan gives the same bytes; `gpu` draws on the Mac's
 * own GPU, ten times faster and a few line pixels different, for counting yields.
 */
export async function openStage(base: string, { themes = ["paper", "ink"], gpu = false }: { themes?: readonly Theme[]; gpu?: boolean } = {}) {
  const browser: Browser = await chromium.launch({ args: gpu ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : [] });
  const pages = new Map<Theme, Page>();
  for (const theme of themes) {
    const page = await browser.newPage({ viewport: { width: RENDER_WIDTH, height: 768 }, deviceScaleFactor: 1 });
    page.on("pageerror", (error) => console.error(`${theme}: ${error.message}`));
    await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    await page.goto(`${base}/dev/scene-difference`);
    await page.locator('html[data-scene-stage="ready"]').waitFor({ timeout: 60_000 });
    pages.set(theme, page);
  }
  let id = 0;
  return {
    /** One viewpoint of a plan's room as a PNG. */
    async shoot(plan: Plan, viewpoint: string, theme: Theme, version: Version) {
      const page = pages.get(theme)!;
      id += 1;
      await page.evaluate((detail) => window.dispatchEvent(new CustomEvent("scene-shot", { detail })), {
        id,
        scene: plan,
        viewpoint,
        altered: version === "altered",
      });
      const canvas = page.locator(`canvas[data-shot="${id}"]`);
      await canvas.waitFor({ timeout: 60_000 });
      const url = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL("image/png"));
      return Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
    },
    close: () => browser.close(),
  };
}
