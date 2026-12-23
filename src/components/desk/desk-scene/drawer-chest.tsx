"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { type CSSProperties, useId, useReducer } from "react";
import { cn } from "@/utils/cn";
import { CaseFileDialog, caseFileOf, focusRingClass, freedScrap } from "./drawer-list";
import {
  type CaseFile,
  type DeskPlace,
  type Drawer,
  type OpenDrawer,
  type Sheet,
  type ShutDrawer,
  drawersReducer,
  initialDrawers,
  PLACE_NAMES,
  shutBy,
  shutMessage,
} from "./model";
import { FASTENING_WORDS, PULLS_TO_FREE } from "@/config/desk-fastening";

/** Where each place stands on the desk's front: two banks of three drawers either side of the kneehole, the pad on the top. */
const CELL: Record<DeskPlace, string> = {
  "left-top": "col-start-2 row-start-3",
  "left-middle": "col-start-2 row-start-4",
  "left-bottom": "col-start-2 row-start-5",
  "right-top": "col-start-4 row-start-3",
  "right-middle": "col-start-4 row-start-4",
  "right-bottom": "col-start-4 row-start-5",
  "under-pad": "col-start-2 row-start-1",
};

const PLATE: Record<DeskPlace, string> = {
  "left-top": "Top left",
  "left-middle": "Middle left",
  "left-bottom": "Bottom left",
  "right-top": "Top right",
  "right-middle": "Middle right",
  "right-bottom": "Bottom right",
  "under-pad": "Calendar",
};

/** A few degrees each way, by index, so the things in a drawer lie as if dropped there and the server render is stable. */
const LIE = ["-rotate-[1.2deg]", "rotate-[0.8deg]", "-rotate-[0.4deg]", "rotate-[1.4deg]", "-rotate-[0.9deg]"];

const wood = "border-2 border-ink bg-paper-shade";

const contentsOf = (drawer: Drawer) => (drawer.locked ? 0 : drawer.caseFiles.length + drawer.sheets.length);

function status(drawer: Drawer, open: boolean) {
  if (drawer.locked) return FASTENING_WORDS[drawer.fastening].caption;
  const count = contentsOf(drawer);
  if (open) return drawer.place === "under-pad" ? "Lifted" : "Open";
  if (count === 0) return "Empty";
  return drawer.place === "under-pad" ? `${count} under it` : `${count} inside`;
}

/** Walnut drawn as an engraving: long ink grain lines with a cathedral arch, shifted per piece so no two match. */
function GrainPattern({ id }: { id: string }) {
  return (
    <svg aria-hidden="true" className="absolute size-0">
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="360" height="44">
          <g fill="none" stroke="var(--color-paper-deep)" strokeWidth="1.25">
            <path d="M0 5 C60 2 120 8 180 5 S300 2 360 5" />
            <path d="M0 14 C90 11 150 18 240 14 S330 12 360 14" />
            <path d="M0 24 C40 26 100 20 180 23 S300 27 360 24" />
            <path d="M0 40 C120 37 240 43 360 40" />
          </g>
          <g fill="none" stroke="var(--color-ink-soft)" strokeWidth="0.75">
            <path d="M120 38 C165 29 215 29 262 38" />
            <path d="M150 35 C175 29 205 29 232 35" />
            <path d="M0 31 C70 29 110 33 180 31 S300 30 360 31" />
          </g>
        </pattern>
      </defs>
    </svg>
  );
}

function Grain({ pattern, shift }: { pattern: string; shift: number }) {
  const dx = (shift * 137) % 360;
  const dy = (shift * 17) % 44;
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
      <g transform={`translate(${-dx} ${-dy})`}>
        <rect x={dx} y={dy} width="100%" height="100%" fill={`url(#${pattern})`} />
      </g>
    </svg>
  );
}

/** A nickel bar pull standing off the front, its hard shadow under it. */
function Pull({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block h-2.5 w-[42%] max-w-36 min-w-14 border-2 border-ink bg-paper shadow-[0_3px_0_var(--color-ink-soft)]", className)}
    />
  );
}

function Keyhole() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0">
      <circle cx="10" cy="10" r="8.5" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2" />
      <circle cx="10" cy="8" r="2.6" fill="var(--color-ink)" />
      <path d="M8.6 9 L7.6 14.5 H12.4 L11.4 9 Z" fill="var(--color-ink)" />
    </svg>
  );
}

