"use client";

import { useMemo } from "react";
import type { Palette } from "@/components/three/palette";
import { boxOf } from "../plan";
import type { Placement, Plan } from "../schema";
import { type Piece, place, type Span } from "./build";
import { type Furnishing, type Glow, KitRoom } from "./kit-room";
import { type Model, modelOf } from "./models";
import { BACK, type Opening, wallsAndTrim } from "./walls";

type Stood = { placement: Placement; model: Model };

const at = ({ x, y, z, yaw }: Placement) => ({ at: [x, y, z] as const, yaw });

/** A point about a piece's own origin, where the piece stands. */
function stoodPoint([px, py, pz]: readonly [number, number, number], { x, y, z, yaw }: Placement) {
  const turn = (yaw * Math.PI) / 180;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return [x + px * c + pz * s, y + py, z + pz * c - px * s] as const;
}

/**
 * The shadow-catching planes of a piece where it stands. A top turned to an odd angle would catch the shadow past its
 * own corners, and a face that no longer looks to the front is edge-on to the light, so neither is kept.
 */
const stoodCatchers = ({ placement, model }: Stood): Span[] =>
  (model.catchers ?? []).flatMap((span) => {
    if (placement.yaw % 90 || (span[1] !== span[4] && placement.yaw !== 0)) return [];
    const a = stoodPoint([span[0], span[1], span[2]], placement);
    const b = stoodPoint([span[3], span[4], span[5]], placement);
    const [x1, x2] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])];
    const [z1, z2] = [Math.min(a[2], b[2]), Math.max(a[2], b[2])];
    return [[x1, a[1], z1, x2, b[1], z2]];
  });

const stand = (placements: readonly Placement[]): Stood[] => placements.map((placement) => ({ placement, model: modelOf(placement) }));
const standing = (stood: readonly Stood[], part: "pieces" | "quiet" | "fine"): Piece[] =>
  stood.flatMap(({ placement, model }) => place(model[part] ?? [], at(placement)));

/** What is the same in both versions of a plan's room. */
function fixedOf(plan: Plan) {
  const stood = stand(plan.pieces);
  const openings = stood.flatMap(({ placement, model }): (Opening & ReturnType<typeof at>)[] => (model.opening ? [{ ...model.opening, ...at(placement) }] : []));
  const shell = wallsAndTrim(plan, openings);
  const x = plan.width / 2;
  return {
    quiet: [...shell.quiet, ...standing(stood, "quiet")],
    fixed: [...shell.front, ...standing(stood, "pieces")],
    fine: standing(stood, "fine"),
    catchers: [[-x, 1, BACK, x, 1, BACK + plan.depth], [-x, 0, BACK + 2, x, 2700, BACK + 2], ...stood.flatMap(stoodCatchers)] satisfies Span[],
    glows: stood.flatMap(({ placement, model }): Glow[] => (model.glow ? [{ ...model.glow, at: stoodPoint(model.glow.at, placement) }] : [])),
  };
}

/** The one drawing every plan shares: the room it lays out, as it was or as it was changed. */
export function PlanRoom({ plan, altered, palette }: { plan: Plan; altered: boolean; palette: Palette }) {
  const same = useMemo(() => fixedOf(plan), [plan]);
  const furnishing = useMemo<Furnishing>(() => {
    const stood = stand(plan.changes.flatMap(({ before, after }) => (altered ? after : before) ?? []));
    const rug = [...plan.pieces, ...plan.changes.flatMap(({ before, after }) => before ?? after ?? [])].find(({ piece }) => piece === "rug");
    return { ...same, alike: true, rug: rug && modelOf(rug).rug, changed: standing(stood, "pieces"), fine: [...same.fine, ...standing(stood, "fine")], catchers: [...same.catchers, ...stood.flatMap(stoodCatchers)] };
  }, [plan, same, altered]);
  const { bounds, furnished } = useMemo(() => {
    const x = plan.width / 2;
    const deep = Math.max(...[...plan.pieces, ...plan.changes.flatMap(({ before, after }) => [before, after].flatMap((one) => one ?? []))].map((one) => boxOf(one).max.z));
    return {
      bounds: { min: { x: -x, y: 0, z: BACK }, max: { x, y: 2700, z: BACK + plan.depth } },
      furnished: { min: { x: -x, y: 0, z: BACK }, max: { x, y: 2100, z: Math.min(1200, deep) } },
    };
  }, [plan]);
  return <KitRoom bounds={bounds} furnished={furnished} furnishing={furnishing} palette={palette} />;
}
