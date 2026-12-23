import { writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { POSTER } from "../../src/config/scene-poster";

/**
 * Cuts the jammed drawer's stills, which the hero lays over its holding poster while a drawer is jammed, so the scene's
 * first frame finds the drawer already crooked. Each scene is drawn on `/dev/scene-poster` with and without the jam (its
 * label unprinted) at the poster's own size; the pixels that differ are kept, each row from its first to its last with a margin, cropped
 * and written to `public/desk/`, and the crops to `src/config/jam-still.json`. Run it with `make-scene-posters.mts`
 * whenever the desk's or the easel's look changes: `pnpm tsx scripts/dev/make-jam-stills.mts [baseUrl]`.
 */
const base = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });

async function shoot(scene: "desk" | "easel", theme: "paper" | "ink", jam: boolean) {
  const { width, height, clear } = POSTER[scene];
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: theme === "ink" ? "dark" : "light" });
  const page = await context.newPage();
  await page.goto(`${base}/dev/scene-poster?scene=${scene}&width=${width}&height=${height}&clear=${clear}${jam ? "&jam=1" : ""}`);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const frame = page.locator("[data-poster-ready]");
  await frame.waitFor({ timeout: 120_000 });
  await page.waitForTimeout(1_500);
  const pixels = await sharp(await frame.screenshot()).ensureAlpha().raw().toBuffer();
  await context.close();
  return pixels;
}

/** Pixels kept round what changed, so an edge the hero scales the still by never lets the square drawer's still through. */
const MARGIN = 3;
const crops: Record<string, { left: number; top: number; width: number; height: number }> = {};
for (const scene of ["desk", "easel"] as const) {
  const { width, height } = POSTER[scene];
  const box: Record<"left" | "top" | "right" | "bottom", number> = { left: width, top: height, right: 0, bottom: 0 };
  const layers: Buffer[] = [];
  for (const theme of ["paper", "ink"] as const) {
    const jammed = await shoot(scene, theme, true);
    const square = await shoot(scene, theme, false);
    const layer = Buffer.alloc(jammed.length);
    const spans = Array.from({ length: height }, (_, y) => {
      let first: number = width;
      let last = -1;
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (Math.abs(jammed[i] - square[i]) + Math.abs(jammed[i + 1] - square[i + 1]) + Math.abs(jammed[i + 2] - square[i + 2]) <= 6) continue;
        first = Math.min(first, x);
        last = x;
      }
      return { first, last };
    });
    for (let y = 0; y < height; y++) {
      const near = spans.slice(Math.max(0, y - MARGIN), y + MARGIN + 1).filter(({ last }) => last >= 0);
      if (near.length === 0) continue;
      const first = Math.max(0, Math.min(...near.map((span) => span.first)) - MARGIN);
      const last = Math.min(width - 1, Math.max(...near.map((span) => span.last)) + MARGIN);
      const from = (y * width + first) * 4;
      jammed.copy(layer, from, from, (y * width + last + 1) * 4);
      box.left = Math.min(box.left, first);
      box.right = Math.max(box.right, last + 1);
      box.top = Math.min(box.top, y);
      box.bottom = Math.max(box.bottom, y + 1);
    }
    layers.push(layer);
  }
  const crop = { left: box.left, top: box.top, width: box.right - box.left, height: box.bottom - box.top };
  for (const [index, theme] of (["paper", "ink"] as const).entries()) {
    const file = path.join(process.cwd(), "public", "desk", `jam-${scene}-${theme}.webp`);
    const { size } = await sharp(layers[index], { raw: { width, height, channels: 4 } })
      .extract(crop)
      .webp({ quality: 86, alphaQuality: 90, effort: 6 })
      .toFile(file);
    console.log(`${path.relative(process.cwd(), file)} ${crop.width}x${crop.height} ${size} B`);
  }
  crops[scene] = crop;
}
writeFileSync(path.join(process.cwd(), "src", "config", "jam-still.json"), `${JSON.stringify(crops, null, 2)}\n`);
await browser.close();
