import { expect, test } from "@playwright/test";
import sharp from "sharp";

/** Pixels whose grey differs from the paper's (the commonest grey) by more than a third of the range. */
async function ink(png: Buffer) {
  const grey = await sharp(png).greyscale().raw().toBuffer();
  const counts = new Uint32Array(256);
  for (const value of grey) counts[value]++;
  const paper = counts.indexOf(Math.max(...counts));
  let inked = 0;
  for (const value of grey) if (Math.abs(value - paper) > 85) inked++;
  return { inked, share: inked / grey.length };
}

test("every type's preview survives the conversion to a 3D sheet's texture", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one canvas conversion, desktop only");
  test.setTimeout(120_000);
  await page.goto("/dev/preview-raster");
  await expect(page.locator("[data-raster-ready]")).toBeAttached({ timeout: 60_000 });
  // The mono face is `display: optional`: the first visit only caches it, so the page draws it after a reload.
  await page.reload();
  await expect(page.locator("[data-raster-ready]")).toBeAttached({ timeout: 60_000 });

  const rows = page.locator("[data-raster-type]");
  const keys = await rows.evaluateAll((all) => all.map((row) => row.getAttribute("data-raster-type") ?? ""));
  expect(keys.length).toBeGreaterThan(30);

  const failures: string[] = [];
  for (const key of keys) {
    const row = page.locator(`[data-raster-type="${key}"]`);
    const error = await row.getAttribute("data-raster-error");
    if (error) {
      failures.push(`${key}: the conversion threw ${error}`);
      continue;
    }
    const pageShot = await row.locator("[data-preview] svg").first().screenshot();
    const rasterShot = await row.locator("[data-raster-out] canvas").screenshot();
    const [shown, drawn] = await Promise.all([ink(pageShot), ink(rasterShot)]);
    const ratio = drawn.inked / Math.max(shown.inked, 1);
    const failure =
      shown.share < 0.01
        ? `${key}: the page's preview has ${shown.inked} ink pixels`
        : ratio < 0.6 || ratio > 1.6
          ? `${key}: ${drawn.inked} ink pixels drawn against ${shown.inked} on the page (x${ratio.toFixed(2)})`
          : null;
    if (!failure) continue;
    failures.push(failure);
    await info.attach(`${key}-page.png`, { body: pageShot, contentType: "image/png" });
    await info.attach(`${key}-raster.png`, { body: rasterShot, contentType: "image/png" });
  }
  expect(failures).toEqual([]);
});
