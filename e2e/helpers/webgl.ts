import type { Locator } from "@playwright/test";

type Kept = { __loseContext?: WEBGL_lose_context };

/** Loses or restores the WebGL context of the canvas inside `scene`, through `WEBGL_lose_context`. */
export function forceContext(scene: Locator, action: "lose" | "restore") {
  return scene.evaluate((node, act) => {
    const kept = window as unknown as Kept;
    const canvas = node.querySelector("canvas")!;
    kept.__loseContext ??= canvas.getContext("webgl2")!.getExtension("WEBGL_lose_context")!;
    if (act === "lose") kept.__loseContext.loseContext();
    else kept.__loseContext.restoreContext();
  }, action);
}
