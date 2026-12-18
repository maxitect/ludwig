"use client";

import Link from "next/link";
import { Check, Lock } from "lucide-react";
import { useReducer } from "react";
import { cn } from "@/utils/cn";
import { CaseFileDialog, caseFileOf, focusRingClass } from "./drawer-list";
import {
  type CaseFile,
  type DeskPlace,
  type Drawer,
  type OpenDrawer,
  drawersReducer,
  initialDrawers,
  PLACE_NAMES,
} from "./model";

/** Where each place stands in the chest's grid: two banks of three, the pad beside them (below them on a phone). */
const CELL: Record<DeskPlace, string> = {
  "left-top": "col-start-1 row-start-1",
  "left-middle": "col-start-1 row-start-2",
  "left-bottom": "col-start-1 row-start-3",
  "right-top": "col-start-2 row-start-1",
  "right-middle": "col-start-2 row-start-2",
  "right-bottom": "col-start-2 row-start-3",
  "under-pad": "col-span-2 row-start-4 sm:col-span-1 sm:col-start-3 sm:row-span-3 sm:row-start-1",
};

const PLATE: Record<DeskPlace, string> = {
  "left-top": "Top left",
  "left-middle": "Middle left",
  "left-bottom": "Bottom left",
  "right-top": "Top right",
  "right-middle": "Middle right",
  "right-bottom": "Bottom right",
  "under-pad": "Calendar pad",
};

const PEDESTAL = "col-span-1 row-span-3 row-start-1 border-2 border-t-[10px] border-ink bg-paper-shade shadow-[4px_4px_0_var(--cast)]";

const slide = "motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out";

const contentsOf = (drawer: Drawer) => (drawer.locked ? 0 : drawer.caseFiles.length + drawer.sheets.length);

function status(drawer: Drawer, open: boolean) {
  if (drawer.locked) return "Locked";
  if (open) return "Open";
  const count = contentsOf(drawer);
  return count === 0 ? "Empty" : `${count} inside`;
}

function Pull() {
  return <span aria-hidden="true" className="block h-2 w-16 border-2 border-ink bg-paper" />;
}

function DrawerFront({ drawer, open, tried, rattle }: { drawer: Drawer; open: boolean; tried: boolean; rattle: number }) {
  const pad = drawer.place === "under-pad";
  return (
    <>
      <span aria-hidden="true" className={cn("absolute inset-0 bg-ink", !open && "invisible")} />
      <span
        aria-hidden="true"
        className={cn(
          "relative flex h-full w-full flex-col items-center justify-center gap-1.5 border-2 border-ink px-1 py-1.5 text-center text-ink",
          slide,
          pad ? "bg-paper-deep" : "bg-paper-deep shadow-[inset_0_0_0_3px_var(--color-paper-shade)]",
          drawer.locked &&
            "bg-[repeating-linear-gradient(135deg,var(--color-paper-deep)_0_7px,var(--color-paper-shade)_7px_9px)]",
          open && "translate-y-2 bg-paper shadow-[5px_5px_0_var(--cast)]",
        )}
      >
        {pad && (
          <span className="absolute inset-x-0 top-0 flex h-4 items-center justify-around bg-ink">
            <span className="size-1.5 bg-paper" />
            <span className="size-1.5 bg-paper" />
            <span className="size-1.5 bg-paper" />
          </span>
        )}
        <span
          className={cn(
            "border border-ink bg-paper px-1.5 py-0.5 font-display text-[0.7rem] leading-none font-bold tracking-[0.06em] uppercase",
            pad && "mt-3",
          )}
        >
          {PLATE[drawer.place]}
        </span>
        {drawer.locked ? (
          <span
            key={rattle}
            className={cn(
              "flex items-center gap-1 text-xs font-bold",
              tried && "motion-safe:[animation:drawer-rattle_300ms_linear]",
            )}
          >
            <Lock aria-hidden="true" className="size-4" strokeWidth={2.5} />
            Locked
          </span>
        ) : (
          <>
            {!pad && <Pull />}
            <span className="text-xs font-semibold">{status(drawer, open)}</span>
          </>
        )}
      </span>
    </>
  );
}

