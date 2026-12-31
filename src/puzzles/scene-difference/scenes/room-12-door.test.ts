import { Box3 } from "three";
import { describe, expect, it } from "vitest";
import type { Piece } from "../kit/build";
import { BAND } from "../kit/shell";
import { door, fixedPieces, quietPieces, shellPieces } from "./room-12/model";

const boxOf = ({ geometry }: Piece) => {
  geometry.computeBoundingBox();
  return geometry.boundingBox!.clone();
};
const overlaps = (a: Box3, b: Box3) =>
  a.min.x < b.max.x && b.min.x < a.max.x && a.min.y < b.max.y && b.min.y < a.max.y && a.min.z < b.max.z && b.min.z < a.max.z;

describe("Room 12's door", () => {
  const frame = door().map(boxOf);
  const band = [...shellPieces(), ...fixedPieces(), ...quietPieces()]
    .map(boxOf)
    .filter(({ min, max }) => min.y === BAND.low && max.y === BAND.high);

  it("hangs its frame's head just under the walnut band, flush or within a 10 mm hairline", () => {
    const top = Math.max(...frame.map(({ max }) => max.y));
    expect(top).toBeLessThanOrEqual(BAND.low);
    expect(top).toBeGreaterThanOrEqual(BAND.low - 10);
  });

  it("crosses no piece of the band", () => {
    const outline = frame.reduce((all, piece) => all.union(piece), new Box3());
    expect(band.some(({ min, max }) => min.x <= outline.max.x && max.x >= outline.min.x && min.z <= outline.min.z && max.z >= outline.max.z)).toBe(true);
    for (const piece of frame) for (const run of band) expect(overlaps(piece, run)).toBe(false);
  });
});
