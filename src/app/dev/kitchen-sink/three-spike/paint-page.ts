import { rasterise } from "@/components/three/rasterise";

type Op =
  | { kind: "box"; x: number; y: number; w: number; h: number; colour: string; dotted?: boolean }
  | { kind: "text"; x: number; y: number; text: string; font: string; colour: string; spacing: string; ascent: number }
  | { kind: "svg"; svg: SVGSVGElement; x: number; y: number; w: number; h: number };

const visible = (colour: string) => colour !== "transparent" && !/rgba\(.*,\s*0\)$/.test(colour);

function hidden(element: Element, style: CSSStyleDeclaration) {
  if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return true;
  if (style.clip !== "auto" && style.clip !== "") return true;
  return element.getAttribute("role") === "tooltip";
}

let measuring: CanvasRenderingContext2D | null = null;
const context = () => (measuring ??= document.createElement("canvas").getContext("2d"));

/** The words of a text node with their boxes, so a line drawn in canvas lands where the browser set it. */
function words(node: Text, origin: DOMRect, style: CSSStyleDeclaration, ops: Op[]) {
  const content = node.data;
  const range = document.createRange();
  const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const measure = context();
  if (!measure) return;
  measure.font = font;
  const ascent = measure.measureText("Hg").fontBoundingBoxAscent;
  const upper = style.textTransform === "uppercase";
  for (const match of content.matchAll(/\S+/g)) {
    range.setStart(node, match.index);
    range.setEnd(node, match.index + match[0].length);
    const box = range.getClientRects()[0];
    if (!box || box.width === 0) continue;
    ops.push({
      kind: "text",
      x: box.left - origin.left,
      y: box.top - origin.top + (box.height - ascent - measure.measureText("Hg").fontBoundingBoxDescent) / 2 + ascent,
      text: upper ? match[0].toUpperCase() : match[0],
      font,
      colour: style.color,
      spacing: style.letterSpacing === "normal" ? "0px" : style.letterSpacing,
      ascent,
    });
  }
}

function borders(rect: DOMRect, origin: DOMRect, style: CSSStyleDeclaration, ops: Op[]) {
  const x = rect.left - origin.left;
  const y = rect.top - origin.top;
  const sides = [
    ["Top", x, y, rect.width, parseFloat(style.borderTopWidth)],
    ["Bottom", x, y + rect.height - parseFloat(style.borderBottomWidth), rect.width, parseFloat(style.borderBottomWidth)],
    ["Left", x, y, parseFloat(style.borderLeftWidth), rect.height],
    ["Right", x + rect.width - parseFloat(style.borderRightWidth), y, parseFloat(style.borderRightWidth), rect.height],
  ] as const;
  for (const [side, bx, by, w, h] of sides) {
    const kind = style.getPropertyValue(`border-${side.toLowerCase()}-style`);
    if (kind === "none" || w === 0 || h === 0) continue;
    ops.push({ kind: "box", x: bx, y: by, w, h, colour: style.getPropertyValue(`border-${side.toLowerCase()}-color`), dotted: kind === "dotted" });
  }
}

function collect(element: Element, origin: DOMRect, ops: Op[], root = false) {
  const style = getComputedStyle(element);
  if (!root && hidden(element, style)) return;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 1 && rect.height <= 1) return;
  if (element instanceof SVGSVGElement) {
    ops.push({ kind: "svg", svg: element, x: rect.left - origin.left, y: rect.top - origin.top, w: rect.width, h: rect.height });
    return;
  }
  if (visible(style.backgroundColor)) {
    ops.push({ kind: "box", x: rect.left - origin.left, y: rect.top - origin.top, w: rect.width, h: rect.height, colour: style.backgroundColor });
  }
  borders(rect, origin, style, ops);
  for (const child of Array.from(element.childNodes)) {
    if (child instanceof Text) words(child, origin, style, ops);
    else if (child instanceof Element) collect(child, origin, ops);
  }
}

/**
 * Paints a laid-out page of the book into a canvas of `width x height` CSS px at `scale`, with the page at `offset`:
 * boxes, borders and words where the browser set them (read with the page's transform taken off for the read), and each
 * `<svg>` through `rasterise` with its fonts embedded. Only what a printed page uses; it is not a general HTML renderer.
 */
export async function paintPage(page: HTMLElement, { width, height, offset, scale, paper }: { width: number; height: number; offset: number; scale: number; paper: string }) {
  const transform = page.style.transform;
  page.style.transform = "none";
  const origin = page.getBoundingClientRect();
  const ops: Op[] = [];
  collect(page, origin, ops, true);
  page.style.transform = transform;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const c = canvas.getContext("2d");
  if (!c) throw new Error("no 2d context");
  c.fillStyle = paper;
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.scale(scale, scale);
  c.translate(offset, 0);
  const svgs = await Promise.all(
    ops.map((op) =>
      op.kind === "svg"
        ? rasterise(op.svg, { width: Math.round(op.w * scale), height: Math.round(op.h * scale), embedFonts: true, paper: "rgba(0,0,0,0)" }).then((r) => r.canvas)
        : null,
    ),
  );
  ops.forEach((op, i) => {
    if (op.kind === "box") {
      c.fillStyle = op.colour;
      if (!op.dotted) c.fillRect(op.x, op.y, op.w, op.h);
      else {
        const dot = Math.min(op.w, op.h);
        for (let along = 0; along < Math.max(op.w, op.h); along += dot * 2) {
          if (op.w > op.h) c.fillRect(op.x + along, op.y, dot, dot);
          else c.fillRect(op.x, op.y + along, dot, dot);
        }
      }
    } else if (op.kind === "text") {
      c.font = op.font;
      c.fillStyle = op.colour;
      c.letterSpacing = op.spacing;
      c.textBaseline = "alphabetic";
      c.fillText(op.text, op.x, op.y);
    } else {
      const image = svgs[i];
      if (image) c.drawImage(image, op.x, op.y, op.w, op.h);
    }
  });
  return canvas;
}
