"use client";

import { Deferred } from "@/components/after-hydration";
import { MenuButton } from "./menu-button";
import type { MobileNavProps } from "./mobile-nav-sheet";

const loadSheet = () =>
  import("./mobile-nav-sheet").then((module) => module.MobileNavSheet);

export function MobileNav({ links, collectionLink }: MobileNavProps) {
  return (
    <Deferred
      load={loadSheet}
      props={{ links, collectionLink }}
      fallback={<MenuButton />}
    />
  );
}
