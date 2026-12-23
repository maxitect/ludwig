"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/utils/cn";
import {
  type CaseFile,
  type DeskPlace,
  type Drawer,
  type Drawers,
  PLACE_NAMES,
  shutBy,
  shutMessage,
} from "./model";
import { FASTENING_WORDS, PULLS_TO_FREE, type Fastening } from "@/config/desk-fastening";

export const focusRingClass =
  "focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

export const listLinkClass = `block truncate py-0.5 text-left text-sm underline-offset-4 hover:underline ${focusRingClass}`;

export const drawerKey = (place: DeskPlace) => `drawer:${place}`;
export const caseKey = (slug: string) => `case:${slug}`;
export const findKey = (id: string) => `find:${id}`;

/** What the 3D views' status lines add once the label is free: where it is. */
export const LABEL_HANGS = "A torn label hangs from the drawer.";

/** The card a jam has given up: its key puzzle, once the drawer has had enough pulls. */
export const freedScrap = (drawer: Drawer, pulls = 0) =>
  drawer.locked && drawer.fastening === "jam" && pulls >= PULLS_TO_FREE ? drawer.scrap : null;

/**
 * The Desk's places as real buttons and links: each drawer (and the calendar pad) is a disclosure that shows what lies
 * there once opened. A shut drawer says why it is shut and shows nothing of its contents; the server never sent them.
 * A jammed one adds the link to its torn label after the last pull.
 */
