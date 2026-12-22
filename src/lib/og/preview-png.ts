import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { ReactNode } from "react";
import { Resvg } from "@resvg/resvg-js";
import { themeColors } from "@/config/theme-colors";
import { svgMarkup } from "@/utils/svg-markup";

const fontFile = (name: string) => path.join(process.cwd(), "src/app/fonts", name);

/** The Paper theme's colours for the token classes the previews draw with; a rasteriser has no Tailwind. */
const tokenCss = [
  ...Object.entries(themeColors).flatMap(([name, hex]) => [
    `.fill-${name}{fill:${hex}}`,
    `.stroke-${name}{stroke:${hex}}`,
  ]),
  `.fill-foreground,.fill-card-foreground,.fill-current{fill:${themeColors.ink}}`,
  `.fill-background,.fill-card,.fill-primary-foreground{fill:${themeColors.paper}}`,
  `.fill-primary{fill:${themeColors["ludwig-red"]}}`,
  `.stroke-foreground{stroke:${themeColors.ink}}`,
  ".fill-none{fill:none}",
  ".stroke-transparent{stroke:none}",
  ".font-mono{font-family:'JetBrains Mono'}",
  ".font-sans{font-family:'Josefin Sans'}",
  ".font-display{font-family:'Josefin Sans'}",
  ".font-bold{font-weight:700}",
].join("");

const tokenVars = Object.fromEntries(
  Object.entries(themeColors).map(([name, hex]) => [`--color-${name}`, hex]),
);

const IMAGE_TYPES: Record<string, string> = { ".png": "image/png", ".svg": "image/svg+xml" };

/**
 * A file in `public/` that a preview's `<image>` names, as a data URI, since the rasteriser fetches nothing. Throws on a
 * format it does not decode: a WebP would draw blank without an error.
 */
function publicFile(href: string) {
  const type = IMAGE_TYPES[path.extname(href)];
  if (!type) throw new Error(`the rasteriser cannot draw ${href}`);
  return `data:${type};base64,${readFileSync(path.join(process.cwd(), "public", href)).toString("base64")}`;
}

/**
 * Rasterises a puzzle preview (its unsolved starting state, drawn from the payload alone) on a paper sheet,
 * as a PNG data URL for an `ImageResponse`. Text is drawn with the brand's mono and display faces, and images from
 * `public/` are inlined. Throws on a preview it cannot draw (HTML in a `<foreignObject>`, a missing file).
 */
export function previewPng(preview: ReactNode, width: number, height: number) {
  const drawn = svgMarkup(preview, tokenVars);
  if (drawn.includes("<foreignObject")) throw new Error("the rasteriser cannot draw HTML in a <foreignObject>");
  const markup = drawn.replace(/(<image\b[^>]*? href=")(\/[^"]*)"/g, (_, before: string, href: string) => `${before}${publicFile(href)}"`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><style>${tokenCss}</style><rect width="${width}" height="${height}" fill="${themeColors.paper}"/>${markup.replace("<svg", '<svg width="100%" height="100%"')}</svg>`;
  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: {
      loadSystemFonts: false,
      fontFiles: [
        fontFile("jetbrains-mono-700.ttf"),
        fontFile("josefin-sans-300.ttf"),
        fontFile("josefin-sans-700.ttf"),
      ],
      defaultFontFamily: "JetBrains Mono",
    },
  })
    .render()
    .asPng();
  return `data:image/png;base64,${png.toString("base64")}`;
}
