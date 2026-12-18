import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { POSTER } from "../../src/config/scene-poster";

/**
 * Renders the Desk's holding posters (T284): the empty desk and the empty easel, with the Casebook at rest or open in
 * hand, in Paper and in Ink, through the dev-only `/dev/scene-poster` route of a running dev server, on a hardware GPU,
 * and writes them as WebP to `public/desk/`. The shots are framed to the height (the scenes' fit is height-bound at
 * every hero shape), wider than any hero, so the hero crops their sides. `pnpm tsx scripts/dev/make-scene-posters.mts
 * [baseUrl]`, default http://localhost:3000.
 */
const base = process.argv[2] ?? "http://localhost:3000";
const out = path.join(process.cwd(), "public", "desk");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const scene of ["desk", "easel"] as const) {
  const { width, height, clear } = POSTER[scene];
  for (const route of ["desk", "casebook"] as const) {
    for (const theme of ["paper", "ink"] as const) {
      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 1,
        colorScheme: theme === "ink" ? "dark" : "light",
      });
      const page = await context.newPage();
      await page.goto(`${base}/dev/scene-poster?scene=${scene}&route=${route}&width=${width}&height=${height}&clear=${clear}`);
      await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
      const frame = page.locator("[data-poster-ready]");
      await frame.waitFor({ timeout: 120_000 });
      await page.waitForTimeout(1_500);
      const shot = await frame.screenshot();
      const file = path.join(out, `poster-${scene}-${route}-${theme}.webp`);
      const { size } = await sharp(shot).webp({ quality: 82, effort: 6 }).toFile(file);
      console.log(`${path.relative(process.cwd(), file)} ${width}x${height} ${Math.round(size / 1024)} KB`);
      await context.close();
    }
  }
}
await browser.close();
