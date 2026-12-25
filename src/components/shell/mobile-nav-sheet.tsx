"use client";

import Link from "next/link";
import { useState } from "react";
import { useOpenRequested } from "@/components/after-hydration";
import type { bulletHoleLink } from "@/components/brand";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { BLUESKY_URL } from "@/config/about";
import type { NavLink } from "@/config/nav";
import { InstallMenuItem } from "./install-offer";
import { MenuButton } from "./menu-button";

export type MobileNavProps = {
  links: readonly NavLink[];
  collectionLink?: typeof bulletHoleLink;
};

const itemClass =
  "px-4 py-3 font-display text-lg font-semibold tracking-[0.04em] uppercase hover:bg-foreground hover:text-background focus-visible:outline-3 focus-visible:outline-solid focus-visible:-outline-offset-3 focus-visible:outline-ring";

export function MobileNavSheet({ links, collectionLink }: MobileNavProps) {
  const [open, setOpen] = useState(useOpenRequested());

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <MenuButton />
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-dvh overflow-y-auto pb-[env(safe-area-inset-bottom)]"
      >
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">
            Site navigation
          </SheetDescription>
        </SheetHeader>
        <nav aria-label="Primary" className="flex flex-col">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              prefetch={false}
              href={href}
              {...(href === "/puzzles" ? collectionLink : undefined)}
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col pb-4">
          <a
            href={BLUESKY_URL}
            target="_blank"
            rel="me noopener"
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            Bluesky
          </a>
          <InstallMenuItem />
        </div>
      </SheetContent>
    </Sheet>
  );
}
