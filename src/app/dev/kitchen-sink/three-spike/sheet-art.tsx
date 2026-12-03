import { createRoot } from "react-dom/client";
import type { Palette } from "@/components/three/palette";
import type { Fixture } from "./preview-fixtures";
import { rasterise } from "@/components/three/rasterise";

/** CSS pixels of a sheet at 1x; textures are drawn at a multiple of this. */
export const CSS = { width: 256, height: 192, pad: 8, title: 34 } as const;

/** The printed border in sheet CSS pixels: about 1 px on the desk and 3 px held, either side of the house 2 px. */
const BORDER = 1.25;

/** Draws a sheet: paper, ink border, the title in the display face, and the rasterised preview. */
export async function composeSheet(
  svg: SVGSVGElement,
  fixture: Fixture,
  palette: Palette,
  { scale, embedFonts, display }: { scale: number; embedFonts: boolean; display: string },
) {
  await document.fonts.load(`700 ${18 * scale}px ${display.split(",")[0]}`).catch(() => []);
  const paper = `#${palette.sheet.getHexString()}`;
  const ink = `#${palette.line.getHexString()}`;
  const innerW = (CSS.width - 2 * CSS.pad - 4) * scale;
  const innerH = (CSS.height - CSS.pad - CSS.title - 2) * scale;
  const { canvas: art, timing } = await rasterise(svg, { width: innerW, height: innerH, embedFonts, paper });
  const out = document.createElement("canvas");
  out.width = CSS.width * scale;
  out.height = CSS.height * scale;
  const c = out.getContext("2d");
  if (!c) throw new Error("no 2d context");
  c.fillStyle = paper;
  c.fillRect(0, 0, out.width, out.height);
  c.strokeStyle = ink;
  c.lineWidth = BORDER * scale;
  c.strokeRect((BORDER / 2) * scale, (BORDER / 2) * scale, out.width - BORDER * scale, out.height - BORDER * scale);
  c.fillStyle = ink;
  c.font = `700 ${18 * scale}px ${display}`;
  c.textBaseline = "top";
  c.fillText(fixture.title.toUpperCase(), (CSS.pad + 2) * scale, (CSS.pad + 2) * scale);
  c.drawImage(art, (CSS.pad + 2) * scale, (CSS.title + 2) * scale);
  return { canvas: out, timing };
}

/** Waits for React to commit the preview: at least two frames, and up to two seconds on a busy page (two frames alone sometimes came back empty). */
function mounted(box: HTMLElement) {
  return new Promise<SVGSVGElement | null>((resolve) => {
    const started = performance.now();
    const look = () => {
      const svg = box.querySelector("svg");
      if (svg || performance.now() - started > 2000) resolve(svg);
      else requestAnimationFrame(look);
    };
    requestAnimationFrame(() => requestAnimationFrame(look));
  });
}

/** Mounts a fixture's preview off-screen, draws its sheet and unmounts it. */
export async function drawSheet(fixture: Fixture, palette: Palette, scale: number) {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = "position:fixed;left:-9999px;top:0;width:240px;height:140px";
  const title = document.createElement("span");
  title.className = "font-display font-bold";
  host.append(title);
  const box = document.createElement("div");
  box.style.cssText = "width:240px;height:140px";
  host.append(box);
  document.body.append(host);
  const root = createRoot(box);
  root.render(fixture.preview());
  try {
    const svg = await mounted(box);
    if (!svg) throw new Error(`no preview svg for ${fixture.key}`);
    return await composeSheet(svg, fixture, palette, {
      scale,
      embedFonts: true,
      display: getComputedStyle(title).fontFamily,
    });
  } finally {
    root.unmount();
    host.remove();
  }
}
