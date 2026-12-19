import { CanvasTexture, SRGBColorSpace } from "three";
import { readableCssRules } from "@/utils/readable-css-rules";
import { rangeCovers } from "@/utils/unicode-range";

const INLINED = [
  "fill",
  "stroke",
  "stroke-width",
  "stroke-dasharray",
  "stroke-linecap",
  "stroke-linejoin",
  "opacity",
  "fill-opacity",
  "stroke-opacity",
  "paint-order",
  "font-family",
  "font-size",
  "font-weight",
  "text-transform",
  "text-anchor",
  "dominant-baseline",
  "display",
] as const;

/** The box and paint of HTML in a `<foreignObject>` (a masked scene engraving), which its classes gave it. */
const HTML_INLINED = [
  "display",
  "position",
  "top",
  "left",
  "width",
  "height",
  "color",
  "background-color",
  "mask-image",
  "mask-size",
  "mask-repeat",
] as const;

/** Copies the computed paint of every node onto the clone, since an SVG drawn as an image sees no stylesheet. */
function inlineStyles(source: Element, target: Element, weight: number) {
  const computed = getComputedStyle(source);
  const value = (name: string) => {
    const raw = computed.getPropertyValue(name);
    if (name !== "stroke-width" || weight === 1) return raw;
    const width = parseFloat(raw);
    return Number.isNaN(width) ? raw : `${width * weight}px`;
  };
  target.setAttribute(
    "style",
    (source instanceof HTMLElement ? HTML_INLINED : INLINED).map((name) => `${name}:${value(name)}`).join(";"),
  );
  target.removeAttribute("class");
  Array.from(source.children).forEach((child, index) => {
    const twin = target.children[index];
    if (twin) inlineStyles(child, twin, weight);
  });
}

const fileCache = new Map<string, Promise<string>>();

function toDataUri(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** A file (a font, an image) as a data URI, fetched once. A failed fetch throws and is not kept, so the next draw retries. */
function fileDataUri(url: string) {
  const cached = fileCache.get(url);
  if (cached) return cached;
  const job = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      return response.blob();
    })
    .then(toDataUri);
  job.catch(() => fileCache.delete(url));
  fileCache.set(url, job);
  return job;
}

const URL_IN_CSS = /url\(["']?([^"')]+)["']?\)/;

/**
 * Inlines every file the clone points at (an `<image>`'s href, a mask's CSS `url()`) as a data URI,
 * since an SVG drawn as an image loads nothing outside itself and draws those as blank.
 */
async function inlineFiles(clone: SVGSVGElement) {
  const external = (url: string) => !url.startsWith("data:") && !url.startsWith("#");
  const jobs = Array.from(clone.querySelectorAll("image"), async (image) => {
    const href = image.getAttribute("href") ?? image.getAttribute("xlink:href");
    if (!href || !external(href)) return;
    image.setAttribute("href", await fileDataUri(new URL(href, location.href).href));
    image.removeAttribute("xlink:href");
  });
  const styled = Array.from(clone.querySelectorAll<HTMLElement | SVGElement>("[style]"), async (node) => {
    const match = URL_IN_CSS.exec(node.style.getPropertyValue("mask-image"));
    if (!match || !external(match[1])) return;
    node.style.setProperty("mask-image", `url("${await fileDataUri(new URL(match[1], location.href).href)}")`);
  });
  await Promise.all([...jobs, ...styled]);
}

const NAMED_WEIGHTS: Record<string, number> = { normal: 400, bold: 700 };

/** Whether a face's `font-weight` (one weight or a variable range) includes any of `weights`. */
function weightCovers(value: string, weights: ReadonlySet<number>) {
  const [from, to = from] = (value || "400").split(" ").map((part) => NAMED_WEIGHTS[part] ?? Number(part));
  return Array.from(weights).some((weight) => weight >= from && weight <= to);
}

type FamilyUse = { text: string; weights: Set<number> };

/**
 * The `@font-face` rules of one family that draw any of its text, with their file inlined as a data URI: only the
 * faces of the weights it uses, or every weight when none matches so the browser can pick the nearest. Faces are
 * matched on their parsed `unicode-range`, since browsers report it shortened (`U+0-FF`), not as the stylesheet wrote it.
 */
async function fontFaceCss(family: string, { text, weights }: FamilyUse) {
  const rules: CSSFontFaceRule[] = [];
  for (const rule of readableCssRules(document.styleSheets)) {
    if (!(rule instanceof CSSFontFaceRule)) continue;
    const name = rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim();
    if (name === family && rangeCovers(rule.style.getPropertyValue("unicode-range"), text)) rules.push(rule);
  }
  const weighted = rules.filter((rule) => weightCovers(rule.style.getPropertyValue("font-weight"), weights));
  const css = await Promise.all(
    (weighted.length > 0 ? weighted : rules).map(async (rule) => {
      const match = URL_IN_CSS.exec(rule.style.getPropertyValue("src"));
      if (!match) return "";
      const uri = await fileDataUri(new URL(match[1], rule.parentStyleSheet?.href ?? location.href).href);
      const range = rule.style.getPropertyValue("unicode-range");
      return `@font-face{font-family:"${family}";font-weight:${rule.style.getPropertyValue("font-weight") || "400"};${range ? `unicode-range:${range};` : ""}src:url(${uri})}`;
    }),
  );
  return css.join("");
}

let runs = 0;

export type RasterTiming = { inline: number; decode: number; draw: number };

/**
 * Rasterises a mounted preview `<svg>` to a canvas of `width x height` with the paper fill behind it. `weight`
 * multiplies every stroke, so a preview drawn small keeps lines that read.
 */
export async function rasterise(
  svg: SVGSVGElement,
  { width, height, embedFonts, paper, weight = 1 }: { width: number; height: number; embedFonts: boolean; paper: string; weight?: number },
) {
  const t0 = performance.now();
  const clone = svg.cloneNode(true) as SVGSVGElement;
  inlineStyles(svg, clone, weight);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  await inlineFiles(clone);
  if (embedFonts) {
    const families = new Map<string, FamilyUse>();
    for (const node of Array.from(clone.querySelectorAll<SVGElement>("text, tspan"))) {
      const family = node.style.fontFamily.split(",")[0].replace(/["']/g, "").trim();
      const use = families.get(family) ?? { text: "", weights: new Set<number>() };
      use.text += node.textContent ?? "";
      use.weights.add(Number(node.style.fontWeight) || 400);
      families.set(family, use);
    }
    const css = (await Promise.all(Array.from(families, ([family, use]) => fontFaceCss(family, use)))).join("");
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = css;
    clone.prepend(style);
  }
  const markup = `${new XMLSerializer().serializeToString(clone)}<!--${runs++}-->`;
  const t1 = performance.now();
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  await image.decode();
  const t2 = performance.now();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no 2d context");
  context.fillStyle = paper;
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  context.getImageData(0, 0, 1, 1);
  const t3 = performance.now();
  return {
    canvas,
    timing: { inline: t1 - t0, decode: t2 - t1, draw: t3 - t2 } satisfies RasterTiming,
  };
}

export function textureOf(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
