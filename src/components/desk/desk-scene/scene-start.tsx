"use client";

import { DESK_SHAPE } from "@/config/desk-shape";
import { WALNUT_URL } from "@/config/wood";
import { startScene } from "./lazy-scene";

/** The scenes' wood, fetched beside their chunks. */
const IMAGES = [WALNUT_URL];

startScene("[data-desk-scene]", DESK_SHAPE.landscape, () => import("./desk-canvas"), IMAGES);
startScene("[data-board-scene]", DESK_SHAPE.portrait, () => import("./board-canvas"), IMAGES);

/**
 * Starts the Desk's scene chunk as the stage's static shell hydrates, about 200 ms before the hero itself does on a
 * throttled phone (T291): its module runs once, when the layout first renders it, and only acts on a load whose HTML
 * already holds the hero. Renders nothing.
 */
export function SceneStart() {
  return null;
}
