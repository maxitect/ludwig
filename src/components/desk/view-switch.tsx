"use client";

import { useSyncExternalStore, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { saveFlatDesk } from "@/lib/actions/flat-desk";
import { cn } from "@/utils/cn";
import { applyFlatDesk } from "@/utils/flat-desk";
import { useFlatDesk } from "@/utils/use-flat-desk";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { webgl2 } from "./desk-scene/lazy-scene";

let canDraw: boolean | null = null;
const never = () => () => {};
/** Whether this browser could draw the scene at all, asked once a visit. */
const drawable = () => (canDraw ??= webgl2());

/**
 * Switches the signed-in account between the 3D Desk and Casebook and their plain pages (`flat_desk`, T271): the root
 * attribute and its cookie change at once, so the view swaps in place, and the setting is saved behind it. `to="flat"`
 * is "Plain view", set in the scene's chrome; `to="scene"` is "3D view", shown only in the plain view and only where the
 * scene could show (motion allowed, WebGL 2, no scene failed this visit).
 */
export function ViewSwitch({ to, className }: { to: "flat" | "scene"; className?: string }) {
  const flat = useFlatDesk();
  const reduceMotion = useReduceMotion();
  const canScene = useSyncExternalStore(never, drawable, () => false);
  const [pending, start] = useTransition();
  if (to === "scene" && (!flat || reduceMotion || !canScene)) return null;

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
      className={cn("pointer-coarse:h-11 pointer-coarse:min-w-11", to === "scene" && "[:root:has([data-desk-failed])_&]:hidden", className)}
    >
      {to === "flat" ? "Plain view" : "3D view"}
    </Button>
  );
}
