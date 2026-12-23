import type { Palette } from "@/components/three/palette";
import { rasterise } from "@/components/three/rasterise";
import type { Sheet } from "./model";
import { COVER_LABEL } from "@/components/trail/cover";
import { plateLayout } from "./nameplate";
import { LABEL, tornAt } from "@/components/three/torn-label";
import { firstName } from "@/utils/first-name";

/** A sheet's layout in CSS pixels at 1x (the 4:3 of `SHEET`); textures are drawn at a multiple of this. */
const CSS = { width: 256, height: 192, pad: 10, art: { gap: 6, bottom: 162 }, footer: 177 } as const;
/** The title's size in CSS pixels: larger on the small desk copy, where the title has to say what the sheet is. */
export const TITLE = { desk: 23, held: 18 } as const;
/** The printed border: about 1 px on the desk and 3 px held, either side of the house 2 px. */
const BORDER = 1.25;
const DIFFICULTY_CELLS = 5;
/** The right margin of the title line on a card for the easel, in CSS pixels: the pin's head, its outline and a gap. */
const PIN_MARGIN = 33;
/** The gap a pinned card's tick keeps from the pin's outline, in CSS pixels, so the two reds stay apart. */
const PIN_GAP = 4;
/** How small a title may shrink, as a share of its size, before it is cut short. */
const SMALLEST = 0.6;

/** Where a sheet's preview is drawn, in CSS pixels at 1x, under a title of `titleSize`. */
export function artBox(titleSize: number) {
  const top = CSS.pad + titleSize + CSS.art.gap;
  return { x: CSS.pad, y: top, width: CSS.width - 2 * CSS.pad, height: CSS.art.bottom - top };
}

export type Faces = { display: string; sans: string };

/** The page's display and body faces, as the browser resolved their `next/font` families. */
export function readFaces(): Faces {
  const root = getComputedStyle(document.documentElement);
  return { display: root.getPropertyValue("--font-display").trim(), sans: root.getPropertyValue("--font-sans").trim() };
}

/** Waits for the server-rendered preview of a puzzle (a `PuzzleThumbnail` on the page's shelves) to stream in. */
function previewOf(id: string) {
  return new Promise<SVGSVGElement | null>((resolve) => {
    const started = performance.now();
    const look = () => {
      const svg = document.querySelector<SVGSVGElement>(`[data-preview="${id}"] svg`);
      if (svg || performance.now() - started > 3000) resolve(svg);
      else window.setTimeout(look, 50);
    };
    look();
  });
}

/**
 * Loads a family's own face before it is drawn. The `next/font` fallback faces in the list are `local("Arial")`, and
 * on a machine without Arial (Linux, Android) loading the whole list rejects; a face that does not load is drawn in
 * the fallback.
 */
export const loadFace = (weight: number, size: number, families: string) =>
  document.fonts.load(`${weight} ${size}px ${families.split(",")[0]}`).catch(() => []);

function context(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("no 2d context");
  return { canvas, c };
}

/** Sets `font` at the largest size from `size` down to `smallest` of it at which `text` fits `width`. */
function fit(c: CanvasRenderingContext2D, text: string, font: (size: number) => string, size: number, width: number, smallest = SMALLEST) {
  let at = size;
  c.font = font(at);
  while (at > size * smallest && c.measureText(text).width > width) {
    at -= size * 0.05;
    c.font = font(at);
  }
  let shown = text;
  while (shown.length > 1 && c.measureText(shown).width > width) shown = `${shown.slice(0, -2)}…`;
  return shown;
}

/** The red hand tick a solved card carries. */
function tick(c: CanvasRenderingContext2D, x: number, y: number, size: number, colour: string) {
  c.save();
  c.strokeStyle = colour;
  c.lineWidth = size * 0.2;
  c.lineCap = "square";
  c.lineJoin = "miter";
  c.beginPath();
  c.moveTo(x, y + size * 0.55);
  c.lineTo(x + size * 0.35, y + size * 0.9);
  c.lineTo(x + size, y);
  c.stroke();
  c.restore();
}

