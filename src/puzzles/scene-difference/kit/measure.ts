import { Box3 } from "three";
import type { Placement } from "../schema";
import type { Piece, Span } from "./build";
import { KIT, modelOf, type PieceKey } from "./models";

const boxOf = (pieces: readonly Piece[]) => {
  const box = new Box3();
  for (const { geometry } of pieces) {
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox!);
  }
  return box;
};
const span = ({ min, max }: Box3): Span => [
  ...([min.x, min.y, min.z].map((v) => Math.floor(v + 0.01) + 0) as [number, number, number]),
  ...([max.x, max.y, max.z].map((v) => Math.ceil(v - 0.01) + 0) as [number, number, number]),
];
const drawn = ({ geometry, finish }: Piece) => `${finish} ${Array.from(geometry.getAttribute("position").array).join()}`;

/** The size of every variant at rest, and of what each state changes, measured on the drawings: what `sizes.ts` holds. */
export function measureKit() {
  return Object.fromEntries(
    (Object.keys(KIT) as PieceKey[]).map((piece) => {
      const { variants, states, extent } = KIT[piece] as { variants: readonly string[]; states: readonly string[]; extent?: (variant: string) => Span };
      const pieces = (variant: string, state: string) => {
        const model = modelOf({ piece, variant, state, x: 0, y: 0, z: 0, yaw: 0 } satisfies Placement);
        return [...model.pieces, ...(model.fine ?? [])];
      };
      return [
        piece,
        Object.fromEntries(
          variants.map((variant) => {
            const rest = pieces(variant, "rest");
            const changed = states.map((state) => {
              if (extent) return [state, extent(variant)] as const;
              const other = pieces(variant, state);
              const [a, b] = [new Set(rest.map(drawn)), new Set(other.map(drawn))];
              return [state, span(boxOf([...rest.filter((piece) => !b.has(drawn(piece))), ...other.filter((piece) => !a.has(drawn(piece)))]))] as const;
            });
            return [variant, { box: span(boxOf(rest)), ...(changed.length ? { states: Object.fromEntries(changed) } : {}) }];
          }),
        ),
      ];
    }),
  );
}
