import { expect, test } from "@playwright/test";
import sharp from "sharp";

/** Both pictures at a CSS pixel per pixel, blurred by a stroke's width so half a pixel of offset does not count. */
const GRID = { width: 236, height: 128 };
const BLUR = 2;
/**
 * The likeness (Pearson's, of the two pictures' greys) below which they are not the same picture. Lines of text score
 * 0.88 on Linux, which sets them about 3% wider on the page than on the sheet; broken previews scored 0.4 or less.
 */
const LIKENESS = 0.8;
/** Types with nothing published before the last day of the trail: they draw their sample payload. */
const UNPUBLISHED = ["accusation"];

const greys = (png: Buffer) => sharp(png).greyscale().resize({ ...GRID, fit: "fill" }).blur(BLUR).raw().toBuffer();

/** How far a picture's greys spread: a blank sheet has none. */
function spread(grey: Buffer) {
  const mean = grey.reduce((sum, value) => sum + value, 0) / grey.length;
  return Math.sqrt(grey.reduce((sum, value) => sum + (value - mean) ** 2, 0) / grey.length);
}

function likeness(a: Buffer, b: Buffer) {
  const mean = (grey: Buffer) => grey.reduce((sum, value) => sum + value, 0) / grey.length;
  const [ma, mb] = [mean(a), mean(b)];
  const shared = a.reduce((sum, value, i) => sum + (value - ma) * (b[i] - mb), 0) / a.length;
  return shared / Math.max(spread(a) * spread(b), 1e-6);
}

/** A phone's density on every engine, so a hairline is a line on both pictures and not a rounding. */
test.use({ deviceScaleFactor: 2 });

test("every type's preview reaches the 3D Desk's sheets from a hidden container", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "the same engine as desktop");
  test.setTimeout(120_000);
  await page.goto("/dev/preview-raster");
  await expect(page.locator("[data-raster-ready]")).toBeAttached({ timeout: 60_000 });
  // The mono face is `display: optional`: the first visit only caches it, so the page draws it after a reload.
  await page.reload();
  await expect(page.locator("[data-raster-ready]")).toBeAttached({ timeout: 60_000 });
  await expect(page.locator("[data-raster-source]")).toBeHidden();

  const keys = (selector: string) =>
    page.locator(selector).evaluateAll((all) => all.map((row) => row.getAttribute("data-raster-type") ?? ""));
  const types = await keys("[data-raster-type]");
  expect(types.length).toBeGreaterThan(30);
  expect(UNPUBLISHED, "types drawn from a sample, not a published puzzle").toEqual(
    expect.arrayContaining(await keys("[data-raster-sample]")),
  );

  const failures: string[] = [];
  for (const key of types) {
    const row = page.locator(`[data-raster-type="${key}"]`);
    const error = await row.getAttribute("data-raster-error");
    if (error) {
      failures.push(`${key}: the sheet threw ${error}`);
      continue;
    }
    const shown = await row.locator("[data-raster-page]").screenshot();
    const drawn = await row.locator("[data-raster-out] canvas").screenshot();
    const [a, b] = await Promise.all([greys(shown), greys(drawn)]);
    const alike = likeness(a, b);
    if (spread(a) > 3 && alike >= LIKENESS) continue;
    failures.push(`${key}: spread ${spread(a).toFixed(1)} on the page, ${spread(b).toFixed(1)} on the sheet, likeness ${alike.toFixed(2)}`);
    await info.attach(`${key}-page.png`, { body: shown, contentType: "image/png" });
    await info.attach(`${key}-sheet.png`, { body: drawn, contentType: "image/png" });
  }
  expect(failures).toEqual([]);
});