export function DrawerList({
  drawers,
  state,
  onPress,
  onRead,
  register,
  onFocusPlace,
  className,
}: {
  drawers: Drawer[];
  state: Drawers;
  onPress: (place: DeskPlace, shut: Fastening | null) => void;
  onRead: (slug: string) => void;
  register?: (key: string, node: HTMLElement | null) => void;
  onFocusPlace?: (place: DeskPlace) => void;
  className?: string;
}) {
  return (
    <ul className={className}>
      {drawers.map((drawer) => {
        const open = !drawer.locked && state.open === drawer.place;
        const id = `desk-place-${drawer.place}`;
        const scrap = freedScrap(drawer, state.pulls[drawer.place]);
        return (
          <li key={drawer.place}>
            <button
              type="button"
              className={cn(listLinkClass, "w-full")}
              aria-expanded={drawer.locked ? undefined : open}
              aria-controls={open ? id : undefined}
              ref={(node) => register?.(drawerKey(drawer.place), node)}
              onFocus={() => onFocusPlace?.(drawer.place)}
              onClick={() => onPress(drawer.place, shutBy(drawer))}
            >
              <span className="font-semibold">{PLACE_NAMES[drawer.place]}</span>
              {drawer.locked ? `, ${FASTENING_WORDS[drawer.fastening].state}` : open ? ", open" : ""}
            </button>
            {drawer.locked && <p className="pb-1 text-sm text-pretty">{shutMessage(drawer, state.pulls[drawer.place])}</p>}
            {scrap && (
              <Link
                href={scrap.href}
                prefetch={false}
                className={cn(listLinkClass, "pb-1")}
                ref={(node) => register?.(findKey(scrap.id), node)}
              >
                Torn label: <span className="font-semibold">{scrap.title}</span>, {scrap.typeName}
              </Link>
            )}
            {open && (
              <ul id={id} className="pb-1 pl-3">
                {drawer.freed && <li className="text-sm text-pretty">{drawer.freed}</li>}
                {drawer.caseFiles.length + drawer.sheets.length === 0 && <li className="text-sm">Empty.</li>}
                {drawer.caseFiles.map((caseFile) => (
                  <li key={caseFile.slug}>
                    <button
                      type="button"
                      className={cn(listLinkClass, "w-full")}
                      ref={(node) => register?.(caseKey(caseFile.slug), node)}
                      onClick={() => onRead(caseFile.slug)}
                    >
                      Case file: <span className="font-semibold">{caseFile.title}</span>
                      {caseFile.closed ? ", closed" : ", open"}
                    </button>
                  </li>
                ))}
                {drawer.sheets.map((sheet) => (
                  <li key={sheet.id}>
                    <Link
                      href={sheet.href}
                      prefetch={false}
                      className={listLinkClass}
                      ref={(node) => register?.(findKey(sheet.id), node)}
                    >
                      <span className="font-semibold">{sheet.title}</span>, {sheet.typeName}
                      {sheet.solved ? ", solved" : ""}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** A case file taken out of its drawer: the police report, then the puzzles that cracked it. */
export function CaseFileDialog({ caseFile, onClose }: { caseFile: CaseFile | null; onClose: () => void }) {
  /** Opened from state, the dialog has no trigger to give focus back to, so it remembers what had it. */
  const opener = useRef<Element | null>(null);
  return (
    <Dialog open={caseFile !== null} onOpenChange={(next) => !next && onClose()}>
      {caseFile && (
        <DialogContent
          showCloseButton={false}
          onOpenAutoFocus={() => {
            opener.current = document.activeElement;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (opener.current instanceof HTMLElement) opener.current.focus();
          }}
          className="border-0 bg-transparent p-0 shadow-none sm:max-w-2xl"
        >
          <div className="paper-sheet panel-scroll flex max-h-[calc(100svh-2rem)] flex-col gap-4 p-6 shadow-[14px_14px_0_var(--cast)]">
          <DialogHeader>
            <p className="font-display text-sm tracking-[0.04em] uppercase">Case file</p>
            <DialogTitle className="text-2xl">{caseFile.title}</DialogTitle>
            <DialogDescription className={cn("text-current", caseFile.closed && "sr-only")}>
              {caseFile.closed
                ? "The police report, and the puzzles that cracked the case."
                : "This case is open. The police report so far, and the puzzles that are leads still to follow."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 border-y-2 border-current py-4">
            {caseFile.report.map((paragraph, index) => (
              <p key={index} className={cn("text-pretty", index === 0 && "font-semibold")}>
                {paragraph}
              </p>
            ))}
          </div>
          <section aria-labelledby={`cracked-${caseFile.slug}`} className="flex flex-col gap-2">
            <h3 id={`cracked-${caseFile.slug}`} className="font-display text-sm font-bold tracking-[0.04em] uppercase">
              {caseFile.closed ? "The puzzles that cracked it" : "Leads to follow"}
            </h3>
            <ol className="flex flex-col gap-1">
              {caseFile.sheets.map((sheet, index) => (
                <li key={sheet.id} className="flex items-baseline gap-2">
                  <span className="font-display font-bold">{index + 1}.</span>
                  <Link
                    href={sheet.href}
                    prefetch={false}
                    className="font-semibold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {sheet.title}
                  </Link>
                  <span className="text-sm">
                    {sheet.typeName}
                    {sheet.solved ? ", solved" : ""}
                  </span>
                </li>
              ))}
            </ol>
          </section>
          <DialogFooter showCloseButton />
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

/** A find (a hidden puzzle, or the note under the pad) by its `findKey`, and whether it is the note. */
export function findOf(drawers: Drawer[], key: string | null) {
  if (!key) return null;
  for (const drawer of drawers) {
    if (drawer.locked) {
      if (drawer.fastening === "jam" && findKey(drawer.scrap.id) === key) return { sheet: drawer.scrap, note: true };
      continue;
    }
    const sheet = drawer.sheets.find((candidate) => findKey(candidate.id) === key);
    if (sheet) return { sheet, note: drawer.place === "under-pad" };
  }
  return null;
}

export function caseFileOf(drawers: Drawer[], slug: string | null) {
  if (!slug) return null;
  for (const drawer of drawers) {
    if (drawer.locked) continue;
    const found = drawer.caseFiles.find((caseFile) => caseFile.slug === slug);
    if (found) return found;
  }
  return null;
}
