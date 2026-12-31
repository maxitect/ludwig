import { shuffle } from "../../_shared/generate/pipeline";
import { regionsOverlap } from "../../_shared/regions";
import { OPENING, poseOf, projectBox } from "../derive";
import { boxOf, changeBoxes, regionOf, sizeOf } from "../plan";
import { boxCentre, boxesOverlap, boxUnion, entry } from "../regions";
import type { Box, Placement, Plan, PlanChange, Scene } from "../schema";
import type { PieceKey } from "../kit/models";
import type { Layout, Placed } from "./layout";
import { TRAITS, tucked } from "./pieces";

export const OPERATORS = ["remove", "add", "slide", "turn", "tilt", "state", "count"] as const;
export type Operator = (typeof OPERATORS)[number];
/** The states that take some things out of several, and so count as a different kind of difference from a state. */
const COUNTS: ReadonlySet<string> = new Set(["fewer", "gap", "one-cup", "piece-gone", "plate-gone", "no-goblet", "no-napkin"]);

/** A difference that could be made: which placed thing, how, its region and its sentence. */
export type Candidate = { target: number; operator: Operator; change: PlanChange; region: Box; note: string };

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const gone = (where: string) => (where ? ` that was ${where}` : "");

/** Every difference one placed thing could take, its slides and turns drawn from the stream. */
function candidatesOf(layout: Layout, target: number, random: () => number): Candidate[] {
  const { placement, where, slide, on } = layout.sets[target];
  const trait = TRAITS[placement.piece as PieceKey];
  if (!trait || layout.sets.some((other) => other.on === target && layout.sets[target].placement.piece !== "bookcase" && placement.piece !== "desk" && placement.piece !== "chest" && placement.piece !== "bed" && placement.piece !== "sideboard")) return [];
  const carries = layout.sets.some((other) => other.on === target);
  const place = where ? ` ${where}` : "";
  const make = (operator: Operator, change: PlanChange, note: string): Candidate => ({ target, operator, change, region: regionOf(layout, change), note });
  const found: Candidate[] = [];
  if (trait.loose && !carries) {
    found.push(make("remove", { before: placement, after: null }, sentence(`the ${trait.name}${gone(where)} is gone.`)));
    found.push(make("add", { before: null, after: placement }, sentence(`${/^[aeiou]/.test(trait.name) ? "an" : "a"} ${trait.name} has appeared${place}.`)));
  }
  const { box } = sizeOf(placement);
  if (trait.slides && !carries) {
    const wide = box[3] - box[0];
    const by = on === undefined ? 240 + Math.round(random() * 22) * 10 : Math.max(70, Math.round(wide * (0.7 + random() * 0.8)));
    const step = random() < 0.5 ? -by : by;
    for (const dx of [step, -step]) {
      const after = { ...placement, x: placement.x + dx };
      const moved = boxOf(after);
      const kept = slide ? moved.min.x >= slide.x1 && moved.max.x <= slide.x2 : on === undefined;
      if (kept) found.push(make("slide", { before: placement, after }, sentence(`the ${trait.name}${place} has been moved to the ${dx < 0 ? "left" : "right"}.`)));
    }
  }
  if (trait.turns && !carries) {
    const turn = (32 + Math.round(random() * 26)) * (random() < 0.5 ? -1 : 1);
    const yaw = ((placement.yaw + turn + 540) % 360) - 180;
    const after = { ...placement, yaw };
    const turnedBox = boxOf(after);
    if (!slide || (turnedBox.min.x >= slide.x1 - 20 && turnedBox.max.x <= slide.x2 + 20 && turnedBox.min.z >= slide.z1 - 20 && turnedBox.max.z <= slide.z2 + 20)) {
      found.push(make("turn", { before: placement, after }, sentence(`the ${trait.name}${place} has been turned round to the ${turn > 0 ? "right" : "left"}.`)));
    }
  }
  for (const [state, says] of Object.entries(trait.states ?? {})) {
    // A photograph laid flat needs more depth than one that stands.
    const flat = boxOf({ ...placement, state });
    if (slide && (flat.min.z < slide.z1 - 4 || flat.max.z > slide.z2 + 4 || flat.min.x < slide.x1 - 4 || flat.max.x > slide.x2 + 4)) continue;
    const operator = state === "crooked" ? "tilt" : COUNTS.has(state) ? "count" : "state";
    found.push(make(operator, { before: placement, after: { ...placement, state } }, sentence(`the ${trait.name}${placement.piece === "bed" || placement.piece === "rug" ? "" : place} ${says}.`)));
  }
  return found;
}

