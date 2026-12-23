import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { NOTICE_VERSION } from "../../src/config/analytics";
import { SCREENSHOTS } from "../../src/config/screenshots";

/** `pnpm tsx scripts/dev/make-screenshots.ts http://localhost:<port>`, against `pnpm start`: `pnpm dev` draws its own badge. */
async function main() {
  const base = process.argv[2] ?? "http://localhost:3000";
  mkdirSync("public/screenshots", { recursive: true });
  const browser = await chromium.launch();
  for (const { name, path, width, height, scale, form_factor } of SCREENSHOTS) {
    const phone = form_factor === "narrow";
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: scale,
      isMobile: phone,
      hasTouch: phone,
      // With no theme chosen the site follows the system, so this is Ink.
      colorScheme: "dark",
      reducedMotion: "reduce",
    });
    await context.addCookies([{ name: "ludwig_consent", value: `rejected.${NOTICE_VERSION}`, url: base }]);
    // As for a returning player: the rules folded, so the board fills the picture.
    await context.addInitScript(() => localStorage.setItem("ludwig:rules-seen", "reverse-chess"));
    const page = await context.newPage();
    await page.goto(new URL(path, base).href, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const file = `public/screenshots/${name}.png`;
    await page.screenshot({ path: file });
    console.log(file);
    await context.close();
  }
  await browser.close();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