/** The little nickel frame with a card in it that names a drawer and says what it holds. */
function CardHolder({ drawer, open }: { drawer: Drawer; open: boolean }) {
  return (
    <span className="border-2 border-ink bg-paper-deep p-0.5">
      <span className="flex flex-col items-center gap-0.5 bg-paper px-1.5 pt-1 pb-0.5 leading-none">
        <span className="font-display text-[0.65rem] font-bold tracking-[0.08em] whitespace-nowrap uppercase sm:text-xs">
          {PLATE[drawer.place]}
        </span>
        <span className="text-[0.65rem] font-semibold sm:text-xs">
          {status(drawer, open)}
        </span>
      </span>
    </span>
  );
}

/** How far a jammed front gives on each pull, and where it springs back to and stays. Further every time. */
const CATCH_FAR = [0, 13, 19, 25];
const CATCH_REST = [0, 4, 8, 12];

const catchStyle = (pulls: number) =>
  ({
    "--jam-from": `${CATCH_REST[Math.max(pulls - 1, 0)]}px`,
    "--jam-far": `${CATCH_FAR[pulls]}px`,
    "--jam-rest": `${CATCH_REST[pulls]}px`,
  }) as CSSProperties;

/**
 * A torn corner of card hanging out of the gap over a jammed front, more of it with each pull. It is cut off level with
 * the top of the opening, so it comes from inside the desk rather than lying on it.
 */
