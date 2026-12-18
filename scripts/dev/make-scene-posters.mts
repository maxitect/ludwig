import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { BOARD, BOOK } from "../../src/components/three/casebook-book";
import { BOOK_REFERENCE, POSTER } from "../../src/config/scene-poster";

/**
 * Renders the Desk's holding posters (T284): the empty desk and the empty easel, with the Casebook at rest or open in
 * hand, in Paper and in Ink, through the dev-only `/dev/scene-poster` route of a running dev server, on a hardware GPU,
 * and writes them as WebP to `public/desk/`. The shots are framed to the height (the scenes' fit is height-bound at
 * every hero shape), wider than any hero, so the hero crops their sides.
 *
 * The open book in hand is sized to the canvas by its own fit (`heldPose` in `scene-casebook.tsx`), so it is a still of
 * its own: the scene drawn on `/casebook` with and without the book at `BOOK_REFERENCE`, the pixels that differ kept
 * (the book and its shadow) and the rest made transparent, cropped, with the crop and the fit's switch point written to
 * `src/config/book-still.json` for the hero to place it. `pnpm tsx scripts/dev/make-scene-posters.mts [baseUrl]`,
 * default http://localhost:3000.
 */
const base = process.argv[2] ?? "http://localhost:3000";
const out = path.join(process.cwd(), "public", "desk");
mkdirSync(out, { recursive: true });

async function shoot(scene: "desk" | "easel", query: string, theme: "paper" | "ink", width: number, height: number) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: theme === "ink" ? "dark" : "light" });
  const page = await context.newPage();
  await page.goto(`${base}/dev/scene-poster?scene=${scene}&width=${width}&height=${height}&${query}`);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const frame = page.locator("[data-poster-ready]");
  await frame.waitFor({ timeout: 120_000 });
  await page.waitForTimeout(1_500);
  const shot = await frame.screenshot();
  await context.close();
  return shot;
}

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
/**
 * Where the book's fit switches from the canvas's height to its width (canvas width over height), as `heldPose` reads
 * it: the desk's book fills 0.82 of the height or 0.88 of the width, the easel's page 0.8 or 0.98.
 */
const easelSwitch = (2 * (BOOK.flat / 2 + 0.012) * 0.8) / (0.98 * BOARD.height);
const switches = { desk: (2 * (BOOK.hinge + BOARD.width) * 0.82) / (0.88 * BOARD.height), easel: easelSwitch, phone: easelSwitch };
const stills: Record<string, unknown> = {};
for (const still of ["desk", "easel", "phone"] as const) {
  const scene = still === "desk" ? "desk" : "easel";
  const { width, height } = BOOK_REFERENCE[still];
  let crop: { left: number; top: number; right: number; bottom: number } = { left: width, top: height, right: 0, bottom: 0 };
  const layers: Buffer[] = [];
  for (const theme of ["paper", "ink"] as const) {
    const [withBook, without] = await Promise.all([
      shoot(scene, "route=casebook&book=1&clear=0", theme, width, height),
      shoot(scene, "route=casebook&clear=0", theme, width, height),
    ]);
    const a = await sharp(withBook).ensureAlpha().raw().toBuffer();
    const b = await sharp(without).ensureAlpha().raw().toBuffer();
    const layer = Buffer.alloc(a.length);
    /** Each row is kept from its first changed pixel to its last: paper over paper changes nothing, and must not be a hole. */
    for (let y = 0; y < height; y++) {
      let first = -1;
      let last = -1;
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) <= 6) continue;
        if (first < 0) first = x;
        last = x;
      }
      if (first < 0) continue;
      for (let x = first; x <= last; x++) {
        const i = (y * width + x) * 4;
        a.copy(layer, i, i, i + 3);
        layer[i + 3] = 255;
      }
      crop = { left: Math.min(crop.left, first), top: Math.min(crop.top, y), right: Math.max(crop.right, last + 1), bottom: Math.max(crop.bottom, y + 1) };
    }
    layers.push(layer);
  }
  const box = { left: crop.left, top: crop.top, width: crop.right - crop.left, height: crop.bottom - crop.top };
  for (const [index, theme] of (["paper", "ink"] as const).entries()) {
    const file = path.join(out, `book-${still}-${theme}.webp`);
    const { size } = await sharp(layers[index], { raw: { width, height, channels: 4 } })
      .extract(box)
      .webp({ quality: 82, alphaQuality: 90, effort: 6 })
      .toFile(file);
    console.log(`${path.relative(process.cwd(), file)} ${box.width}x${box.height} ${Math.round(size / 1024)} KB`);
  }
  stills[still] = { crop: box, switch: switches[still] };
}
writeFileSync(path.join(process.cwd(), "src", "config", "book-still.json"), `${JSON.stringify(stills, null, 2)}\n`);
await browser.close();
