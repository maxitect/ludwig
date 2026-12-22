import "server-only";
import { crc32, deflateSync } from "node:zlib";
import { Resvg } from "@resvg/resvg-js";

const PALETTE_SIZE = 256;
/** Bits kept of each channel when colours are grouped: 32 greys from ink to paper, finer than the eye reads in a line. */
const BITS = 5;

function chunk(type: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, check]);
}

/** The commonest exact colour of each group, commonest group first, so flat areas keep their token to the bit. */
function groups(pixels: Uint8Array) {
  const counts = new Map<number, number>();
  for (let i = 0; i < pixels.length; i += 4) {
    const colour = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
    counts.set(colour, (counts.get(colour) ?? 0) + 1);
  }
  const found = new Map<number, { colour: number; most: number; total: number }>();
  for (const [colour, count] of counts) {
    const key = groupOf(colour);
    const group = found.get(key);
    if (!group) found.set(key, { colour, most: count, total: count });
    else {
      group.total += count;
      if (count > group.most) Object.assign(group, { colour, most: count });
    }
  }
  return [...found].toSorted(([, a], [, b]) => b.total - a.total).map(([key, { colour }]) => ({ key, colour }));
}

const channels = (colour: number) => [colour >> 16, (colour >> 8) & 255, colour & 255];
const groupOf = (colour: number) => channels(colour).reduce((key, value) => (key << BITS) | (value >> (8 - BITS)), 0);

function nearest(colour: number, palette: number[]) {
  const [r, g, b] = channels(colour);
  const distances = palette.map((entry) => {
    const [er, eg, eb] = channels(entry);
    return (er - r) ** 2 + (eg - g) ** 2 + (eb - b) ** 2;
  });
  return distances.indexOf(Math.min(...distances));
}

/**
 * An opaque PNG re-encoded with one byte a pixel into a palette of its own colours, about half the size: a full-colour
 * card with an engraving on it is over the 300 KB that link previews take.
 */
export function indexedPng(png: Uint8Array) {
  const { pixels, width, height } = decode(png);
  const found = groups(pixels);
  const palette = found.slice(0, PALETTE_SIZE).map(({ colour }) => colour);
  const indexes = new Map(found.map(({ key, colour }, i) => [key, i < PALETTE_SIZE ? i : nearest(colour, palette)]));
  const rows = Buffer.alloc((width + 1) * height);
  for (let i = 0; i < width * height; i++) {
    const colour = (pixels[i * 4] << 16) | (pixels[i * 4 + 1] << 8) | pixels[i * 4 + 2];
    rows[i + Math.floor(i / width) + 1] = indexes.get(groupOf(colour)) ?? 0;
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 3], 8);
  return new Uint8Array(
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk("IHDR", header),
      chunk("PLTE", Buffer.from(palette.flatMap(channels))),
      chunk("IDAT", deflateSync(rows, { level: 9 })),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}

function decode(png: Uint8Array) {
  const size = Buffer.from(png.buffer, png.byteOffset, png.byteLength);
  const [width, height] = [size.readUInt32BE(16), size.readUInt32BE(20)];
  const image = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><image width="${width}" height="${height}" href="data:image/png;base64,${size.toString("base64")}"/></svg>`;
  return { pixels: new Resvg(image).render().pixels, width, height };
}
