"use client";

import type { ComponentType } from "react";
import type { Palette } from "@/components/three/palette";
import { Room as FixtureBoxRoom } from "./fixture-box-room/room";
import { Room as Room12 } from "./room-12/room";

/**
 * The drawing of every scene modelled by hand, by key, beside its data in `index.ts`. Only the three.js chunks import
 * this. A generated room has none: `PlanRoom` draws every plan.
 */
export const rooms: Readonly<Record<string, ComponentType<{ altered: boolean; palette: Palette }>>> = {
  "fixture-box-room": FixtureBoxRoom,
  "room-12": Room12,
};
