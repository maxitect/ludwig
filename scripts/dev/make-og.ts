import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { themeColors } from "../../src/config/theme-colors";
import { renderPath, stillPath } from "../../src/puzzles/scene-difference/scenes";
import { cardCrop, cardScenes, scenes } from "../../src/puzzles/scene-difference/scenes/all";

const OUTPUT = "src/app/(app)/snowed-in/opengraph-image.png";
const GRAIN = `data:image/png;base64,${readFileSync("public/textures/grain.png").toString("base64")}`;
const OPENING = "public/scene-difference/room-12/opening-paper-original.webp";
const EXHIBIT = "public/scene-difference/room-12/exhibit-a.webp";
/** The still's long edges: on a sheet held up on the 3D Desk or on a share card, and in a list (T298). */
const SHEET_EDGE = 800;
const THUMB_EDGE = 480;
/** Greys on the still: enough for the brick's courses, few enough for a small file. */
const TONES = 16;

/**
 * What stays red (T299): a hue within `RED_HUE` degrees of `ludwig-red`'s own. Room 12's reds sit at 0 to 3 degrees, and
 * its brick, its walnut, the rug's border and the flames at 10 or more, so those go to grey. Chroma then sets how red:
 * none under the first `RED_CHROMA`, all of it over the second, so a red's soft edge stays soft.
 */
const RED_HUE = 7;
const RED_CHROMA = [45, 110] as const;
/** The luminances, 0 to 1, printed as solid ink and as bare paper: the plaster is paper and the ink lines are ink. */
const INK_AT = 0.03;
const PAPER_AT = 0.72;

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const [INK, PAPER, RED] = [themeColors.ink, themeColors.paper, themeColors["ludwig-red"]].map(channels);
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const mix = (from: number[], to: number[], share: number) => from.map((value, i) => value + (to[i] - value) * share);

/** Degrees from pure red round the colour wheel, for a colour whose red channel leads; anything else is not red. */
function hueFromRed([r, g, b]: number[]) {
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  return r < Math.max(g, b) || chroma === 0 ? 180 : (60 * (g - b)) / chroma;
}

/** One pixel of a render as the house prints it: the ink to paper ramp by luminance, with the true reds in `ludwig-red`. */
function printed(colour: number[]) {
  const [r, g, b] = colour;
  const grey = mix(INK, PAPER, clamp(((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 - INK_AT) / (PAPER_AT - INK_AT)));
  if (Math.abs(hueFromRed(colour) - hueFromRed(RED)) > RED_HUE) return grey;
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  return mix(grey, RED, clamp((chroma - RED_CHROMA[0]) / (RED_CHROMA[1] - RED_CHROMA[0])));
}

/**
 * A 3D scene's card: its opening view on Paper, in black and white with its red kept. Drawn from the `original` room
 * only; an `altered` render would give answers away. The large one is a PNG, since the card renderer decodes no WebP. The
 * small one closes in, so the room's few reds hold at 96 px, and keeps its colour sharp (`smartSubsample`).
 */
async function makeStill(key: string) {
  const opening = `public${renderPath(key, scenes[key].viewpoints[0].key, "paper", "original")}`;
  const { data, info } = await sharp(opening).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixels = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 3) pixels.set(printed([data[i], data[i + 1], data[i + 2]]), i);
  const still = () => sharp(pixels, { raw: { width: info.width, height: info.height, channels: 3 } });
  const crop = cardCrop(key);
  const part = {
    left: Math.round(crop.left * info.width),
    top: Math.round(crop.top * info.height),
    width: Math.round(crop.size * info.width),
    height: Math.round(crop.size * info.height),
  };
  const palette = { palette: true, colours: TONES, dither: 0, effort: 10 } as const;
  // A room of many small reds has its one red averaged with their edges, off the house's own: it is put back.
  const flat = await sharp(await still().resize({ width: SHEET_EDGE }).png(palette).toBuffer()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < flat.data.length; i += 3) {
    if (flat.data[i] - Math.max(flat.data[i + 1], flat.data[i + 2]) > RED_CHROMA[1]) flat.data.set(RED, i);
  }
  await sharp(flat.data, { raw: { width: flat.info.width, height: flat.info.height, channels: 3 } }).png(palette).toFile(`public${stillPath(key, "sheet")}`);
  await still().extract(part).resize({ width: THUMB_EDGE }).webp({ quality: 80, effort: 6, smartSubsample: true }).toFile(`public${stillPath(key, "thumb")}`);
  console.log(stillPath(key, "sheet"), stillPath(key, "thumb"));
}

/** The teaser's share card: Exhibit A beside the credits-style title. Run with `tsx scripts/dev/make-og.ts` after `pnpm scenes:render`; a scene's key alone remakes only that scene's card. */
const page = (room: string) => `<link href="https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@300;700&display=block" rel="stylesheet">
<style>
  body{margin:0;width:1200px;height:630px;background:${themeColors.paper};color:${themeColors.ink};font-family:"Josefin Sans",sans-serif;text-transform:uppercase;letter-spacing:.04em;position:relative;overflow:hidden;display:flex;align-items:center}
  body::before{content:"";position:absolute;inset:0;background:url("${GRAIN}");background-size:512px 512px;mix-blend-mode:multiply;opacity:.35}
  .copy{width:480px;margin-left:64px;position:relative}
  .top{font-weight:300;font-size:30px}
  .bottom{font-weight:700;font-size:76px;line-height:1;margin-top:8px}
  .small{font-weight:300;font-size:22px;margin-top:28px;border-top:2px solid ${themeColors.ink};padding-top:14px}
  .sheet{position:relative;margin:0 64px 0 auto;width:496px;height:372px;border:2px solid ${themeColors.ink};padding:10px;box-shadow:6px 6px 0 ${themeColors.ink}33}
  .art{display:block;width:100%;height:100%;border:2px solid ${themeColors.ink};box-sizing:border-box}
</style>
<div class="copy"><div class="top">A Christmas mystery</div><div class="bottom">The Snowed-In Case</div><div class="small">An unofficial fan piece</div></div>
<div class="sheet"><img class="art" src="${room}"></div>`;

async function main() {
  const [scene] = process.argv.slice(2);
  await Promise.all((scene ? [scene] : cardScenes).map(makeStill));
  if (scene) return;
  /** Exhibit A: Room 12 in 3D at ten o'clock, the opening render of the original room on Paper, resized for the teaser. */
  const exhibit = await sharp(OPENING).resize(960, 720).webp({ quality: 80, effort: 6 }).toBuffer();
  writeFileSync(EXHIBIT, exhibit);
  const browser = await chromium.launch();
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await tab.setContent(page(`data:image/webp;base64,${exhibit.toString("base64")}`));
  await tab.waitForLoadState("networkidle");
  await tab.evaluate(() => document.fonts.ready);
  writeFileSync(OUTPUT, await sharp(await tab.screenshot({ type: "png" })).png({ palette: true, colours: 128, effort: 10 }).toBuffer());
  await browser.close();
  console.log(EXHIBIT, OUTPUT);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