/**
 * Draws one puzzle sheet, as T213's card carries it: the title in the display face, the starting state, the type,
 * the difficulty and a red tick when solved. `scale` is texture pixels per CSS pixel; `weight` thickens the preview's
 * strokes for the small desk copy; `title` is its size (`TITLE`). `pinned` keeps the title and the tick clear of the pin
 * in the top right corner, held or not, since a card put back wears its held face; the title may shrink further to
 * make up for the room, so no title is cut short that was not before.
 */
export async function drawSheet(
  sheet: Sheet,
  palette: Palette,
  faces: Faces,
  { scale, weight, title: titleSize, pinned = false }: { scale: number; weight: number; title: number; pinned?: boolean },
) {
  const paper = palette.sheet.getStyle();
  const ink = palette.line.getStyle();
  const red = palette.red.getStyle();
  await Promise.all([loadFace(700, titleSize * scale, faces.display), loadFace(500, 12 * scale, faces.sans)]);
  const { canvas, c } = context(CSS.width * scale, CSS.height * scale);
  const s = (value: number) => value * scale;
  c.fillStyle = paper;
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.strokeStyle = ink;
  c.lineWidth = s(BORDER);
  c.strokeRect(s(BORDER / 2), s(BORDER / 2), canvas.width - s(BORDER), canvas.height - s(BORDER));

  const tickSize = 16;
  const right = CSS.width - (pinned ? PIN_MARGIN : CSS.pad);
  const tickGap = pinned ? PIN_GAP : 0;
  const taken = CSS.pad + (sheet.solved ? tickSize + tickGap + 6 : 0);
  const titleWidth = right - taken;
  const smallest = (SMALLEST * titleWidth) / (CSS.width - CSS.pad - taken);
  c.fillStyle = ink;
  c.textBaseline = "top";
  const title = fit(c, sheet.title.toUpperCase(), (size) => `700 ${s(size)}px ${faces.display}`, titleSize, s(titleWidth), smallest);
  c.fillText(title, s(CSS.pad), s(CSS.pad + 1));
  if (sheet.solved) tick(c, s(right - tickGap - tickSize), s(CSS.pad - 1), s(tickSize), red);

  const svg = await previewOf(sheet.id);
  if (svg) {
    const box = artBox(titleSize);
    const { canvas: art } = await rasterise(svg, { width: s(box.width), height: s(box.height), embedFonts: true, paper, weight });
    c.drawImage(art, s(box.x), s(box.y));
  }

  c.fillStyle = ink;
  c.textBaseline = "middle";
  const cell = 8;
  const gap = 3;
  const cells = sheet.difficulty === null ? 0 : DIFFICULTY_CELLS * (cell + gap);
  c.fillText(
    fit(c, sheet.typeName, (size) => `500 ${s(size)}px ${faces.sans}`, 12, s(CSS.width - 2 * CSS.pad - cells - 8)),
    s(CSS.pad),
    s(CSS.footer),
  );
  if (sheet.difficulty !== null) {
    c.lineWidth = s(1.5);
    for (let i = 0; i < DIFFICULTY_CELLS; i++) {
      const x = s(CSS.width - CSS.pad - cells + gap + i * (cell + gap));
      const y = s(CSS.footer - cell / 2);
      if (i < sheet.difficulty) c.fillRect(x, y, s(cell), s(cell));
      else c.strokeRect(x + s(0.75), y + s(0.75), s(cell - 1.5), s(cell - 1.5));
    }
  }
  return canvas;
}

/** A plain sheet: the blank sheet on an empty desk, and the solved sheets in the out-tray (the top one ticked). */
export function drawPlain(palette: Palette, faces: Faces, label?: string) {
  const scale = 2;
  const s = (value: number) => value * scale;
  const { canvas, c } = context(CSS.width * scale, CSS.height * scale);
  c.fillStyle = palette.sheet.getStyle();
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.strokeStyle = palette.line.getStyle();
  c.lineWidth = s(BORDER);
  c.strokeRect(s(BORDER / 2), s(BORDER / 2), canvas.width - s(BORDER), canvas.height - s(BORDER));
  if (label) {
    tick(c, s(CSS.width / 2 - 30), s(46), s(60), palette.red.getStyle());
    c.fillStyle = palette.line.getStyle();
    c.textAlign = "center";
    c.textBaseline = "top";
    c.font = `700 ${s(26)}px ${faces.display}`;
    c.fillText(label.toUpperCase(), s(CSS.width / 2), s(122));
  }
  return canvas;
}