function Sheets({ drawer, onRead }: { drawer: OpenDrawer; onRead: (slug: string) => void }) {
  if (drawer.caseFiles.length + drawer.sheets.length === 0) return <p className="text-sm font-semibold">Empty.</p>;
  return (
    <ul className="grid gap-x-4 gap-y-6 pt-9 sm:grid-cols-2 lg:grid-cols-3">
      {drawer.caseFiles.map((caseFile) => (
        <li key={caseFile.slug} className="flex">
          <Folder caseFile={caseFile} onRead={onRead} />
        </li>
      ))}
      {drawer.sheets.map((sheet) => (
        <li key={sheet.id} className="flex">
          <Link
            href={sheet.href}
            prefetch={false}
            className={cn(
              "paper-sheet flex min-h-16 w-full flex-col gap-1 p-3 hover:shadow-[3px_3px_0_var(--color-blood)] ink:hover:shadow-[3px_3px_0_var(--color-ludwig-red)]",
              focusRingClass,
            )}
          >
            <span className="font-semibold text-balance">{sheet.title}</span>
            <span className="flex flex-wrap items-center gap-x-2 text-sm">
              {sheet.typeName}
              {sheet.solved && (
                <span className="inline-flex items-center gap-1 font-bold">
                  <Check aria-hidden="true" className="size-4" />
                  Solved
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Folder({ caseFile, onRead }: { caseFile: CaseFile; onRead: (slug: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onRead(caseFile.slug)}
      aria-label={`Case file: ${caseFile.title}${caseFile.closed ? ", closed" : ", open"}`}
      className={cn(
        "relative min-h-20 w-full border-2 border-ink bg-paper-deep p-3 text-left text-ink shadow-[3px_3px_0_var(--cast)] hover:shadow-[3px_3px_0_var(--color-blood)] ink:hover:shadow-[3px_3px_0_var(--color-ludwig-red)]",
        focusRingClass,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute -top-[1.625rem] left-3 border-2 border-b-0 border-ink bg-paper-deep px-2 py-0.5 font-display text-[0.7rem] leading-4 font-bold tracking-[0.06em] uppercase",
          caseFile.closed && "text-crayon",
        )}
      >
        {caseFile.closed ? "Closed" : "Open"}
      </span>
      <span className="font-semibold text-balance">{caseFile.title}</span>
      <span aria-hidden="true" className="mt-2 block h-0.5 w-2/3 bg-ink-soft" />
      <span aria-hidden="true" className="mt-1.5 block h-0.5 w-1/2 bg-ink-soft" />
    </button>
  );
}

/**
 * The Desk's drawers where the 3D desk does not show: a chest front with a drawer front for each place, the calendar
 * pad beside it. They are the same disclosure buttons as `DrawerList`; an open drawer is drawn pulled out and lays what
 * it holds under the chest. A locked drawer shows its message when pressed, and the server sent nothing else of it.
 */
export function DrawerChest({ drawers }: { drawers: Drawer[] }) {
  const [state, dispatch] = useReducer(drawersReducer, initialDrawers);
  return (
    <>
      <div role="group" aria-label="Drawers" className="grid grid-cols-2 grid-rows-[repeat(3,minmax(4.5rem,1fr))] gap-x-5 sm:grid-cols-[1fr_1fr_minmax(9rem,0.7fr)] sm:gap-x-6">
        <div aria-hidden="true" className={cn(PEDESTAL, "col-start-1")} />
        <div aria-hidden="true" className={cn(PEDESTAL, "col-start-2")} />
        {drawers.map((drawer) => {
          const open = !drawer.locked && state.open === drawer.place;
          const tried = drawer.locked && state.tried === drawer.place;
          const id = `desk-place-${drawer.place}`;
          return (
            <div
              key={drawer.place}
              className={cn("relative z-10 m-2 mt-3 first:mt-3", CELL[drawer.place], drawer.place === "under-pad" && "m-0 mt-4 sm:mt-0 sm:self-start")}
            >
              <button
                type="button"
                aria-expanded={drawer.locked ? undefined : open}
                aria-controls={open ? id : undefined}
                aria-describedby={drawer.locked ? `${id}-message` : undefined}
                onClick={() => dispatch({ type: "press", place: drawer.place, locked: drawer.locked })}
                className={cn("relative block h-full min-h-[2.75rem] w-full", drawer.place === "under-pad" && "sm:h-44", focusRingClass)}
              >
                <span className="sr-only">
                  {PLACE_NAMES[drawer.place]}
                  {drawer.locked ? ", locked" : open ? ", open" : ""}
                </span>
                <DrawerFront drawer={drawer} open={open} tried={tried} rattle={state.rattle} />
              </button>
            </div>
          );
        })}
      </div>
      {drawers.map((drawer) => {
        const id = `desk-place-${drawer.place}`;
        if (drawer.locked) {
          const tried = state.tried === drawer.place;
          return (
            <p
              key={drawer.place}
              id={`${id}-message`}
              className={cn(tried ? "border-2 border-ink bg-paper px-4 py-3 font-semibold text-pretty text-ink shadow-[4px_4px_0_var(--cast)]" : "sr-only")}
            >
              {tried && <Lock aria-hidden="true" className="mr-2 mb-0.5 inline size-4" strokeWidth={2.5} />}
              {drawer.message}
            </p>
          );
        }
        if (state.open !== drawer.place) return null;
        return (
          <section
            key={drawer.place}
            id={id}
            aria-label={`${PLACE_NAMES[drawer.place]}, contents`}
            className="border-2 border-ink bg-paper-shade p-4 text-ink shadow-[4px_4px_0_var(--cast)] motion-safe:[animation:drawer-slide_150ms_ease-out]"
          >
            <h3 className="font-display text-sm font-bold tracking-[0.06em] uppercase">{PLACE_NAMES[drawer.place]}</h3>
            <Sheets drawer={drawer} onRead={(slug) => dispatch({ type: "read", slug })} />
          </section>
        );
      })}
      <CaseFileDialog caseFile={caseFileOf(drawers, state.reading)} onClose={() => dispatch({ type: "back" })} />
    </>
  );
}
