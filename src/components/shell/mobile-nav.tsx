"use client";

import { Deferred } from "@/components/after-hydration";
import { MenuButton } from "./menu-button";
import type { MobileNavProps } from "./mobile-nav-sheet";

const loadSheet = () =>
  import("./mobile-nav-sheet").then((module) => module.MobileNavSheet);

export function MobileNav({ links, collectionTransitionTypes }: MobileNavProps) {
  return (
    <Deferred
      load={loadSheet}
      props={{ links, collectionTransitionTypes }}
      fallback={<MenuButton />}
    />
  );
}
