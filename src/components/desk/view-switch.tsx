"use client";

import { useSyncExternalStore, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { saveFlatDesk } from "@/lib/actions/flat-desk";
import { cn } from "@/utils/cn";
import { applyFlatDesk } from "@/utils/flat-desk";
import { webgl2 } from "./desk-scene/lazy-scene";

let canDraw: boolean | null = null;
const never = () => () => {};
/** Whether this browser could draw the scene at all, asked once a visit. */
const drawable = () => (canDraw ??= webgl2());

/**
 * The switch's place, the same in both views: the top right of the stage's `main`, its middle on the line the page title
 * is centred on (`top-11`, 44px down). Every page title is placed to that line, so the switch sits on the title's line.
 */
const slot = "absolute min-w-[6.75rem] top-11 right-4 z-20 -mt-4 sm:right-8 pointer-coarse:-mt-[1.375rem]";

const flatOnly = "hidden book:inline-flex";

/** "3D view" shows only in the plain view and only where the scene could show: motion allowed, no scene failed this visit. */
const sceneOnly =
  "hidden motion-safe:[:root[data-flat-desk]:not([data-reduce-motion]):not(:has([data-desk-failed]))_&]:inline-flex";

/**
 * Switches the signed-in account between the 3D Desk and Casebook and their plain pages (`flat_desk`, T271): the root
 * attribute and its cookie change at once, so the view swaps in place, and the setting is saved behind it. `to="flat"`
 * is "Plain view", shown with the scene; `to="scene"` is "3D view", rendered on the server so it takes its place
 * before first paint, shown by CSS in the plain view, and dropped where the browser has no WebGL 2.
 */
export function ViewSwitch({ to }: { to: "flat" | "scene" }) {
  const canScene = useSyncExternalStore(never, drawable, () => true);
  const [pending, start] = useTransition();
  if (to === "scene" && !canScene) return null;

  const choose = () => {
    const next = to === "flat";
    applyFlatDesk(next);
    requestAnimationFrame(() =>
      [...document.querySelectorAll<HTMLElement>("[data-view-switch]")].find((node) => node.getClientRects().length > 0)?.focus(),
    );
    start(async () => {
      try {
        await saveFlatDesk({ flatDesk: next });
      } catch {
        applyFlatDesk(!next);
      }
    });
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      data-view-switch={to}
      disabled={pending}
      onClick={choose}
      className={cn("pointer-coarse:h-11 pointer-coarse:min-w-11", slot, to === "scene" ? sceneOnly : flatOnly)}
    >
      {to === "flat" ? "Plain view" : "3D view"}
    </Button>
  );
}
