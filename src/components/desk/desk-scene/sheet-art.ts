import type { Palette } from "@/components/three/palette";
import { rasterise } from "@/components/three/rasterise";
import type { Sheet } from "./model";
import { plateLayout } from "./nameplate";

/** A sheet's layout in CSS pixels at 1x (the 4:3 of `SHEET`); textures are drawn at a multiple of this. */
const CSS = { width: 256, height: 192, pad: 10, art: { gap: 6, bottom: 162 }, footer: 177 } as const;
/** The title's size in CSS pixels: larger on the small desk copy, where the title has to say what the sheet is. */
export const TITLE = { desk: 23, held: 18 } as const;
/** The printed border: about 1 px on the desk and 3 px held, either side of the house 2 px. */
const BORDER = 1.25;
const DIFFICULTY_CELLS = 5;

export type Faces = { display: string; sans: string };

/** The page's display and body faces, as the browser resolved their `next/font` families. */
export function readFaces(): Faces {
  const probe = (className: string) => {
    const span = document.createElement("span");
    span.className = className;
    span.hidden = true;
    document.body.append(span);
    const family = getComputedStyle(span).fontFamily;
    span.remove();
    return family;
  };
  return { display: probe("font-display"), sans: probe("font-sans") };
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
const loadFace = (weight: number, size: number, families: string) =>
  document.fonts.load(`${weight} ${size}px ${families.split(",")[0]}`).catch(() => []);

function context(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("no 2d context");
  return { canvas, c };
}

/** Sets `font` at the largest size up to `size` at which `text` fits `width`. */
function fit(c: CanvasRenderingContext2D, text: string, font: (size: number) => string, size: number, width: number) {
  let at = size;
  c.font = font(at);
  while (at > size * 0.6 && c.measureText(text).width > width) {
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
 * strokes for the small desk copy; `title` is its size (`TITLE`).
 */
export async function drawSheet(sheet: Sheet, palette: Palette, faces: Faces, { scale, weight, title: titleSize }: { scale: number; weight: number; title: number }) {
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
  const titleWidth = CSS.width - 2 * CSS.pad - (sheet.solved ? tickSize + 6 : 0);
  c.fillStyle = ink;
  c.textBaseline = "top";
  const title = fit(c, sheet.title.toUpperCase(), (size) => `700 ${s(size)}px ${faces.display}`, titleSize, s(titleWidth));
  c.fillText(title, s(CSS.pad), s(CSS.pad + 1));
  if (sheet.solved) tick(c, s(CSS.width - CSS.pad - tickSize), s(CSS.pad - 1), s(tickSize), red);

  const svg = await previewOf(sheet.id);
  if (svg) {
    const width = s(CSS.width - 2 * CSS.pad);
    const top = CSS.pad + titleSize + CSS.art.gap;
    const height = s(CSS.art.bottom - top);
    const { canvas: art } = await rasterise(svg, { width, height, embedFonts: true, paper, weight });
    c.drawImage(art, s(CSS.pad), s(top));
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

/** Texture pixels per millimetre of the nameplate, and the engraving's tracking and leading in em. */
const PLATE_PX = 6;
const TRACKING = 0.08;
const LEADING = 1.18;

/**
 * The nameplate's nickel face, `plate` metres: the player's name engraved in the display face, tracked out and set by
 * `plateLayout` (one line, or two for a long name, never cut), inside an engraved rule, with a screw at each end.
 */
export async function drawNameplate(palette: Palette, faces: Faces, name: string, plate: { width: number; height: number }) {
  const mm = (value: number) => value * PLATE_PX;
  const [width, height] = [mm(plate.width * 1000), mm(plate.height * 1000)];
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
