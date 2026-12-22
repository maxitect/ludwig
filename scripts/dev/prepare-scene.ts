import { mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { themeColors } from "../../src/config/theme-colors";

const LONG_EDGE = 1000;
/** The preview's long edges: on a sheet held up on the 3D Desk or on a share card, and in a list (T298). */
const SHEET_EDGE = 800;
const THUMB_EDGE = 480;
/** Paper, three greys and solid ink: what the prepared originals already hold, at about half the size of eight. */
const PREVIEW_TONES = 5;
/** Alpha below this is the scan's own paper (Room 12's margin sits at 48), not ink. */
const PREVIEW_PAPER = 56;
const PAPER_LEVEL = 215;
const INK_LEVEL = 75;
const ALPHA_QUALITY = 15;

/**
 * Fixed levels, never a per-image normalise: the original and the altered copy must map the
 * same grey to the same alpha, or the pixel diff in `verify.ts` would see changes that aren't there.
 */
function alphaOf(grey: number) {
  const ink = (PAPER_LEVEL - grey) / (PAPER_LEVEL - INK_LEVEL);
  return Math.round(255 * Math.min(1, Math.max(0, ink)));
}

async function prepare(input: string, output: string) {
  const { data, info } = await sharp(input)
    .greyscale()
    .resize({
      width: LONG_EDGE,
      height: LONG_EDGE,
      fit: "inside",
      kernel: "lanczos3",
    })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const pixels = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < data.length; i++) pixels[i * 4 + 3] = alphaOf(data[i]);
  await sharp(pixels, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .webp({ quality: 1, alphaQuality: ALPHA_QUALITY, effort: 6 })
    .toFile(output);
  return { width: info.width, height: info.height };
}

/** The prepared original as the preview draws it: the ink token itself, with the engraving as alpha. */
async function previewArt(directory: string, longEdge: number) {
  const { data, info } = await sharp(path.join(directory, "original.webp"))
    .extractChannel("alpha")
    .resize({ width: longEdge, height: longEdge, fit: "inside", kernel: "lanczos3" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const step = 255 / (PREVIEW_TONES - 1);
  const alpha = Buffer.from(data.map((value) => (value < PREVIEW_PAPER ? 0 : Math.round(Math.round(value / step) * step))));
  return sharp({ create: { width, height, channels: 3, background: themeColors.ink } }).joinChannel(alpha, {
    raw: { width, height, channels: 1 },
  });
}

/** The preview's two pictures. The large one is an indexed PNG, since the share cards' rasteriser decodes no WebP. */
async function preparePreview(directory: string) {
  const [sheet, thumb] = await Promise.all([previewArt(directory, SHEET_EDGE), previewArt(directory, THUMB_EDGE)]);
  await sheet
    .png({ palette: true, colours: 16, dither: 0, effort: 10, compressionLevel: 9 })
    .toFile(path.join(directory, "sheet.png"));
  await thumb.webp({ lossless: true, effort: 6 }).toFile(path.join(directory, "thumb.webp"));
}

async function main() {
  const [key, original, altered] = process.argv.slice(2);
  if (key && !original) return preparePreview(path.join("public", "spot-difference", key));
  if (!key || !original || !altered) {
    throw new Error(
      "usage: tsx scripts/dev/prepare-scene.ts <key> [<original> <altered>] (the key alone remakes its preview)",
    );
  }
  const [a, b] = await Promise.all([
    sharp(original).metadata(),
    sharp(altered).metadata(),
  ]);
  if (a.width !== b.width || a.height !== b.height) {
    throw new Error(
      `the inputs differ in size: ${a.width}x${a.height} against ${b.width}x${b.height}`,
    );
  }
  const directory = path.join("public", "spot-difference", key);
  mkdirSync(directory, { recursive: true });
  const first = await prepare(original, path.join(directory, "original.webp"));
  const second = await prepare(altered, path.join(directory, "altered.webp"));
  if (first.width !== second.width || first.height !== second.height) {
    throw new Error("the prepared images differ in size");
  }
  await preparePreview(directory);
  console.log(`${key}: width ${first.width}, height ${first.height}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
