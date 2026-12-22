import { getScene } from "./scenes";
import type { Payload } from "./schema";

/** The scene's own card, or a bare sheet for a scene with no art. */
export function Preview({ payload: { sceneKey } }: { payload: Payload }) {
  const scene = getScene(sceneKey);
  if (!scene) return <svg viewBox="0 0 4 3" className="size-full" aria-hidden="true" />;
  return <scene.Card />;
}