/** A label printed in the display face, centred, ink on paper, for tabs and the calendar pad. */
export function drawLabel(
  palette: Palette,
  faces: Faces,
  { width, height, lines, band }: { width: number; height: number; lines: { text: string; size: number; y: number; red?: boolean }[]; band?: { height: number; text: string } },
) {
  const { canvas, c } = context(width, height);
  c.fillStyle = palette.sheet.getStyle();
  c.fillRect(0, 0, width, height);
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (band) {
    c.fillStyle = palette.red.getStyle();
    c.fillRect(0, 0, width, band.height);
    c.fillStyle = palette.sheet.getStyle();
    c.font = `700 ${band.height * 0.5}px ${faces.display}`;
    c.fillText(band.text, width / 2, band.height * 0.56);
  }
  for (const line of lines) {
    c.fillStyle = (line.red ? palette.red : palette.line).getStyle();
    c.font = `700 ${line.size}px ${faces.display}`;
    c.fillText(line.text, width / 2, line.y);
  }
  return canvas;
}

/** The calendar pad's page: the red STREAK band over the days, or the band alone on a poster's (`null`). */
export function drawPad(palette: Palette, faces: Faces, streak: number | null) {
  return drawLabel(palette, faces, {
    width: 256,
    height: 300,
    band: { height: 64, text: "STREAK" },
    lines:
      streak === null
        ? []
        : [
            { text: String(streak), size: streak > 99 ? 110 : 150, y: 178 },
            { text: streak === 1 ? "DAY" : "DAYS", size: 34, y: 268 },
          ],
  });
}

/**
 * Texture pixels per millimetre of the nameplate, the engraving's tracking and leading in em, and the plate height the
 * rule, screws and lettering are sized for (the desk's).
 */
const PLATE_PX = 6;
const PLATE_HEIGHT = 0.052;
const TRACKING = 0.08;
const LEADING = 1.18;

/**
 * The nameplate's nickel face, `plate` metres: the player's name engraved in the display face, tracked out and set by
 * `plateLayout` (one line, or two for a long name, never cut), inside an engraved rule, with a screw at each end. The
 * rule, screws and lettering grow with a taller plate.
 */
