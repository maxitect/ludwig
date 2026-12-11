import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const OUTPUT = "src/app/opengraph-image.png";

/** The site's share card: the landing's title sequence at its opening frame, without the header or cookie notice, with an "Unofficial fan site" credit. Run `pnpm dev`, then `tsx scripts/dev/make-site-og.mts [baseUrl]`. */
const base = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.addInitScript(() => localStorage.setItem("theme", "paper"));
await page.goto(base);
await page.locator(".title-sequence").waitFor();
await page.waitForLoadState("networkidle");
await page.evaluate(() => document.fonts.ready);
await page.addStyleTag({
  content: `[data-site-header],[aria-label="Cookies"],[aria-label="Rooms"],nextjs-portal{display:none!important}
  .seq-track{--seq-header:0rem}
  body::after{content:"Unofficial fan site";position:fixed;right:0;bottom:0;z-index:99;padding:10px 24px;background:var(--color-paper);border-top:3px solid var(--color-ink);border-left:3px solid var(--color-ink);font:300 26px var(--font-display);letter-spacing:.04em;text-transform:uppercase;color:var(--color-ink)}`,
});
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(600);
const frame = await page.screenshot({ type: "png" });
await browser.close();
const png = await sharp(frame).png({ palette: true, colours: 96, effort: 10 }).toBuffer();
writeFileSync(OUTPUT, png);
console.log(OUTPUT, png.length);
