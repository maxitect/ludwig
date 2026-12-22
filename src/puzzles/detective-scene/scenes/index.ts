import type { ComponentType, ComponentProps } from "react";
import { CAMBRIDGE_NIGHT_SIZE, CambridgeNight } from "./cambridge-night";
import { CAMBRIDGE_NIGHT_MARKS, CambridgeNightCard } from "./cambridge-night-card";
import type { Region } from "../../_shared/regions";

export type SceneEntry = {
  width: number;
  height: number;
  Art: ComponentType<ComponentProps<"svg">>;
  /** The puzzle's thumbnail: a static drawing of the scene, with no lettering. */
  Card: ComponentType;
  /** Every red mark on the card, in scene units. None may touch a hidden title's region. */
  cardMarks: readonly Region[];
};

/** One entry per `scene_key`. The art is drawn in the current text colour and sized by its viewBox. */
export const scenes: Readonly<Record<string, SceneEntry>> = {
  "cambridge-night": { ...CAMBRIDGE_NIGHT_SIZE, Art: CambridgeNight, Card: CambridgeNightCard, cardMarks: CAMBRIDGE_NIGHT_MARKS },
};

export const getScene = (key: string) =>
  Object.hasOwn(scenes, key) ? scenes[key] : undefined;
