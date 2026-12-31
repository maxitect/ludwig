import type { Box, Payload, Scene } from "./schema";
import { RENDER_WIDTH } from "./scenes/render-size";
import { sceneFor, stillPath } from "./scenes";

/** Margin round the room's elevation, in millimetres. */
const PAD = 150;
/** The line round the printed still, in the render's pixels. */
const FRAME = 10;

/** The modelled scenes with a still. A generated room always has one. */
const STILLS: ReadonlySet<string> = new Set(["room-12"]);

/**
 * The room itself: its opening view as it was before, in black and white with its red kept (`scripts/dev/make-og.ts`).
 * A scene with no still draws its elevation instead.
 */
export function Preview({ payload: { sceneKey, plan }, large = false }: { payload: Payload; large?: boolean }) {
  const scene = sceneFor({ sceneKey, plan });
  if (!scene) return <svg viewBox="0 0 4 3" className="size-full" aria-hidden="true" />;
  if (!plan && !STILLS.has(sceneKey)) return <Elevation scene={scene} />;
  const height = RENDER_WIDTH / scene.aspect;
  return (
    <svg viewBox={`${-FRAME / 2} ${-FRAME / 2} ${RENDER_WIDTH + FRAME} ${height + FRAME}`} className="size-full" aria-hidden="true">
      <image href={stillPath(sceneKey, large ? "sheet" : "thumb")} width={RENDER_WIDTH} height={height} />
      <rect width={RENDER_WIDTH} height={height} className="fill-none stroke-ink" strokeWidth={FRAME} />
    </svg>
  );
}

/**
 * The original room's front elevation, drawn from the boxes in its `scene.ts`: the fixtures and the changed things as
 * they first stand, furthest first, on the card paper.
 */
function Elevation({ scene }: { scene: Scene }) {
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
