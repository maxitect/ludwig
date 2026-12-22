import { sceneImage } from "./scenes";
import type { Payload } from "./schema";

/**
 * The original scene's engraving, already in ink on transparent paper (`scripts/dev/prepare-scene.ts`). Plain SVG with
 * its size written down, so it draws wherever the `<svg>` does: hidden, on the 3D Desk's sheets and on a share card,
 * which take the `large` picture; a list of thumbnails takes the small one.
 */
export function Preview({
  payload: { sceneKey, width, height },
  large = false,
}: {
  payload: Payload;
  large?: boolean;
}) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="size-full"
      aria-hidden="true"
    >
      <image
        href={sceneImage(sceneKey, large ? "sheet" : "thumb")}
        width={width}
        height={height}
      />
    </svg>
  );
}
