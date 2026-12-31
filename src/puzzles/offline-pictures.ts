import { renderPath } from "./scene-difference/scenes";
import { getScene } from "./scene-difference/scenes/all";
import { sceneImage } from "./spot-difference/scenes";

/** Every picture a puzzle may show without a connection, whichever theme or view the player picks. */
export function offlinePictures(typeKey: string, payload: unknown): string[] {
  if (typeof payload !== "object" || !payload || !("sceneKey" in payload) || typeof payload.sceneKey !== "string") return [];
  const { sceneKey } = payload;
  if (typeKey === "spot-difference") {
    return (["original", "altered"] as const).map((version) => sceneImage(sceneKey, version));
  }
  if (typeKey !== "scene-difference") return [];
  return (getScene(sceneKey)?.viewpoints ?? []).flatMap(({ key }) =>
    (["paper", "ink"] as const).flatMap((theme) =>
      (["original", "altered"] as const).map((version) => renderPath(sceneKey, key, theme, version)),
    ),
  );
}