/** What a changed thing may not run into where it goes: anything but what it stands on and what lies flat. */
function clear(layout: Layout, { target, change, operator }: Candidate) {
  if (!change.after || operator === "add" || operator === "tilt" || operator === "count") return true;
  const after = change.after.state === "rest" ? boxOf(change.after) : changeBoxes(change).after!;
  const { on } = layout.sets[target];
  return layout.sets.every(({ placement }, i) => i === target || i === on || layout.sets[i].on === target || ["rug", "window", "door"].includes(placement.piece) || tucked(change.after!, placement) || !boxesOverlap(after, boxOf(placement)));
}

const middle = (low: number, high: number, share: number) => low + (high - low) * share;

/** The share of a box's near faces a ray from the camera reaches, past the boxes of everything that hides things. */
function seen(camera: Scene["viewpoints"][number]["position"], box: Box, solids: readonly Box[]) {
  let reached = 0;
  const shares = [0.1, 0.3, 0.5, 0.7, 0.9];
  for (const across of shares) {
    for (const up of shares) {
      const point = { x: middle(box.min.x, box.max.x, across), y: middle(box.min.y, box.max.y, up), z: box.max.z };
      const ray = { origin: camera, direction: { x: point.x - camera.x, y: point.y - camera.y, z: point.z - camera.z } };
      if (solids.every((solid) => (entry(ray, solid) ?? Infinity) >= 0.995)) reached += 1;
    }
  }
  return reached / shares.length ** 2;
}

/** See-through things, which hide little of what is behind them. */
const OPEN: ReadonlySet<string> = new Set(["rug", "window", "door", "low-table", "side-table", "slat-chair", "barrel-chair", "vase", "candle", "hearth"]);

export type Judged = Candidate & { rect: { x: number; y: number; width: number; height: number } };

/** Every difference a layout could take that is clear where it goes, in frame and mostly in sight from the opening view. */
export function candidates(layout: Layout, scene: Scene, random: () => number): Judged[] {
  const pose = poseOf(scene, OPENING);
  const camera = scene.viewpoints[0].position;
  const boxes = layout.sets.map(({ placement }) => boxOf(placement));
  return layout.sets.flatMap((_, target) =>
    candidatesOf(layout, target, random).flatMap((candidate) => {
      if (!clear(layout, candidate)) return [];
      const rect = projectBox(scene, pose, candidate.region);
      if (!rect || rect.x < 0.004 || rect.y < 0.004 || rect.x + rect.width > 0.996 || rect.y + rect.height > 0.996) return [];
      const { before, after } = changeBoxes(candidate.change);
      const extent = before && after ? boxUnion(before, after) : (before ?? after)!;
      const { on } = layout.sets[target];
      const solids = boxes.filter((_, i) => i !== target && i !== on && !OPEN.has(layout.sets[i].placement.piece) && layout.sets[i].on !== target);
      return seen(camera, extent, solids) >= 0.6 ? [{ ...candidate, rect }] : [];
    }),
  );
}

/** Whether a region is a tap wide from the opening view on the narrowest phone pane, whose sides are 358 by 268.5 px. */
const wideEnough = ({ width, height }: Judged["rect"]) => Math.min(width * 358, height * 268.5) >= 44;

const PAIRS = 6;
/** Whether two regions are near enough for one close view to hold both. */
const within = (a: Box, b: Box) => {
  const [p, q] = [boxCentre(a), boxCentre(b)];
  return Math.abs(p.x - q.x) < 1100 && Math.abs(p.y - q.y) < 900 && Math.abs(p.z - q.z) < 1100;
};