function Caught({ pulls }: { pulls: number }) {
  const edges = "M2 -12 L4 19 L9 22 L11 21 L15 27 L22 26 L24 31 L27 30 L33 38 L40 36 L38 -12";
  return (
    <span className="absolute inset-0 z-20 [clip-path:inset(2px_-1rem_-2rem_0)]">
      <svg
        data-caught={pulls}
        viewBox="0 0 44 42"
        preserveAspectRatio="none"
        className={cn(
          "absolute top-0 right-0 rotate-[5deg] overflow-visible sm:right-[5%]",
          ["h-6 w-5 sm:h-10 sm:w-[16%]", "h-7 w-5 sm:h-13 sm:w-[19%]", "h-8 w-5 sm:h-16 sm:w-[22%]"][pulls],
        )}
      >
        <path d={edges} fill="var(--color-ink-soft)" transform="translate(3 4)" />
        <path d={edges} fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <path d="M10 13 L34 12 M12 18.5 L34 17.5 M20 24 L34 23" stroke="var(--color-ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

/**
 * A jammed drawer's front, held at its left end and hanging out at its right: the plank's top edge shows wider towards
 * the loose end, over the dark of the opening. A pull swings the loose end out, catches, and lets it part of the way back.
 */
function JammedFront({ drawer, tried, rattle, pulls, grain, index }: { drawer: ShutDrawer; tried: boolean; rattle: number; pulls: number; grain: string; index: number }) {
  return (
    <span aria-hidden="true" className="absolute inset-0">
      <span className="absolute inset-0 bg-ink" />
      <span
        key={rattle}
        style={catchStyle(pulls)}
        className={cn(
          "absolute inset-0 z-10 origin-left translate-y-1.5 rotate-(--jam-tilt) [--jam-tilt:3.5deg] sm:[--jam-tilt:2deg]",
          "motion-safe:translate-y-[calc(0.375rem+var(--jam-rest))]",
          tried && "motion-safe:[animation:drawer-catch_620ms_ease-out]",
        )}
      >
        <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="absolute inset-x-0 bottom-[calc(100%-1px)] h-2 w-full overflow-visible">
          <path d="M0 8 L98 0 L100 8 Z" fill="var(--color-paper-shade)" stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className={cn(wood, "absolute inset-0 flex items-center justify-center overflow-hidden px-1 text-ink shadow-[0_5px_0_var(--color-ink)]")}>
          <Grain pattern={grain} shift={index + 1} />
          <span className="relative flex w-full flex-col items-center gap-1.5">
            <CardHolder drawer={drawer} open={false} />
            <Pull />
          </span>
        </span>
      </span>
      {pulls < PULLS_TO_FREE && <Caught pulls={pulls} />}
    </span>
  );
}

function DrawerFront({ drawer, open, tried, rattle, grain, index }: { drawer: Drawer; open: boolean; tried: boolean; rattle: number; grain: string; index: number }) {
  return (
    <span aria-hidden="true" className="absolute inset-0">
      <span className={cn("absolute inset-0 bg-ink", !open && "invisible")}>
        {contentsOf(drawer) > 0 && (
          <>
            <span className="absolute top-0.5 left-[18%] h-2 w-[30%] border-2 border-b-0 border-ink bg-paper" />
            <span className="absolute top-1 left-[52%] h-2 w-[26%] border-2 border-b-0 border-ink bg-paper-deep" />
          </>
        )}
      </span>
      <span
        key={drawer.locked ? rattle : undefined}
        className={cn(
          wood,
          "absolute inset-0 flex items-center justify-center gap-2 overflow-hidden px-1 text-ink",
          "motion-safe:transition-[translate,scale,box-shadow] motion-safe:duration-150 motion-safe:ease-out",
          open && "z-10 translate-y-2 scale-x-[1.03] shadow-[0_4px_0_var(--color-ink)]",
          tried && "motion-safe:[animation:drawer-rattle_240ms_linear]",
        )}
      >
        <Grain pattern={grain} shift={index + 1} />
        <span className="relative flex w-full flex-col items-center gap-1.5">
          <CardHolder drawer={drawer} open={open} />
          {shutBy(drawer) === "lock" ? (
            <span className="flex w-full items-center justify-center gap-2">
              <Pull />
              <Keyhole />
            </span>
          ) : (
            <Pull />
          )}
        </span>
      </span>
    </span>
  );
}

/** The label's cord: through the eyelet, looped back on itself, one end cut short. */
const CORD = "M32 32 C20 20 12 24 6 30 C0 36 -6 38 -8 31 C-9 24 0 24 4 31 C8 39 0 46 -7 50";

/** The exhibit label that came away from behind a jammed drawer, lying under the desk: an eyelet, a string, a torn end. */
function TornLabel({ scrap }: { scrap: Sheet }) {
  const outline = "0,28 7,0 98,0 97,11 94.5,16 95.5,29 93,37 95.8,44 95,58 91.5,66 92.5,79 89,85 90.5,100 7,100 0,72";
  return (
    <Link
      href={scrap.href}
      prefetch={false}
      className={cn(
        "relative mx-auto flex min-h-28 w-[calc(100%-1.5rem)] max-w-[24rem] -rotate-2 flex-col justify-center gap-1 py-4 pr-7 pl-14 text-ink sm:pr-8 sm:pl-20 motion-safe:[animation:drawer-slide_150ms_ease-out]",
        focusRingClass,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full translate-x-1 translate-y-1">
        <polygon points={outline} fill="var(--cast)" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        <polygon points={outline} fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 64 64" className="absolute top-1/2 -left-2 size-14 -translate-y-1/2 overflow-visible sm:left-0 sm:size-16">
        <circle cx="32" cy="32" r="9" fill="var(--color-paper-deep)" stroke="var(--color-ink)" strokeWidth="2" />
        <circle cx="32" cy="32" r="4" fill="var(--color-ink)" />
        <g fill="none">
          <path d={CORD} stroke="var(--color-ink)" strokeWidth="6" />
          <path d={CORD} stroke="var(--color-paper-shade)" strokeWidth="2.5" />
        </g>
      </svg>
      <span className="relative font-display text-[0.7rem] font-bold tracking-[0.08em] uppercase">Torn from behind the drawer</span>
      <span className="relative border-b-2 border-ink pb-1 font-display text-2xl leading-tight font-bold tracking-[0.04em] uppercase">
        {scrap.title}
      </span>
      <span className="relative text-sm font-semibold">{scrap.typeName}</span>
    </Link>
  );
}

/** The tear-off calendar standing on the desk's top; lifted, it shows the corner of what lies under it. */
function Pad({ drawer, open, grain }: { drawer: Drawer; open: boolean; grain: string }) {
  const hides = contentsOf(drawer) > 0;
  return (
    <span aria-hidden="true" className="absolute inset-0 flex items-end">
      {hides && (
        <span
          className={cn(
            "absolute bottom-2 left-[58%] h-7 w-[62%] rotate-[4deg] border-2 border-ink bg-paper",
            "motion-safe:transition-[translate] motion-safe:duration-150",
            open && "translate-x-3",
          )}
        >
          <span className="absolute top-1.5 left-2 h-0.5 w-2/3 bg-ink-soft" />
          <span className="absolute top-3.5 left-2 h-0.5 w-1/2 bg-ink-soft" />
          <span className="absolute top-0 right-0 size-2.5 border-b-2 border-l-2 border-ink bg-paper-shade" />
        </span>
      )}
      <span className={cn(wood, "relative h-3 w-full overflow-hidden")}>
        <Grain pattern={grain} shift={9} />
      </span>
      <span
        className={cn(
          "absolute inset-x-[10%] top-0 bottom-2.5 flex origin-bottom flex-col border-2 border-ink bg-paper text-ink shadow-[3px_0_0_var(--color-paper-deep)]",
          "motion-safe:transition-[translate,rotate] motion-safe:duration-150 motion-safe:ease-out",
          open && "-translate-y-3 -rotate-6",
        )}
      >
        <span className="flex h-5 shrink-0 items-center justify-around border-b-2 border-ink bg-ludwig-red">
          <span className="h-3 w-1 -translate-y-2 border border-ink bg-paper" />
          <span className="h-3 w-1 -translate-y-2 border border-ink bg-paper" />
          <span className="h-3 w-1 -translate-y-2 border border-ink bg-paper" />
        </span>
        <span className="flex grow flex-col items-center justify-center gap-0.5 px-1 leading-none">
          <span className="font-display text-[0.65rem] font-bold tracking-[0.08em] uppercase sm:text-xs">{PLATE[drawer.place]}</span>
          <span className="text-[0.65rem] font-semibold sm:text-xs">{status(drawer, open)}</span>
        </span>
        <span className="mx-1 mb-1 h-1 border-t-2 border-paper-shade" />
      </span>
    </span>
  );
}

function Sheets({ drawer, onRead }: { drawer: OpenDrawer; onRead: (slug: string) => void }) {
  if (drawer.caseFiles.length + drawer.sheets.length === 0) {
    return <p className="py-6 text-center font-semibold">Nothing in here but dust.</p>;
  }
  return (
    <ul className="grid gap-x-5 gap-y-7 pt-8 sm:grid-cols-2 lg:grid-cols-3">
      {drawer.caseFiles.map((caseFile, index) => (
        <li key={caseFile.slug} className={cn("flex", LIE[index % LIE.length])}>
          <Folder caseFile={caseFile} onRead={onRead} />
        </li>
      ))}
      {drawer.sheets.map((sheet, index) => (
        <li key={sheet.id} className={cn("flex", LIE[(index + drawer.caseFiles.length) % LIE.length])}>
          <Link
            href={sheet.href}
            prefetch={false}
            className={cn(
              "paper-sheet flex min-h-24 w-full flex-col justify-between gap-2 p-3 hover:shadow-[3px_3px_0_var(--color-blood)] ink:hover:shadow-[3px_3px_0_var(--color-ludwig-red)]",
              focusRingClass,
            )}
          >
            <span className="font-display text-[0.7rem] font-bold tracking-[0.08em] uppercase">{sheet.typeName}</span>
            <span className="text-lg leading-tight font-semibold text-balance">{sheet.title}</span>
            <span className="flex items-center justify-between gap-2 text-sm">
              <span aria-hidden="true" className="block h-0.5 w-1/2 bg-paper-shade" />
              {sheet.solved && (
                <span className="inline-flex items-center gap-1 font-bold">
                  <Check aria-hidden="true" className="size-5 text-ludwig-red" strokeWidth={3} />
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
        "relative flex min-h-24 w-full flex-col gap-1 border-2 border-ink bg-paper p-3 text-left text-ink shadow-[3px_3px_0_var(--color-ink-soft)] hover:shadow-[3px_3px_0_var(--color-blood)] ink:hover:shadow-[3px_3px_0_var(--color-ludwig-red)]",
        focusRingClass,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute -top-[1.625rem] left-3 border-2 border-b-0 border-ink bg-paper px-2 py-0.5 font-display text-[0.7rem] leading-4 font-bold tracking-[0.08em] uppercase"
      >
        Case file
      </span>
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 border-b-2 border-ink bg-paper-shade" />
      <span className="mt-2 text-lg leading-tight font-semibold text-balance">{caseFile.title}</span>
      <span aria-hidden="true" className="mt-1 block h-0.5 w-2/3 bg-paper-shade" />
      <span aria-hidden="true" className="block h-0.5 w-1/2 bg-paper-shade" />
      <span
        aria-hidden="true"
        className={cn(
          "absolute right-3 bottom-3 -rotate-6 border-2 px-1.5 font-display text-xs font-bold tracking-[0.08em] uppercase",
          caseFile.closed ? "border-ludwig-red text-ludwig-red" : "border-ink text-ink",
        )}
      >
        {caseFile.closed ? "Closed" : "Open"}
      </span>
    </button>
  );
}

/** A drawer pulled out and seen from above: its walnut sides, its floor with what lies there, its front nearest the eye. */
function Tray({ drawer, grain, onRead }: { drawer: OpenDrawer; grain: string; onRead: (slug: string) => void }) {
  const pad = drawer.place === "under-pad";
  const id = `desk-place-${drawer.place}`;
  return (
    <section
      id={id}
      aria-label={`${PLACE_NAMES[drawer.place]}, contents`}
      className={cn(wood, "relative mx-auto w-full max-w-[56rem] p-3 text-ink shadow-[5px_5px_0_var(--cast)] sm:p-4 motion-safe:[animation:drawer-slide_150ms_ease-out]")}
    >
      <Grain pattern={grain} shift={drawer.place.length} />
      <div className="relative border-2 border-ink bg-paper-deep p-4 shadow-[inset_5px_5px_0_var(--color-ink-soft)] sm:p-5">
        <h3 className="font-display text-sm font-bold tracking-[0.08em] uppercase">{PLACE_NAMES[drawer.place]}</h3>
        {drawer.freed && <p className="paper-sheet mt-3 w-fit -rotate-1 px-4 py-2 font-semibold text-pretty">{drawer.freed}</p>}
        <Sheets drawer={drawer} onRead={onRead} />
      </div>
      {!pad && (
        <div aria-hidden="true" className="relative -mx-3 -mb-3 mt-3 flex h-8 items-center justify-center border-t-2 border-ink sm:-mx-4 sm:-mb-4 sm:mt-4">
          <Pull className="translate-y-[-1px]" />
        </div>
      )}
    </section>
  );
}

/**
 * The Desk's drawers where the 3D desk does not show: the desk's front drawn in ink on paper, its top with the calendar
 * pad on it, a bank of three drawers either side of the kneehole. They are the same disclosure buttons as `DrawerList`;
 * an open drawer is drawn pulled out and what it holds is laid out under the desk. A shut drawer shows its message when
 * pressed, and the server sent nothing of what is in it. A jammed one sits crooked with card caught over it, gives a
 * little on each press, and after the last its torn label lies under the desk.
 */
export function DrawerChest({ drawers }: { drawers: Drawer[] }) {
  const [state, dispatch] = useReducer(drawersReducer, initialDrawers);
  const grain = `${useId()}grain`;
  const tried = drawers.find((drawer): drawer is ShutDrawer => drawer.locked && state.tried === drawer.place);
  const open = drawers.find((drawer): drawer is OpenDrawer => !drawer.locked && state.open === drawer.place);
  const scraps = drawers.flatMap((drawer) => freedScrap(drawer, state.pulls[drawer.place]) ?? []);
  /** Only a desk with a jam, or one just freed, has anything to say; the region is there before it speaks. */
  const speaks = drawers.some((drawer) => (drawer.locked ? drawer.fastening === "jam" : drawer.freed));
  /** A jam's pulls and its freeing are heard; a lock's words are its button's description, as before. */
  const said =
    tried?.fastening === "jam"
      ? `${PLACE_NAMES[tried.place]} is ${FASTENING_WORDS.jam.state}. ${shutMessage(tried, state.pulls[tried.place])}${
          freedScrap(tried, state.pulls[tried.place]) ? " A torn label lies below the desk." : ""
        }`
      : (open?.freed ?? "");
  return (
    <div className="flex flex-col gap-6">
      <GrainPattern id={grain} />
      <div
        role="group"
        aria-label="Drawers"
        className="mx-auto grid w-full max-w-[56rem] grid-cols-[0.5rem_1fr_minmax(2.5rem,0.45fr)_1fr_0.5rem] grid-rows-[5.5rem_auto_repeat(3,minmax(4.75rem,auto))_auto_auto] sm:grid-cols-[1rem_1fr_minmax(4rem,0.6fr)_1fr_1rem] sm:grid-rows-[7rem_auto_repeat(3,minmax(5.75rem,auto))_auto_auto]"
      >
        <div aria-hidden="true" className={cn(wood, "relative col-span-5 col-start-1 row-start-2 h-5 overflow-hidden sm:h-7")}>
          <Grain pattern={grain} shift={11} />
          <span className="absolute inset-x-0 bottom-0 h-1 border-t-2 border-ink bg-paper-deep" />
        </div>
        {[2, 4].map((col) => (
          <div
            key={col}
            aria-hidden="true"
            className={cn(wood, "relative row-span-3 row-start-3 overflow-hidden border-t-0 bg-paper-deep", col === 2 ? "col-start-2" : "col-start-4")}
          >
            <Grain pattern={grain} shift={col * 3} />
          </div>
        ))}
        <div aria-hidden="true" className="relative col-start-3 row-span-2 row-start-3 overflow-hidden border-b-2 border-ink bg-paper-deep">
          <Grain pattern={grain} shift={7} />
          <span className="absolute inset-x-0 top-0 h-2.5 bg-ink-soft" />
        </div>
        {[2, 4].map((col) => (
          <div key={col} aria-hidden="true" className={cn("relative row-start-6 h-2.5 border-x-2 border-b-2 border-ink bg-ink-soft", col === 2 ? "col-start-2" : "col-start-4")} />
        ))}
        <div aria-hidden="true" className="relative col-span-5 col-start-1 row-start-7 h-14 border-b-2 border-border sm:h-20">
          <span className="absolute inset-x-[10%] bottom-0 h-3 bg-[repeating-linear-gradient(135deg,var(--cast)_0_2px,transparent_2px_6px)]" />
          {["left-[22%]", "right-[22%]"].map((place) => (
            <span key={place} className={cn("absolute top-0 bottom-0 w-4 sm:w-6", place)}>
              <span className="absolute inset-0 bg-ink [clip-path:polygon(0_0,100%_0,75%_100%,25%_100%)]" />
              <span className="absolute inset-[2px] bg-paper-shade [clip-path:polygon(0_0,100%_0,72%_100%,28%_100%)]" />
            </span>
          ))}
        </div>
        {drawers.map((drawer, index) => {
          const isOpen = open?.place === drawer.place;
          const pad = drawer.place === "under-pad";
          const id = `desk-place-${drawer.place}`;
          return (
            <button
              key={drawer.place}
              type="button"
              aria-expanded={drawer.locked ? undefined : isOpen}
              aria-controls={isOpen ? id : undefined}
              aria-describedby={drawer.locked ? `${id}-message` : undefined}
              onClick={() => dispatch({ type: "press", place: drawer.place, shut: shutBy(drawer) })}
              className={cn(
                "relative min-h-11",
                pad ? "z-10 ml-[6%] w-[min(8.5rem,72%)] self-stretch sm:ml-[10%] sm:w-40" : "m-1.5 sm:m-2",
                isOpen && "z-20",
                CELL[drawer.place],
                focusRingClass,
              )}
            >
              <span className="sr-only">
                {PLACE_NAMES[drawer.place]}
                {drawer.locked && `, ${FASTENING_WORDS[drawer.fastening].state}`}
              </span>
              {pad ? (
                <Pad drawer={drawer} open={isOpen} grain={grain} />
              ) : drawer.locked && drawer.fastening === "jam" ? (
                <JammedFront
                  drawer={drawer}
                  tried={tried?.place === drawer.place}
                  rattle={state.rattle}
                  pulls={state.pulls[drawer.place] ?? 0}
                  grain={grain}
                  index={index}
                />
              ) : (
                <DrawerFront drawer={drawer} open={isOpen} tried={tried?.place === drawer.place} rattle={state.rattle} grain={grain} index={index} />
              )}
            </button>
          );
        })}
      </div>
      {drawers.map((drawer) =>
        drawer.locked ? (
          <p
            key={drawer.place}
            id={`desk-place-${drawer.place}-message`}
            className={cn(
              tried?.place === drawer.place
                ? "paper-sheet mx-auto flex w-full max-w-[36rem] -rotate-1 items-start gap-3 px-4 py-3 font-semibold text-pretty"
                : "sr-only",
            )}
          >
            {tried?.place === drawer.place && drawer.fastening === "lock" && <Keyhole />}
            <span>{shutMessage(drawer, state.pulls[drawer.place])}</span>
          </p>
        ) : null,
      )}
      {speaks && (
        <p role="status" data-chest-status className="sr-only">
          {said}
        </p>
      )}
      {open && <Tray key={open.place} drawer={open} grain={grain} onRead={(slug) => dispatch({ type: "read", slug })} />}
      {scraps.map((scrap) => (
        <TornLabel key={scrap.id} scrap={scrap} />
      ))}
      <CaseFileDialog caseFile={caseFileOf(drawers, state.reading)} onClose={() => dispatch({ type: "back" })} />
    </div>
  );
}
