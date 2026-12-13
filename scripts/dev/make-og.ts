import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { themeColors } from "../../src/config/theme-colors";

const OUTPUT = "src/app/(app)/snowed-in/opengraph-image.png";
const GRAIN = `data:image/png;base64,${readFileSync("public/textures/grain.png").toString("base64")}`;
const OPENING = "public/scene-difference/room-12/opening-paper-original.webp";
const EXHIBIT = "public/scene-difference/room-12/exhibit-a.webp";
const CARD_STILL = "public/scene-difference/room-12/card-still.png";

/** The teaser's share card: Exhibit A beside the credits-style title. Run with `tsx scripts/dev/make-og.ts` after `pnpm scenes:render`. */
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
  /** Exhibit A: Room 12 in 3D at ten o'clock, the opening render of the original room on Paper, resized for the teaser. */
  const exhibit = await sharp(OPENING).resize(960, 720).webp({ quality: 80, effort: 6 }).toBuffer();
  writeFileSync(EXHIBIT, exhibit);
  /** The puzzle card draws the still as a PNG, which the card renderer can decode and a WebP it cannot. */
  writeFileSync(CARD_STILL, await sharp(OPENING).resize(520, 390).png({ palette: true, colours: 16, dither: 0, effort: 10 }).toBuffer());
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
