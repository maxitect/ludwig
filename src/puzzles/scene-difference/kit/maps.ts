import { CanvasTexture, type Color, RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader } from "three";
import type { Palette } from "@/components/three/palette";

/**
 * CC0 colour maps from ambientCG, desaturated and normalised (so the finish's token colour tints them) and resized to
 * 512² (mozjpeg). 3D rooms may take photographic maps (the user, 2026-12-09; `.claude/rules/design-system.md`).
 */
export const MAPS = {
  oak: { url: "/scene-difference/room-12/maps/floor.jpg", source: "ambientCG WoodFloor051, CC0" },
  plaster: { url: "/scene-difference/room-12/maps/plaster.jpg", source: "ambientCG Plaster001, CC0" },
  fabric: { url: "/scene-difference/room-12/maps/fabric.jpg", source: "ambientCG Fabric030, CC0" },
  brick: { url: "/scene-difference/room-12/maps/brick.jpg", source: "ambientCG Bricks059, CC0" },
} as const;

export type MapName = keyof typeof MAPS;

const loaded = new Map<MapName, Promise<Texture>>();

/** Loads a map once, set to repeat and read as sRGB. A map that fails is thrown to the scene's error boundary. */
export function loadMap(name: MapName) {
  let promise = loaded.get(name);
  if (!promise) {
    promise = new TextureLoader().loadAsync(MAPS[name].url).then(
      (texture) => {
        texture.colorSpace = SRGBColorSpace;
        texture.wrapS = RepeatWrapping;
        texture.wrapT = RepeatWrapping;
        return texture;
      },
      () => {
        loaded.delete(name);
        throw new Error(`The ${name} map did not load`);
      },
    );
    loaded.set(name, promise);
  }
  return promise;
}

/** The rugs a room can have, each drawn on the same map. */
export type RugDesign = "panel" | "lattice";