export async function drawNameplate(palette: Palette, faces: Faces, name: string, plate: { width: number; height: number }) {
  const [width, height] = [plate.width * 1000 * PLATE_PX, plate.height * 1000 * PLATE_PX];
  const grow = plate.height / PLATE_HEIGHT;
  const mm = (value: number) => value * PLATE_PX * grow;
  const font = (size: number) => `700 ${size}px ${faces.display}`;
  await loadFace(700, mm(12), faces.display);
  const { canvas, c } = context(Math.round(width), Math.round(height));
  const ink = palette.line.getStyle();
  c.fillStyle = palette.sheetShade.getStyle();
  c.fillRect(0, 0, width, height);
  c.strokeStyle = ink;
  c.lineWidth = mm(0.45);
  c.strokeRect(mm(2.4), mm(2.4), width - mm(4.8), height - mm(4.8));
  for (const x of [mm(6.5), width - mm(6.5)]) {
    c.fillStyle = ink;
    c.beginPath();
    c.arc(x, height / 2, mm(1.5), 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = palette.sheetShade.getStyle();
    c.lineWidth = mm(0.45);
    c.beginPath();
    c.moveTo(x - mm(1.1), height / 2 + mm(0.5));
    c.lineTo(x + mm(1.1), height / 2 - mm(0.5));
    c.stroke();
  }
  const unit = 100;
  c.font = font(unit);
  c.letterSpacing = `${unit * TRACKING}px`;
  const measure = (line: string) => (c.measureText(line).width - unit * TRACKING) / unit;
  const { lines, size } = plateLayout(name, measure, {
    width: width - mm(28),
    height: height - mm(12),
    size: mm(24),
    min: mm(14),
    leading: LEADING,
  });
  c.font = font(size);
  c.letterSpacing = `${size * TRACKING}px`;
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  const cap = c.measureText("H").actualBoundingBoxAscent;
  const step = size * LEADING;
  lines.forEach((line, index) => {
    const centre = height / 2 + (index - (lines.length - 1) / 2) * step;
    c.fillText(line, width / 2 + (size * TRACKING) / 2, centre + cap / 2);
  });
  return canvas;
}

/** Wraps `text` into lines no wider than `width` in the current font. */
function wrap(c: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && c.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/**
 * A case file's front cover, 2 px to the millimetre: manila, a typed paper label with the force, "CASE FILE" and the
 * title, and, once the case is closed, a red rubber stamp. Hard edges only.
 */
export async function drawFolder(palette: Palette, faces: Faces, { title, number, closed }: { title: string; number: number; closed: boolean }) {
  const [width, height] = [610, 456];
  await Promise.all([loadFace(700, 44, faces.display), loadFace(500, 20, faces.sans)]);
  const { canvas, c } = context(width, height);
  const ink = palette.line.getStyle();
  const red = palette.red.getStyle();
  c.fillStyle = palette.sheetShade.getStyle();
  c.fillRect(0, 0, width, height);
  const label = { x: 44, y: 48, w: 400, h: 236 };
  c.fillStyle = palette.sheet.getStyle();
  c.fillRect(label.x, label.y, label.w, label.h);
  c.strokeStyle = ink;
  c.lineWidth = 3;
  c.strokeRect(label.x, label.y, label.w, label.h);
  c.fillStyle = ink;
  c.textBaseline = "top";
  c.font = `500 20px ${faces.sans}`;
  c.fillText("CAMBRIDGE CITY POLICE", label.x + 18, label.y + 16);
  c.font = `700 30px ${faces.display}`;
  c.fillText(`CASE FILE No. ${number}`, label.x + 18, label.y + 44);
  c.fillRect(label.x + 18, label.y + 84, label.w - 36, 3);
  c.font = `700 34px ${faces.display}`;
  wrap(c, title.toUpperCase(), label.w - 36)
    .slice(0, 3)
    .forEach((line, index) => c.fillText(line, label.x + 18, label.y + 100 + index * 40));
  if (!closed) return canvas;
  c.save();
  c.translate(492, 296);
  c.rotate(-0.16);
  c.scale(0.82, 0.82);
  c.strokeStyle = red;
  c.lineWidth = 6;
  c.strokeRect(-118, -40, 236, 80);
  c.lineWidth = 2;
  c.strokeRect(-108, -30, 216, 60);
  c.fillStyle = red;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `700 46px ${faces.display}`;
  c.fillText("CLOSED", 0, 3);
  c.restore();
  return canvas;
}

/** A note found tucked away: the puzzle's title in the display face and its type, on paper folded once. */
export async function drawNote(palette: Palette, faces: Faces, { title, typeName }: { title: string; typeName: string }) {
  const [width, height] = [600, 420];
  await Promise.all([loadFace(700, 60, faces.display), loadFace(500, 30, faces.sans)]);
  const { canvas, c } = context(width, height);
  const ink = palette.line.getStyle();
  c.fillStyle = palette.sheet.getStyle();
  c.fillRect(0, 0, width, height);
  c.strokeStyle = ink;
  c.lineWidth = 4;
  c.strokeRect(2, 2, width - 4, height - 4);
  c.setLineDash([10, 8]);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, height / 2);
  c.lineTo(width, height / 2);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `700 60px ${faces.display}`;
  wrap(c, title.toUpperCase(), width - 60)
    .slice(0, 2)
    .forEach((line, index, all) => c.fillText(line, width / 2, height * 0.3 + (index - (all.length - 1) / 2) * 64));
  c.font = `500 30px ${faces.sans}`;
  c.fillText(typeName, width / 2, height * 0.72);
  c.fillStyle = palette.red.getStyle();
  c.fillRect(width / 2 - 40, height * 0.82, 80, 6);
  return canvas;
}

/** Texture pixels per millimetre of the torn label: 1000 px across, so it stays sharp in the hand. */
const LABEL_PX = 10;

/**
 * The exhibit label caught behind the jammed drawer: a manila card with the force's heading, its title and the
 * scrambled letters of the puzzle's own preview, in two rows when there are many, its foot torn away through the frame along `tornAt`, where the card's pale core shows.
 */
export async function drawTornLabel(sheet: Sheet, palette: Palette, faces: Faces) {
  const mm = (value: number) => value * LABEL_PX;
  const [width, height] = [mm(LABEL.width * 1000), mm(LABEL.length * 1000)];
  await Promise.all([loadFace(700, mm(13), faces.display), loadFace(500, mm(4), faces.sans)]);
  const { canvas, c } = context(width, height);
  const ink = palette.line.getStyle();
  c.fillStyle = palette.sheetShade.getStyle();
  c.fillRect(0, 0, width, height);
  c.strokeStyle = ink;
  c.lineWidth = mm(0.7);
  c.strokeRect(mm(3.5), mm(3.5), width - mm(7), height);
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.letterSpacing = `${mm(0.4)}px`;
  c.font = `500 ${mm(4.4)}px ${faces.sans}`;
  c.fillText("CAMBRIDGE CITY POLICE", width / 2, mm(10));
  c.letterSpacing = "0px";
  const title = fit(c, sheet.title.toUpperCase(), (size) => `700 ${size}px ${faces.display}`, mm(16), width - mm(14));
  c.fillText(title, width / 2, mm(24));
  c.fillRect(mm(7), mm(26.6), width - mm(14), mm(0.9));
  const preview = await previewOf(sheet.id);
  const tiles = Array.from(preview?.querySelectorAll("text") ?? [], (text) => (text.textContent ?? "").trim().toUpperCase());
  const perRow = tiles.length > 8 ? Math.ceil(tiles.length / 2) : tiles.length;
  const gap = mm(1.1);
  const size = Math.min(mm(9.2), (width - mm(16) + gap) / Math.max(1, perRow) - gap);
  const from = (width - perRow * (size + gap) + gap) / 2;
  c.textBaseline = "middle";
  c.lineWidth = mm(0.5);
  c.font = `700 ${size * 0.78}px ${faces.display}`;
  tiles.forEach((letter, i) => {
    const [x, y] = [from + (i % perRow) * (size + gap), mm(29.8) + Math.floor(i / perRow) * (size + gap)];
    c.fillStyle = palette.sheet.getStyle();
    c.fillRect(x, y, size, size);
    c.strokeRect(x, y, size, size);
    c.fillStyle = ink;
    c.fillText(letter, x + size / 2, y + size * 0.56);
  });
  c.fillStyle = palette.sheet.getStyle();
  c.beginPath();
  c.moveTo(0, height);
  for (let x = 0; x <= width; x += 5) {
    const fibre = 1.9 + 0.7 * Math.sin(x * 0.045) + 0.5 * Math.sin(x * 0.13 + 1) + 0.3 * Math.sin(x * 0.31);
    c.lineTo(x, height - mm(tornAt(x / width) * 1000 + fibre));
  }
  c.lineTo(width, height);
  c.fill();
  return canvas;
}

const GRID_CELLS = 15;
/** Blocks beyond the lattice (mirrored through the centre), so no light is shorter than three. */
const EXTRA_BLACK: [number, number][] = [[0, 6], [4, 6], [6, 4], [4, 10]];
const CLUES = [
  "Bird found in a pigeonhole (5)",
  "Sailor turns up for a drink (3)",
  "Composer's work, nothing less (4)",
  "Quiet river runs through Kent (7)",
  "Chess piece in the open (4)",
  "Rising star in a cold month (6)",
  "Turn over a new leaf (5)",
  "Gear changes, as does rage (4)",
  "Paper round finished early (5)",
  "Ink spilt on a bishop's sleeve (6)",
];

/**
 * Wrapping paper cut from a newspaper's crossword page, 1024 x 1024: a blocked 15 x 15 grid (black where odd rows meet
 * odd columns and a few more in rotational symmetry) with its clue numbers, and neutral clues set in columns beside
 * and below it. One page is one tile; the parcel lays it on with box-projected UVs.
 */
export async function drawWrapping(palette: Palette, faces: Faces) {
  await Promise.all([loadFace(700, 22, faces.display), loadFace(400, 17, faces.sans)]);
  const size = 1024;
  const margin = 32;
  const cell = 40;
  const grid = cell * GRID_CELLS;
  const { canvas, c } = context(size, size);
  const ink = palette.line.getStyle();
  c.fillStyle = palette.sheet.getStyle();
  c.fillRect(0, 0, size, size);

  const last = GRID_CELLS - 1;
  const extra = new Set(EXTRA_BLACK.flatMap(([r, k]) => [`${r},${k}`, `${last - r},${last - k}`]));
  const black = (r: number, k: number) => (r % 2 === 1 && k % 2 === 1) || extra.has(`${r},${k}`);
  const white = (r: number, k: number) => r >= 0 && k >= 0 && r <= last && k <= last && !black(r, k);
  c.fillStyle = ink;
  c.textBaseline = "top";
  c.font = `400 11px ${faces.sans}`;
  let number = 0;
  for (let r = 0; r <= last; r++)
    for (let k = 0; k <= last; k++) {
      const [x, y] = [margin + k * cell, margin + r * cell];
      if (black(r, k)) {
        c.fillRect(x, y, cell, cell);
        continue;
      }
      const across = !white(r, k - 1) && white(r, k + 1);
      const down = !white(r - 1, k) && white(r + 1, k);
      if (across || down) c.fillText(String(++number), x + 3, y + 3);
    }
  c.strokeStyle = ink;
  c.lineWidth = 3;
  for (let i = 0; i <= GRID_CELLS; i++) {
    c.beginPath();
    c.moveTo(margin + i * cell, margin);
    c.lineTo(margin + i * cell, margin + grid);
    c.moveTo(margin, margin + i * cell);
    c.lineTo(margin + grid, margin + i * cell);
    c.stroke();
  }
  c.lineWidth = 6;
  c.strokeRect(margin, margin, grid, grid);

  const column = (heading: string, x: number, top: number, bottom: number, from: number) => {
    c.font = `700 22px ${faces.display}`;
    c.fillText(heading, x, top);
    c.font = `400 17px ${faces.sans}`;
    let n = from;
    for (let y = top + 36; y < bottom; y += 26) {
      c.fillText(`${n} ${CLUES[n % CLUES.length]}`, x, y);
      n += 2;
    }
  };
  c.save();
  c.beginPath();
  c.rect(margin + grid + 24, 0, size - (margin + grid + 24), size);
  c.rect(0, margin + grid + 20, size, size);
  c.clip();
  column("ACROSS", margin + grid + 24, margin, margin + grid, 1);
  column("DOWN", margin, margin + grid + 28, size - 10, 2);
  column("", margin + grid / 2 + 12, margin + grid + 28, size - 10, 13);
  c.restore();
  c.fillRect(margin + grid / 2, margin + grid + 28, 2, size - margin - grid - 40);
  return canvas;
}

/** A parcel's tag, 160 x 96: paper, ruled, a punched hole, and the player's first name in the display face. */
export async function drawTag(palette: Palette, faces: Faces, name: string) {
  const [width, height] = [160, 96];
  await loadFace(700, 40, faces.display);
  const { canvas, c } = context(width, height);
  const ink = palette.line.getStyle();
  c.fillStyle = palette.sheet.getStyle();
  c.fillRect(0, 0, width, height);
  c.strokeStyle = ink;
  c.lineWidth = 4;
  c.strokeRect(2, 2, width - 4, height - 4);
  c.beginPath();
  c.arc(22, height / 2, 7, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const first = firstName(name).toUpperCase();
  const shown = fit(c, first, (size) => `700 ${size}px ${faces.display}`, 40, width - 56);
  c.fillText(shown, width / 2 + 14, height / 2 + 3);
  return canvas;
}

/**
 * The Snowed-In Case's file cover, in the dress of the page's file (T242): the grey board with its two spine rules,
 * and the typed hotel label (over-line, rule, the title on three lines) set large enough to read on the desk at 1024 and on
 * the easel at 360. Under the title, seven ruled boxes, one per step (a ruled diagonal: not out; empty: out; a red tick:
 * solved) and the state's `line`, or, once closed, the red double-ruled CLOSED stamp. The right of the board is bare,
 * for the cord. Drawn at 640 x 480 units (2 to the millimetre), `scale` times over.
 */
export async function drawTrailCover(
  palette: Palette,
  faces: Faces,
  { released, solved, line, scale = 1.5 }: { released: number; solved: number; line: string | null; scale?: number },
) {
  const [width, height] = [640, 480];
  await Promise.all([loadFace(700, 60, faces.display), loadFace(300, 24, faces.display), loadFace(600, 18, faces.sans)]);
  const { canvas, c } = context(width * scale, height * scale);
  c.scale(scale, scale);
  const ink = palette.line.getStyle();
  const red = palette.red.getStyle();
  c.fillStyle = palette.sheetShade.getStyle();
  c.fillRect(0, 0, width, height);
  c.fillStyle = ink;
  c.globalAlpha = 0.22;
  c.fillRect(22, 0, 2.5, height);
  c.fillRect(29, 0, 1.2, height);

  const label = { x: 48, y: 26, w: 456, h: 428 };
  c.fillRect(label.x + 7, label.y + 7, label.w, label.h);
  c.globalAlpha = 1;
  c.fillStyle = palette.sheet.getStyle();
  c.fillRect(label.x, label.y, label.w, label.h);
  c.strokeStyle = ink;
  c.lineWidth = 4;
  c.strokeRect(label.x, label.y, label.w, label.h);
  c.lineWidth = 1.6;
  c.strokeRect(label.x + 10, label.y + 10, label.w - 20, label.h - 20);

  const left = label.x + 30;
  const span = label.w - 60;
  c.fillStyle = ink;
  c.textBaseline = "alphabetic";
  c.letterSpacing = "0.5px";
  c.fillText(fit(c, COVER_LABEL.over.toUpperCase(), (size) => `700 ${size}px ${faces.display}`, 30, span), left, label.y + 50);
  c.letterSpacing = "1px";
  c.fillRect(left, label.y + 64, span, 4);
  const title = COVER_LABEL.title.map((word) => word.toUpperCase());
  const longest = title.reduce((a, b) => (b.length > a.length ? b : a));
  fit(c, longest, (size) => `700 ${size}px ${faces.display}`, 66, span);
  const titleSize = Number(/([\d.]+)px/.exec(c.font)?.[1] ?? 66);
  title.forEach((word, index) => c.fillText(word, left, label.y + 68 + titleSize * (index + 1)));

  const box = 42;
  const gap = (span - 7 * box) / 6;
  const row = label.y + 68 + titleSize * 3 + 26;
  c.letterSpacing = "0px";
  for (let step = 0; step < 7; step++) {
    const x = left + step * (box + gap);
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.strokeRect(x, row, box, box);
    if (step >= released) {
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, row + box);
      c.lineTo(x + box, row);
      c.stroke();
    } else if (step < solved) {
      tick(c, x + box * 0.12, row + box * 0.1, box * 0.76, red);
    }
  }
  if (line !== null) {
    c.fillStyle = ink;
    c.letterSpacing = "1px";
    const shown = fit(c, line.toUpperCase(), (size) => `700 ${size}px ${faces.display}`, 44, span);
    c.fillText(shown, left, row + box + 56);
    return canvas;
  }
  c.save();
  c.translate(left + span / 2, label.y + label.h - 38);
  c.rotate((-8 * Math.PI) / 180);
  c.strokeStyle = red;
  c.lineWidth = 8;
  c.strokeRect(-150, -40, 300, 80);
  c.lineWidth = 2.5;
  c.strokeRect(-139, -29, 278, 58);
  c.fillStyle = red;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.letterSpacing = "5px";
  c.font = `700 56px ${faces.display}`;
  c.fillText("CLOSED", 2, 3);
  c.restore();
  return canvas;
}
