import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { themeColors } from "../../src/config/theme-colors";

const OUTPUT = "src/app/(app)/snowed-in/opengraph-image.png";
const GRAIN = `data:image/png;base64,${readFileSync("public/textures/grain.png").toString("base64")}`;
const ENGRAVING = `data:image/webp;base64,${readFileSync("public/spot-difference/room-12/original.webp").toString("base64")}`;

/** The teaser's share card: the Room 12 engraving as ink on paper beside the credits-style title. Run with `tsx scripts/dev/make-og.ts`. */
const page = `<link href="https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@300;700&display=block" rel="stylesheet">
<style>
  body{margin:0;width:1200px;height:630px;background:${themeColors.paper};color:${themeColors.ink};font-family:"Josefin Sans",sans-serif;text-transform:uppercase;letter-spacing:.04em;position:relative;overflow:hidden;display:flex;align-items:center}
  body::before{content:"";position:absolute;inset:0;background:url("${GRAIN}");background-size:512px 512px;mix-blend-mode:multiply;opacity:.35}
  .copy{width:480px;margin-left:64px;position:relative}
  .top{font-weight:300;font-size:30px}
  .bottom{font-weight:700;font-size:76px;line-height:1;margin-top:8px}
  .small{font-weight:300;font-size:22px;margin-top:28px;border-top:2px solid ${themeColors.ink};padding-top:14px}
  .sheet{position:relative;margin:0 56px 0 auto;width:560px;height:392px;border:2px solid ${themeColors.ink};padding:10px;box-shadow:6px 6px 0 ${themeColors.ink}33}
  .art{width:100%;height:100%;background:${themeColors.ink};mask:url("${ENGRAVING}") center/100% 100% no-repeat;-webkit-mask:url("${ENGRAVING}") center/100% 100% no-repeat}
</style>
<div class="copy"><div class="top">A Christmas mystery</div><div class="bottom">The Snowed-In Case</div><div class="small">An unofficial fan piece</div></div>
<div class="sheet"><div class="art"></div></div>`;

async function main() {
  const browser = await chromium.launch();
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await tab.setContent(page);
  await tab.waitForLoadState("networkidle");
  await tab.evaluate(() => document.fonts.ready);
  writeFileSync(OUTPUT, await tab.screenshot({ type: "png" }));
  await browser.close();
  console.log(OUTPUT);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
