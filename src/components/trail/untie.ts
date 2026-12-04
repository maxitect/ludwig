import { COVER, KNOT, TAG_HOLE } from "./cover";

/** From the press to the last strand off the board, in ms. */
export const UNTIE_MS = 900;
/** When the cover is free to swing open: the loops are through, the knot is gone and the strands are peeling away. */
export const UNTIE_OPEN_AT = 700;

type Point = readonly [number, number];

const OVER = 6;
const HANG: Point = [KNOT.x - 44, KNOT.y + 84];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const phase = (t: number, start: number, end: number) => clamp01((t - start) / (end - start));
const easeOut = (x: number) => 1 - (1 - x) ** 3;
const easeIn = (x: number) => x * x;
const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
const r = (n: number) => Math.round(n * 10) / 10;
const pt = ([x, y]: Point) => `${r(x)} ${r(y)}`;
const add = ([ax, ay]: Point, [bx, by]: Point): Point => [ax + bx, ay + by];
const along = (a: Point, u: Point, d: number, n: Point, s: number): Point => [
  a[0] + u[0] * d + n[0] * s,
  a[1] + u[1] * d + n[1] * s,
];

/**
 * One of the four runs of cord from the board's edge (where it wraps round the back) to the knot. Once the knot is
 * loose it goes slack and lifts, then peels back from the knot: its free end curls over and the run slips back round
 * the edge by `peel` units, so a short run leaves the board and a long one is left lying loose and curled.
 */
const STRANDS = {
  left: { anchor: [-OVER, KNOT.y], peel: 236, start: 470 },
  right: { anchor: [COVER.width + OVER, KNOT.y], peel: 210, start: 400 },
  up: { anchor: [KNOT.x, -OVER], peel: 262, start: 480 },
  down: { anchor: [KNOT.x, COVER.height + OVER], peel: 300, start: 420 },
} as const satisfies Record<string, { anchor: Point; peel: number; start: number }>;

type Strand = keyof typeof STRANDS;

function strand(name: Strand, t: number, slack: number, lift: Point) {
  const { anchor, peel, start } = STRANDS[name];
  const length = Math.hypot(KNOT.x - anchor[0], KNOT.y - anchor[1]);
  const u: Point = [(KNOT.x - anchor[0]) / length, (KNOT.y - anchor[1]) / length];
  const n: Point = [-u[1], u[0]];
  const p = easeInOut(phase(t, start, start + 420));
  const reach = length - peel * p;
  const sag = slack * Math.min(length * 0.07, 22);
  const curl = 46 * easeOut(p) * clamp01(reach / 60);
  const a = add(anchor, lift);
  const c1 = add(along(anchor, u, reach * 0.4, n, sag * 1.3), lift);
  const c2 = add(along(anchor, u, reach + curl * 0.8, n, sag + curl * 0.2), lift);
  const end = add(along(anchor, u, reach, n, curl), lift);
  return { d: `M${pt(a)} C${pt(c1)} ${pt(c2)} ${pt(end)}`, end, p };
}

/** A tail from `from` to `from + to`, its bends going from the bow's lazy S (`taut` 0) to a straight pull (`taut` 1). */
function tail(from: Point, to: Point, side: 1 | -1, taut: number) {
  const c1 = add(from, [lerp(side * 10, to[0] / 3, taut), lerp(22, to[1] / 3, taut)]);
  const c2 = add(from, [lerp(side * 6, (to[0] * 2) / 3, taut), lerp(48, (to[1] * 2) / 3, taut)]);
  return `M${pt(from)} C${pt(c1)} ${pt(c2)} ${pt(add(from, to))}`;
}

/** A loop of the bow drawn back through the knot: `length` shortens it, `open` closes it to a narrow bight first. */
function loop(side: 1 | -1, length: number, open: number) {
  if (length <= 0.01) return "M0 0";
  const at = (x: number, y: number) => pt([KNOT.x + side * x * length, KNOT.y + y * length * open]);
  return `M${at(0, 0)} C${at(18, -34)} ${at(66, -52)} ${at(74, -26)} C${at(80, -6)} ${at(46, 4)} ${at(0, 0)}`;
}