/** At most this many of each operator in one room, so a room is never five things gone, and at least this many kinds. */
const MOST: Readonly<Record<Operator, number>> = { remove: 2, add: 2, slide: 2, turn: 2, tilt: 1, state: 2, count: 2 };
const KINDS = 4;
/** At most this many on one top, so the mantel does not hold the whole puzzle. */
const ON_ONE = 2;

/**
 * Picks `count` differences from the candidates in a drawn order: each on its own thing, apart in the room and from the
 * opening view, no operator more than its share, no top crowded with them, and both halves of the picture holding some. Null when they run out.
 */
export function pickDifferences(layout: Layout, all: readonly Judged[], count: number, random: () => number, banned: ReadonlySet<string>, closeViews: 2 | 3 = 2): Judged[] | null {
  const top = (target: number) => (layout.sets[target].slide ? `${layout.sets[target].on} ${layout.sets[target].placement.y}` : undefined);
  const kinds = shuffle(random, OPERATORS);
  // The close views have to give every small region its tap, so the small ones are drawn round as many points of the
  // room, one in each half and a third anywhere: of a few draws of points, the one with the most different things about it.
  const small = all.filter(({ rect }) => !wideEnough(rect));
  const sides = [0, 1].map((half) => small.filter(({ rect }) => (rect.x + rect.width / 2 > 0.5 ? 1 : 0) === half));
  const about = (foci: readonly Judged[]) => small.filter((candidate) => foci.some((focus) => within(focus.region, candidate.region)));
  const things = (group: readonly Judged[]) => new Set(group.map(({ target }) => target)).size;
  const drawn = Array.from({ length: PAIRS }, () => about([...sides, ...(closeViews === 3 ? [small] : [])].flatMap((side) => (side.length ? [side[Math.floor(random() * side.length)]] : []))));
  const gathered = new Set(drawn.reduce((best, group) => (things(group) > things(best) ? group : best)));
  const near = (candidate: Judged) => wideEnough(candidate.rect) || gathered.has(candidate);
  const order = shuffle(random, all.filter(near)).toSorted((a, b) => kinds.indexOf(a.operator) - kinds.indexOf(b.operator));
  const picked: Judged[] = [];
  // Round by round through the operators, so the first pass takes one of each.
  for (let round = 0; round < 2; round++) {
    for (const operator of kinds) {
      if (picked.length === count || MOST[operator] <= round) continue;
      const halves = [0, 1].map((half) => picked.filter(({ rect }) => (rect.x + rect.width / 2 > 0.5 ? 1 : 0) === half).length);
      const fewer = halves[0] <= halves[1] ? 0 : 1;
      const fits = order.filter(
        (candidate) =>
          candidate.operator === operator &&
          !banned.has(keyOf(candidate)) &&
          picked.filter(({ target }) => top(target) !== undefined && top(target) === top(candidate.target)).length < ON_ONE &&
          picked.every(
            (other) =>
              other.target !== candidate.target &&
              other.note !== candidate.note &&
              !boxesOverlap(other.region, candidate.region) &&
              !regionsOverlap(other.rect, candidate.rect),
          ),
      );
      const next = fits.find(({ rect }) => (rect.x + rect.width / 2 > 0.5 ? 1 : 0) === fewer) ?? fits[0];
      if (next) picked.push(next);
    }
  }
  return picked.length === count && new Set(picked.map(({ operator }) => operator)).size >= KINDS ? picked : null;
}

export const keyOf = ({ target, operator }: Pick<Candidate, "target" | "operator">) => `${target}:${operator}`;

/** A layout with its differences, as a plan: what changed is taken out of what stays. */
export function planOf(layout: Layout, picked: readonly Candidate[]): Plan {
  const { room, width, depth, trim, sets } = layout;
  const changed = new Set(picked.map(({ target }) => target));
  return {
    room,
    width,
    depth,
    trim,
    pieces: sets.flatMap(({ placement }: Placed, i): Placement[] => (changed.has(i) ? [] : [placement])),
    changes: picked.map(({ change }) => change),
  };
}
