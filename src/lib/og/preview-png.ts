import "server-only";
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

/**
 * Rasterises a puzzle preview (its unsolved starting state, drawn from the payload alone) on a paper sheet,
 * as a PNG data URL for an `ImageResponse`. Text is drawn with the brand's mono and display faces. Null for a preview
 * that embeds an image or HTML (spot the difference, the pictogram cipher), which the rasteriser cannot fetch.
 */
export function previewPng(preview: ReactNode, width: number, height: number) {
  const markup = svgMarkup(preview, tokenVars);
  if (/<(image|foreignObject)\b/.test(markup)) return null;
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
