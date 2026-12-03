import { CanvasTexture, SRGBColorSpace } from "three";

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
  "text-anchor",
  "dominant-baseline",
  "display",
] as const;

/** Copies the computed paint of every node onto the clone, since an SVG drawn as an image sees no stylesheet. */
function inlineStyles(source: Element, target: Element, weight: number) {
  const computed = getComputedStyle(source);
  const value = (name: (typeof INLINED)[number]) => {
    const raw = computed.getPropertyValue(name);
    if (name !== "stroke-width" || weight === 1) return raw;
    const width = parseFloat(raw);
    return Number.isNaN(width) ? raw : `${width * weight}px`;
  };
  target.setAttribute(
    "style",
    INLINED.map((name) => `${name}:${value(name)}`).join(";"),
  );
  target.removeAttribute("class");
  Array.from(source.children).forEach((child, index) => {
    const twin = target.children[index];
    if (twin) inlineStyles(child, twin, weight);
  });
}

const fontCache = new Map<string, Promise<string>>();

function toDataUri(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** The `@font-face` rules of one family with their file inlined as a data URI (latin subset only), cached. */
function fontFaceCss(family: string) {
  const cached = fontCache.get(family);
  if (cached) return cached;
  const job = (async () => {
    const rules: CSSFontFaceRule[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      for (const rule of Array.from(sheet.cssRules)) {
        if (!(rule instanceof CSSFontFaceRule)) continue;
        const name = rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim();
        const range = rule.style.getPropertyValue("unicode-range");
        if (name === family && (!range || /U\+0000-00FF/i.test(range))) rules.push(rule);
      }
    }
    const css = await Promise.all(
      rules.map(async (rule) => {
        const sheetUrl = rule.parentStyleSheet?.href ?? location.href;
        const match = /url\(["']?([^"')]+)["']?\)/.exec(rule.style.getPropertyValue("src"));
        if (!match) return "";
        const blob = await (await fetch(new URL(match[1], sheetUrl))).blob();
        return `@font-face{font-family:"${family}";font-weight:${rule.style.getPropertyValue("font-weight") || "400"};src:url(${await toDataUri(blob)})}`;
      }),
    );
    return css.join("");
  })();
  fontCache.set(family, job);
  return job;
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
  if (embedFonts) {
    const families = new Set(
      Array.from(clone.querySelectorAll("text"), (node) =>
        node.style.fontFamily.split(",")[0].replace(/["']/g, "").trim(),
      ),
    );
    const css = (await Promise.all([...families].map(fontFaceCss))).join("");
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
