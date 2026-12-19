"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { saveFlatDesk } from "@/lib/actions/flat-desk";
import { cn } from "@/utils/cn";
import { deviceTier } from "@/utils/device-tier";
import { applyFlatDesk } from "@/utils/flat-desk";
import { webgl2 } from "./desk-scene/lazy-scene";
import { SceneWarning, sceneWarningAcknowledged } from "./scene-warning";

let canDraw: boolean | null = null;
const never = () => () => {};
/** Whether this browser could draw the scene at all, asked once a visit. */
const drawable = () => (canDraw ??= webgl2());

/**
 * The switch's place, the same in both views: the top right of the stage's `main`, its middle on the line the page title
 * is centred on (`top-11`, 44px down). Every page title is placed to that line, so the switch sits on the title's line.
 */
const slot = "absolute min-w-[6.75rem] touch:min-w-[6.75rem] top-11 right-4 z-20 -mt-4 sm:right-8 pointer-coarse:-mt-[1.375rem]";

/**
 * "Plain view" shows with the scene, and steps aside with the heading wherever the scene needs the top of the frame: a
 * drawer slid out (the camera frames the desk top), the whole drawer view on a short landscape screen, the easel's plan
 * chest (the board's cards rise behind the switch) and a turning leaf of the Casebook.
 */
const flatOnly = cn(
  "hidden book:inline-flex transition-[opacity,visibility] duration-150",
  "scene:group-has-[[data-view=drawers][data-open]:not([data-open=under-pad])]/desk:invisible scene:group-has-[[data-view=drawers][data-open]:not([data-open=under-pad])]/desk:opacity-0",
  "[@media(max-height:28rem)]:scene:group-has-[[data-view=drawers]]/desk:invisible [@media(max-height:28rem)]:scene:group-has-[[data-view=drawers]]/desk:opacity-0",
  "board:group-has-[[data-chest]]/desk:invisible board:group-has-[[data-chest]]/desk:opacity-0",
  "book:group-has-[[data-book-leaf=true]]/stage:invisible book:group-has-[[data-book-leaf=true]]/stage:opacity-0",
);

/** "3D view" shows only in the plain view and only where the scene could show: motion allowed, no scene failed this visit. */
const sceneOnly =
  "hidden motion-safe:[:root[data-flat-desk]:not([data-reduce-motion]):not(:has([data-desk-failed]))_&]:inline-flex";

/**
 * On a device that may draw the scene slowly (`deviceTier`, T290), "3D view" asks first, once: "Use 3D anyway" goes ahead
 * and is not asked again, "Stay in plain view" changes nothing.
 *
 * Switches the signed-in account between the 3D Desk and Casebook and their plain pages (`flat_desk`, T271): the root
 * attribute and its cookie change at once, so the view swaps in place, and the setting is saved behind it. `to="flat"`
 * is "Plain view", shown with the scene; `to="scene"` is "3D view", rendered on the server so it takes its place
 * before first paint, shown by CSS in the plain view, and dropped where the browser has no WebGL 2.
 */
export function ViewSwitch({ to }: { to: "flat" | "scene" }) {
  const canScene = useSyncExternalStore(never, drawable, () => true);
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState(false);
  if (to === "scene" && !canScene) return null;

  const choose = () => {
    if (to === "scene" && deviceTier() === "weak" && !sceneWarningAcknowledged()) {
      setAsking(true);
      return;
    }
    change();
  };

  const change = () => {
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
    <>
      <Button
        variant="secondary"
        size="sm"
        data-view-switch={to}
        disabled={pending}
        onClick={choose}
        className={cn("pointer-coarse:h-11", slot, to === "scene" ? sceneOnly : flatOnly)}
      >
        {to === "flat" ? "Plain view" : "3D view"}
      </Button>
      {to === "scene" && (
        <SceneWarning
          open={asking}
          onStay={() => setAsking(false)}
          onUse={() => {
            setAsking(false);
            change();
          }}
        />
      )}
    </>
  );
}
