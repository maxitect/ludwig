"use client";

import { type ComponentType, createElement } from "react";
import type { Palette } from "@/components/three/palette";
import { PlanRoom } from "../kit/plan-room";
import { Room as FixtureBoxRoom } from "./fixture-box-room/room";
import { plans } from "./plans";
import { Room as Room12 } from "./room-12/room";

type RoomProps = { altered: boolean; palette: Palette };

/**
 * Every scene's drawing by key, beside its data in `index.ts`. Only the three.js chunks import this. A generated room
 * adds no drawing of its own: one component draws every plan.
 */
export const rooms: Readonly<Record<string, ComponentType<RoomProps>>> = {
  "fixture-box-room": FixtureBoxRoom,
  "room-12": Room12,
  ...Object.fromEntries(Object.entries(plans).map(([key, plan]) => [key, (props: RoomProps) => createElement(PlanRoom, { plan, ...props })])),
};
