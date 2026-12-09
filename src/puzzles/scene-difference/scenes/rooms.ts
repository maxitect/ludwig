"use client";

import type { ComponentType } from "react";
import type { Palette } from "@/components/three/palette";
import { Room as FixtureBoxRoom } from "./fixture-box-room/room";
import { Room as Room12 } from "./room-12/room";

/** Every scene's drawing by key, beside its data in `index.ts`. Only the three.js chunks import this. */
export const rooms: Readonly<Record<string, ComponentType<{ altered: boolean; palette: Palette }>>> = {
  "fixture-box-room": FixtureBoxRoom,
  "room-12": Room12,
};
