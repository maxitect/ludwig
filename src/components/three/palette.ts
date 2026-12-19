import { Color } from "three";

const TOKENS = {
  mat: "--muted",
  edge: "--border",
  sheet: "--color-paper",
  sheetShade: "--color-paper-shade",
  line: "--color-ink",
  red: "--color-ludwig-red",
  blood: "--color-blood",
  cast: "--cast",
  room: "--card",
  brick: "--color-brick",
  ivory: "--color-ivory",
  plaster: "--plaster",
  night: "--color-shadow",
} as const;

export type Palette = Record<keyof typeof TOKENS, Color> & {
  castOpacity: number;
};

/**
 * Resolves the brand tokens to three.js colours at call time, so Paper and Ink both work. The tokens are read off the
 * root's custom properties, which every theme sets on `:root`, and not through a probe element: that read forces the
 * page's pending style work (25 ms on a throttled phone, T291), the root's own does not. A 2D canvas turns any CSS
 * colour (including `color-mix`) into plain RGBA.
 */
export function readPalette(): Palette {
  const root = getComputedStyle(document.documentElement);
  const tokens = Object.entries(TOKENS);
  const canvas = document.createElement("canvas");
  canvas.width = tokens.length;
  canvas.height = 1;
  const context = canvas.getContext("2d");
  /** Each token one pixel wide, read back at once. */
  tokens.forEach(([, token], x) => {
    if (!context) return;
    context.fillStyle = "transparent";
    context.fillStyle = root.getPropertyValue(token).trim();
    context.fillRect(x, 0, 1, 1);
  });
  const pixels = context?.getImageData(0, 0, tokens.length, 1).data;
  const colours = Object.fromEntries(
    tokens.map(([name], x) => {
      const [r, g, b, a] = pixels ? pixels.subarray(x * 4, x * 4 + 4) : [0, 0, 0, 255];
      return [name, { colour: new Color().setRGB(r / 255, g / 255, b / 255, "srgb"), a }];
    }),
  );

  const pick = (name: keyof typeof TOKENS) => colours[name].colour;
  return {
    mat: pick("mat"),
    edge: pick("edge"),
    sheet: pick("sheet"),
    sheetShade: pick("sheetShade"),
    line: pick("line"),
    red: pick("red"),
    blood: pick("blood"),
    cast: pick("cast"),
    room: pick("room"),
    brick: pick("brick"),
    ivory: pick("ivory"),
    plaster: pick("plaster"),
    night: pick("night"),
    castOpacity: colours.cast.a / 255,
  };
}

/** Whether the palette is Ink's: a dark room. */
export const isInk = (palette: Palette) => palette.room.getHSL({ h: 0, s: 0, l: 0 }).l < 0.5;