/** A seeded generator (Park-Miller), so a drawn map is the same on every load. */
function seeded(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

const css = (colour: Color) => `#${colour.getHexString()}`;

function canvasTexture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no 2d context");
  draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/**
 * The rug, after Wright's Prairie rugs: an ivory field in a wide brick border, ink rules either side of it, a red
 * square in each corner of the border, and in the field a frame of stepped squares round a long central panel. Drawn
 * in the tokens, hard-edged, at the rug's proportions (2,600 by 1,900).
 */
export function rugPattern(palette: Palette, design: RugDesign = "panel") {
  const [width, height] = [1024, 748];
  if (design === "lattice") return latticeRug(palette, width, height);
  return canvasTexture(width, height, (c) => {
    const box = (x: number, y: number, w: number, h: number, colour: Color) => {
      c.fillStyle = css(colour);
      c.fillRect(x, y, w, h);
    };
    const frame = (inset: number, band: number, colour: Color) => {
      box(inset, inset, width - 2 * inset, band, colour);
      box(inset, height - inset - band, width - 2 * inset, band, colour);
      box(inset, inset, band, height - 2 * inset, colour);
      box(width - inset - band, inset, band, height - 2 * inset, colour);
    };
    box(0, 0, width, height, palette.ivory);
    frame(0, 14, palette.sheetShade);
    frame(22, 6, palette.line);
    frame(34, 46, palette.brick);
    frame(86, 6, palette.line);
    for (const [x, y] of [[34, 34], [width - 80, 34], [34, height - 80], [width - 80, height - 80]]) {
      box(x, y, 46, 46, palette.red);
      box(x + 14, y + 14, 18, 18, palette.ivory);
    }
    const step = 38;
    for (let x = 140; x < width - 140; x += step) {
      for (const y of [130, height - 130 - 22]) box(x, y, 22, 22, (x / step) % 2 < 1 ? palette.brick : palette.sheetShade);
    }
    for (let y = 130 + step; y < height - 130 - step; y += step) {
      for (const x of [130, width - 130 - 22]) box(x, y, 22, 22, (y / step) % 2 < 1 ? palette.brick : palette.sheetShade);
    }
    const [px, py, pw, ph] = [250, 230, width - 500, height - 460];
    box(px, py, pw, ph, palette.sheetShade);
    box(px + 10, py + 10, pw - 20, ph - 20, palette.ivory);
    box(px + 30, py + 30, pw - 60, ph - 60, palette.brick);
    box(px + 44, py + 44, pw - 88, ph - 88, palette.ivory);
    for (let i = 0; i < 5; i++) {
      const x = px + 70 + i * ((pw - 140 - 40) / 4);
      box(x, py + ph / 2 - 20, 40, 40, i === 2 ? palette.red : palette.line);
    }
    box(px + 70, py + ph / 2 - 3, pw - 140, 6, palette.line);
  });
}

/**
 * A second rug in the same hand: a brick field crossed by a lattice of ivory squares that swell towards its middle, in
 * an ivory border ruled in ink with a red square at each corner.
 */
function latticeRug(palette: Palette, width: number, height: number) {
  return canvasTexture(width, height, (c) => {
    const box = (x: number, y: number, w: number, h: number, colour: Color) => {
      c.fillStyle = css(colour);
      c.fillRect(x, y, w, h);
    };
    const inset = (by: number, colour: Color) => box(by, by, width - 2 * by, height - 2 * by, colour);
    inset(0, palette.line);
    inset(10, palette.ivory);
    inset(60, palette.line);
    inset(66, palette.ivory);
    inset(84, palette.line);
    inset(90, palette.brick);
    for (const [x, y] of [[20, 20], [width - 50, 20], [20, height - 50], [width - 50, height - 50]]) box(x, y, 30, 30, palette.red);
    const [columns, rows] = [11, 7];
    const [dx, dy] = [(width - 220) / columns, (height - 220) / rows];
    for (let column = 0; column < columns; column++) {
      for (let row = 0; row < rows; row++) {
        const away = Math.abs(column - (columns - 1) / 2) / columns + Math.abs(row - (rows - 1) / 2) / rows;
        const size = Math.round(46 - away * 44);
        const [x, y] = [110 + (column + 0.5) * dx, 110 + (row + 0.5) * dy];
        box(x - size / 2, y - size / 2, size, size, (column + row) % 2 ? palette.sheetShade : palette.ivory);
        if (size > 30) box(x - size / 5, y - size / 5, (size * 2) / 5, (size * 2) / 5, away === 0 ? palette.red : palette.line);
      }
    }
  });
}

/**
 * Frost on the inside of the glass, as the morning finds it: a dense crust of ice along the meeting stiles, thinning
 * outward into fern crystals that branch at sixty degrees. Paper strokes edged in the night's blue, so the ice reads
 * against the moonlit snow behind it, on a clear ground cut out by its alpha.
 */
export function frostPattern(palette: Palette) {
  const [width, height] = [512, 836];
  return canvasTexture(width, height, (c) => {
    c.lineCap = "round";
    c.lineJoin = "round";
    const centre = width / 2;
    const crust = (y: number) => 52 + 9 * Math.abs(Math.sin(y / 11)) + 8 * Math.abs(Math.sin(y / 29 + 1)) + 10 * Math.sin(y / 71);
    const draw = (colour: Color, edge: number) => {
      const random = seeded(245);
      c.strokeStyle = css(colour);
      c.fillStyle = css(colour);
      c.lineWidth = edge * 2;
      c.beginPath();
      c.moveTo(centre - crust(0), 0);
      for (let y = 0; y <= height; y += 6) c.lineTo(centre - crust(y), y);
      for (let y = height; y >= 0; y -= 6) c.lineTo(centre + crust(y + 40) * 0.9, y);
      c.closePath();
      c.fill();
      if (edge) c.stroke();
      const fern = (x: number, y: number, angle: number, length: number, depth: number) => {
        const tx = x + Math.cos(angle) * length;
        const ty = y + Math.sin(angle) * length;
        c.lineWidth = 1.5 + depth * 1.5 + edge * 2;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(tx, ty);
        c.stroke();
        if (depth <= 0) return;
        const branches = 2 + Math.floor(random() * 2);
        for (let i = 1; i <= branches; i++) {
          const t = i / (branches + 1);
          const bx = x + (tx - x) * t;
          const by = y + (ty - y) * t;
          const reach = length * (0.45 - t * 0.25);
          fern(bx, by, angle - Math.PI / 3, reach, depth - 1);
          fern(bx, by, angle + Math.PI / 3, reach, depth - 1);
        }
      };
      for (let y = 40; y < height; y += 70 + random() * 50) {
        for (const side of [-1, 1]) {
          const length = (120 + random() * 90) * (1 - (y / height) * 0.3);
          const angle = side < 0 ? Math.PI + (random() - 0.6) * 0.7 : (random() - 0.4) * 0.7;
          fern(centre + side * (crust(y) - 6), y, angle, length, 2);
        }
      }
      for (let i = 0; i < 120; i++) {
        const spread = Math.pow(random(), 2.2) * (width / 2 - crust(0));
        const x = centre + (random() < 0.5 ? -1 : 1) * (crust(0) + spread);
        const y = random() * height;
        const size = 2 + random() * 3;
        c.fillRect(x - edge, y - edge, size + edge * 2, size + edge * 2);
      }
    };
    draw(palette.night, 1);
    draw(palette.sheet, 0);
  });
}
