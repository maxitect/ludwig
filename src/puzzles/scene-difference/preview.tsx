import type { Box, Payload } from "./schema";
import { getScene } from "./scenes";

/** Margin round the room's elevation, in millimetres. */
const PAD = 150;

/**
 * The original room's front elevation, drawn from the boxes in its `scene.ts`: the fixtures and the changed things as
 * they first stand, furthest first, on the card paper.
 */
export function Preview({ payload: { sceneKey } }: { payload: Payload }) {
  const scene = getScene(sceneKey);
  if (!scene) return <svg viewBox="0 0 4 3" className="size-full" aria-hidden="true" />;
  const { min, max } = scene.bounds;
  const height = max.y - min.y;
  const boxes: Box[] = [
    ...scene.fixtures.map(({ box }) => box),
    ...scene.changes.flatMap(({ before }) => (before ? [before] : [])),
  ].toSorted((a, b) => a.max.z - b.max.z);
  return (
    <svg
      viewBox={`${min.x - PAD} ${-PAD} ${max.x - min.x + 2 * PAD} ${height + 2 * PAD}`}
      className="size-full"
      aria-hidden="true"
    >
      <rect x={min.x} y={0} width={max.x - min.x} height={height} className="fill-paper stroke-ink" strokeWidth={40} />
      {boxes.map((box, i) => (
        <rect
          key={i}
          x={box.min.x}
          y={max.y - box.max.y}
          width={box.max.x - box.min.x}
          height={box.max.y - box.min.y}
          className="fill-paper stroke-ink"
          strokeWidth={30}
        />
      ))}
      <line x1={min.x} y1={height} x2={max.x} y2={height} className="stroke-ink" strokeWidth={60} />
    </svg>
  );
}