/** The wrap of cord round the crossing: it turns and swells as it loosens, then unwinds to nothing. */
function knot(t: number) {
  const q = phase(t, 330, 480);
  const width = 18 * (1 + 0.45 * easeOut(q)) * (1 - easeIn(phase(t, 400, 480)));
  if (width < 0.5) return { wrap: "M0 0", marks: "M0 0" };
  const height = 16 * (1 - 0.45 * q);
  const angle = ((-8 + 54 * easeInOut(q)) * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const at = (x: number, y: number) => {
    const [sx, sy] = [(x * width) / 18, (y * height) / 16];
    return pt([KNOT.x + sx * cos - sy * sin, KNOT.y + sx * sin + sy * cos]);
  };
  return {
    wrap: `M${at(-9, -8)} L${at(9, -8)} L${at(9, 8)} L${at(-9, 8)} Z`,
    marks: `M${at(-5, -6)} L${at(-2, 6)} M${at(2, -6)} L${at(5, 6)}`,
  };
}

/**
 * The cord, bow, holly and tag `t` ms after the press, as each part's `d` (or, for the holly and tag, `transform`).
 * At 0 it is the tied cover as `CoverTies` draws it. One tail is pulled; its loop narrows and slips through the
 * knot, then the other; the knot loosens and unwinds; the runs go slack and lift; then each peels back from the
 * crossing and falls open, the holly tipping aside and the tag dragged off with the cord that carries it.
 */
export function untieFrame(t: number) {
  const slack = easeOut(phase(t, 330, 520));
  const liftBy = slack * (1 - 0.5 * phase(t, 700, UNTIE_MS));
  const lift: Point = [4 * liftBy, 5 * liftBy];
  const flat: Point = [0, 0];
  const runs = {
    left: strand("left", t, slack, flat),
    right: strand("right", t, slack, flat),
    up: strand("up", t, slack, flat),
    down: strand("down", t, slack, flat),
  };
  const shadow = (name: Strand) => (liftBy < 0.01 ? runs[name].d : strand(name, t, slack, lift).d);

  const pull = easeOut(phase(t, 0, 240));
  const rightTail = tail(
    runs.right.end,
    [lerp(24, 80, pull) * (1 - 0.6 * runs.right.p), lerp(78, 128, pull) * (1 - 0.6 * runs.right.p)],
    1,
    pull * (1 - easeOut(phase(t, 240, 460))),
  );
  const follow = easeOut(phase(t, 150, 360));
  const leftTail = tail(
    runs.down.end,
    [lerp(-24, -32, follow) * (1 - 0.6 * runs.down.p), lerp(78, 104, follow) * (1 - 0.6 * runs.down.p)],
    -1,
    follow * 0.6 * (1 - easeOut(phase(t, 360, 520))),
  );

  const rightOut = phase(t, 20, 240);
  const leftOut = phase(t, 150, 360);

  const tip = easeOut(phase(t, 360, 760));
  const holly = `translate(${r(KNOT.x - 6 - 30 * tip)} ${r(KNOT.y - 10 + 42 * tip)}) rotate(${r(32 * tip)})`;

  const drop = easeOut(phase(t, 340, 520));
  const drag: Point = [runs.down.end[0] - KNOT.x, runs.down.end[1] - KNOT.y];
  const hang = add(add(HANG, drag), [6 * drop, 16 * drop]);
  const stringFrom = add(runs.down.end, [2, 6]);
  const tag = `translate(${pt(hang)}) rotate(${r(-14 + 24 * drop)}) translate(${-TAG_HOLE.x} ${-TAG_HOLE.y})`;
  const string = `M${pt(stringFrom)} C${pt(add(stringFrom, [2 - 12 * drop, 44]))} ${pt(add(hang, [18 - 10 * drop, -12 + 8 * drop]))} ${pt(hang)}`;

  const { wrap, marks } = knot(t);
  return {
    "shadow-left": shadow("left"),
    "shadow-right": shadow("right"),
    "shadow-up": shadow("up"),
    "shadow-down": shadow("down"),
    left: runs.left.d,
    right: runs.right.d,
    up: runs.up.d,
    down: runs.down.d,
    holly,
    string,
    tag,
    "tail-left": leftTail,
    "tail-right": rightTail,
    "loop-left": loop(-1, 1 - easeIn(leftOut), 1 - 0.65 * easeOut(phase(t, 150, 250))),
    "loop-right": loop(1, 1 - easeIn(rightOut), 1 - 0.65 * easeOut(phase(t, 20, 120))),
    knot: wrap,
    "knot-marks": marks,
  };
}

export type UntiePart = keyof ReturnType<typeof untieFrame>;
