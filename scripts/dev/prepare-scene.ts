import { mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { themeColors } from "../../src/config/theme-colors";

const LONG_EDGE = 1000;
/** The engraving's width on a sheet held up on the 3D Desk (T298). */
const THUMB_EDGE = 800;
/** Paper, three greys and solid ink: what the prepared originals already hold, at about half the size of eight. */
const THUMB_TONES = 5;
/** Alpha below this is the scan's own paper (Room 12's margin sits at 48), not ink. */
const THUMB_PAPER = 56;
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

/**
 * The preview's picture, from the prepared original: the ink token itself with the engraving as alpha, so it draws as a
 * plain image on paper in both themes. An indexed PNG, since the share cards' rasteriser decodes no WebP.
 */
async function prepareThumb(directory: string) {
  const { data, info } = await sharp(path.join(directory, "original.webp"))
    .extractChannel("alpha")
    .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: "inside", kernel: "lanczos3" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const step = 255 / (THUMB_TONES - 1);
  const alpha = Buffer.from(data.map((value) => (value < THUMB_PAPER ? 0 : Math.round(Math.round(value / step) * step))));
  await sharp({ create: { width, height, channels: 3, background: themeColors.ink } })
    .joinChannel(alpha, { raw: { width, height, channels: 1 } })
    .png({ palette: true, colours: 16, dither: 0, effort: 10, compressionLevel: 9 })
    .toFile(path.join(directory, "thumb.png"));
}

async function main() {
  const [key, original, altered] = process.argv.slice(2);
  if (key && !original) return prepareThumb(path.join("public", "spot-difference", key));
  if (!key || !original || !altered) {
    throw new Error(
      "usage: tsx scripts/dev/prepare-scene.ts <key> [<original> <altered>] (the key alone remakes its thumb)",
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
  await prepareThumb(directory);
  console.log(`${key}: width ${first.width}, height ${first.height}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
