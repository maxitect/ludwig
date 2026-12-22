import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import type { CameraStep } from "./derive";

/** What each camera button is called, and what a screen reader hears once it has moved. */
export const STEPS: Record<CameraStep, { name: string; said: string }> = {
  "move-left": { name: "Move left", said: "Moved left." },
  "move-up": { name: "Move up", said: "Moved up." },
  "move-down": { name: "Move down", said: "Moved down." },
  "move-right": { name: "Move right", said: "Moved right." },
  "turn-left": { name: "Turn left", said: "Turned left." },
  "turn-up": { name: "Turn up", said: "Turned up." },
  "turn-down": { name: "Turn down", said: "Turned down." },
  "turn-right": { name: "Turn right", said: "Turned right." },
  "zoom-in": { name: "Zoom in", said: "Zoomed in." },
  "zoom-out": { name: "Zoom out", said: "Zoomed out." },
};

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "square",
  strokeLinejoin: "miter",
} as const;

function Glyph({ children, className, box = 24 }: { children: ReactNode; className?: string; box?: number }) {
  return (
    <svg viewBox={`0 0 ${box} ${box}`} aria-hidden="true" className={className}>
      {children}
    </svg>
  );
}

const ARROW = (
  <g {...stroke}>
    <path d="M19 12H6" />
    <path d="M11 6.5 5.5 12l5.5 5.5" />
  </g>
);

/** An orbit: a swing round the near side of the room, arriving on the left. */
const ORBIT = (
  <g>
    <path {...stroke} d="M20.5 7.5a8.5 8 0 0 1-16 3.5" />
    <path d="M1 12.5 5.5 6l3.5 7z" fill="currentColor" />
  </g>
);

const turn: Record<"up" | "left" | "right" | "down", string | undefined> = {
  left: undefined,
  right: "matrix(-1 0 0 1 24 0)",
  up: "matrix(0 1 1 0 0 0)",
  down: "matrix(0 -1 1 0 0 24)",
};

const move: Record<"up" | "left" | "right" | "down", number> = { left: 0, up: 90, right: 180, down: 270 };

function StepGlyph({ step }: { step: CameraStep }) {
  const [kind, way] = step.split("-") as ["move" | "turn" | "zoom", string];
  if (kind === "zoom") {
    return (
      <Glyph>
        <path {...stroke} d={way === "in" ? "M12 5v14M5 12h14" : "M5 12h14"} />
      </Glyph>
    );
  }
  const side = way as keyof typeof move;
  return (
    <Glyph>
      {kind === "move" ? <g transform={`rotate(${move[side]} 12 12)`}>{ARROW}</g> : <g transform={turn[side]}>{ORBIT}</g>}
    </Glyph>
  );
}

type Steps = { disabled: boolean; onStep(step: CameraStep): void };

function StepButton({ step, disabled, onStep, className }: Steps & { step: CameraStep; className?: string }) {
  return (
    <Button
      variant="secondary"
      size="icon"
      aria-label={STEPS[step].name}
      title={STEPS[step].name}
      data-step={step}
      disabled={disabled}
      className={className}
      onClick={() => onStep(step)}
    >
      <StepGlyph step={step} />
    </Button>
  );
}

const Label = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span aria-hidden="true" className={cn("font-display text-xs font-semibold tracking-[0.12em] uppercase", className)}>
    {children}
  </span>
);

/** Four arrows as a keyboard sets them, up over left, down and right; in one row under `touch`. In tab order. */
function Pad({ kind, label, ...steps }: Steps & { kind: "move" | "turn"; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 touch:flex-row touch:justify-between touch:gap-0">
      <Label className="touch:text-[0.625rem] touch:tracking-normal touch-flat:hidden">{label}</Label>
      <div className="grid grid-cols-3 gap-1 touch:grid-cols-4">
        <StepButton step={`${kind}-left`} {...steps} className="col-start-1 row-start-2 touch:col-start-auto touch:row-start-auto" />
        <StepButton step={`${kind}-up`} {...steps} className="col-start-2 row-start-1 touch:col-start-auto touch:row-start-auto" />
        <StepButton step={`${kind}-down`} {...steps} className="col-start-2 row-start-2 touch:col-start-auto touch:row-start-auto" />
        <StepButton step={`${kind}-right`} {...steps} className="col-start-3 row-start-2 touch:col-start-auto touch:row-start-auto" />
      </div>
    </div>
  );
}

export const WholeRoomGlyph = () => (
  <Glyph className="size-6">
    <path {...stroke} d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" />
    <path d="M9 9h6v6H9z" fill="currentColor" />
  </Glyph>
);

/** Every camera move as a button, beside "Back to the whole room". */
export function CameraButtons({ onBack, ...steps }: Steps & { onBack(): void }) {
  return (
    <div
      role="group"
      aria-label="Camera"
      data-camera-buttons=""
      className="flex items-stretch gap-3 touch:grid touch:max-w-92 touch:grid-cols-[1fr_auto_auto] touch:gap-x-1.5 touch:gap-y-1.5 touch-flat:flex touch-flat:max-w-none touch-flat:justify-between"
    >
      <Pad kind="move" label="Move" {...steps} />
      <Pad kind="turn" label="Turn" {...steps} />
      <div className="flex flex-col items-center gap-1 touch:col-start-2 touch:row-span-2 touch:row-start-1">
        <Label className="touch:hidden">Zoom</Label>
        <div className="grid gap-1 touch:gap-1.5 touch-flat:grid-cols-2">
          <StepButton step="zoom-in" {...steps} />
          <StepButton step="zoom-out" {...steps} />
        </div>
      </div>
      <Button
        variant="secondary"
        size="sm"
        aria-label="Back to the whole room"
        title="Back to the whole room"
        disabled={steps.disabled}
        onClick={onBack}
        className="mt-5 h-auto w-21 flex-col gap-1.5 px-1 text-center leading-tight whitespace-normal touch:col-start-3 touch:row-span-2 touch:row-start-1 touch:mt-0 touch:h-auto touch:w-auto touch:max-w-16 max-[380px]:touch:text-[0px] touch-flat:w-11 touch-flat:text-[0px]"
      >
        <WholeRoomGlyph />
        Whole room
      </Button>
    </div>
  );
}

const Key = ({ children, wide = false }: { children: ReactNode; wide?: boolean }) => (
  <kbd
    className={cn(
      "inline-flex h-5 items-center justify-center border-2 border-border bg-background font-display text-[0.625rem] leading-none font-bold shadow-[1px_1px_0_var(--cast)]",
      wide ? "px-1 pt-px" : "w-5",
    )}
  >
    {children}
  </kbd>
);

/** A keycap's legend drawn in the buttons' stroke, so it stays crisp at 12 px. */
const keyGlyphs = {
  left: "M10 6H2.5M5.5 3 2.5 6l3 3",
  up: "M6 10V2.5M3 5.5l3-3 3 3",
  down: "M6 2v7.5M3 6.5l3 3 3-3",
  right: "M2 6h7.5M6.5 3l3 3-3 3",
  plus: "M6 2v8M2 6h8",
  minus: "M2 6h8",
  enter: "M10 2v5H3M5.5 4.5 3 7l2.5 2.5",
} as const;

const GlyphKey = ({ glyph }: { glyph: keyof typeof keyGlyphs }) => (
  <Key>
    <svg viewBox="0 0 12 12" className="size-3">
      <path {...stroke} strokeWidth={1.5} d={keyGlyphs[glyph]} />
    </svg>
  </Key>
);

/** A mouse, chamfered, with one part lit: the left or right button, or the wheel. */
function Mouse({ lit }: { lit: "left" | "right" | "wheel" }) {
  return (
    <g>
      {lit === "left" && <path d="M7 3h5v9H4V6z" className="fill-ludwig-red" />}
      {lit === "right" && <path d="M12 3h5l3 3v6h-8z" className="fill-ludwig-red" />}
      {lit === "wheel" && <path d="M10.5 5.5h3v5h-3z" className="fill-ludwig-red" />}
      <path {...stroke} d="M7 3h10l3 3v19l-3 3H7l-3-3V6zM4 12h16M12 3v9" />
      {lit !== "wheel" && <path {...stroke} d="M10.5 5.5h3v5h-3z" strokeWidth={1.5} />}
    </g>
  );
}

/** A fingertip on the glass, seen from behind: its nail, and where it touches in red. */
const Finger = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cx="0" cy="-1" r="3" className="fill-ludwig-red" />
    <path {...stroke} d="M-4 14V0a4 4 0 0 1 8 0v14" />
    <path {...stroke} strokeWidth={1.25} d="M-2 4V1.5a2 2 0 0 1 4 0V4z" />
  </g>
);

const pictograms = {
  drag: (
    <>
      <Mouse lit="left" />
      <path {...stroke} d="M25 15h10M28 12l-3 3 3 3M32 12l3 3-3 3" strokeWidth={1.75} />
    </>
  ),
  orbit: (
    <>
      <Mouse lit="right" />
      <g transform="translate(22.5 6.5) scale(0.7)">{ORBIT}</g>
    </>
  ),
  scroll: (
    <>
      <Mouse lit="wheel" />
      <path {...stroke} d="M30 6v14M27 9l3-3 3 3M27 17l3 3 3-3" strokeWidth={1.75} />
    </>
  ),
  click: (
    <>
      <Mouse lit="left" />
      <path {...stroke} d="M30 9v4M30 21v4M24 17h4M32 17h4" strokeWidth={1.75} />
      <rect x="28.5" y="15.5" width="3" height="3" className="fill-ludwig-red" />
    </>
  ),
  "touch-drag": (
    <>
      <Finger x={20} y={15} />
      <path {...stroke} d="M7 5h26M10 2 7 5l3 3M30 2l3 3-3 3" strokeWidth={1.75} />
    </>
  ),
  pinch: (
    <>
      <Finger x={13} y={15} />
      <Finger x={27} y={15} />
      <path {...stroke} d="M3 9h5M5 6.5 2.5 9 5 11.5M37 9h-5M35 6.5 37.5 9 35 11.5" strokeWidth={1.75} />
    </>
  ),
  tap: (
    <>
      <Finger x={20} y={15} />
      <path {...stroke} d="M13 8.5a7 7 0 0 1 14 0" strokeWidth={1.75} />
    </>
  ),
  "touch-turn": (
    <>
      <Finger x={14} y={16} />
      <Finger x={25} y={16} />
      <path {...stroke} d="M34 5C28 1 12 1 6 5" strokeWidth={1.75} />
      <path d="M2.5 7.5 4 1.5l4.5 4.5z" fill="currentColor" />
    </>
  ),
} satisfies Record<string, ReactNode>;

function Item({ pictogram, verb, how, keys }: { pictogram: keyof typeof pictograms; verb: string; how: string; keys?: ReactNode }) {
  return (
    <li className="flex items-center gap-2 in-data-small:flex-col in-data-small:gap-0 in-data-small:text-center">
      <svg viewBox="0 0 40 30" className="-ml-1 h-10 w-[3.3rem] shrink-0 text-foreground in-data-small:ml-0 in-data-small:h-7" aria-hidden="true">
        {pictograms[pictogram]}
      </svg>
      <span className="flex flex-col gap-0.5 leading-tight in-data-small:leading-none">
        <span className="flex items-baseline gap-1.5 whitespace-nowrap in-data-small:flex-col in-data-small:items-center in-data-small:gap-0">
          <span className="font-display text-xs font-bold tracking-[0.08em] uppercase">{verb}</span>
          <span className="text-xs">{how}</span>
        </span>
        {keys && <span className="flex items-center gap-0.5 pt-0.5 md:max-lg:hidden">{keys}</span>}
      </span>
    </li>
  );
}

/**
 * The board's controls as a legend of drawn pictograms, mouse and keys; `TouchHint` stands in for it under `touch`.
 * Both are a picture of the hidden text description, so screen readers skip them.
 */
export function MouseHint({ className }: { className?: string | false }) {
  return (
    <ul aria-hidden="true" data-controls-hint="mouse" className={cn("m-0 grid list-none gap-x-4 gap-y-2 p-0 sm:grid-cols-2 md:gap-x-2 md:grid-cols-4 lg:gap-x-4 touch:hidden", className)}>
      <Item pictogram="drag" verb="Move" how="Drag" keys={<><Key wide>Shift</Key><Arrows /></>} />
      <Item pictogram="orbit" verb="Turn" how="Right-drag" keys={<><Key wide>Alt</Key><Arrows /></>} />
      <Item pictogram="scroll" verb="Zoom" how="Scroll" keys={<><GlyphKey glyph="plus" /><GlyphKey glyph="minus" /></>} />
      <Item pictogram="click" verb="Try a spot" how="Click" keys={<><Arrows /><GlyphKey glyph="enter" /></>} />
    </ul>
  );
}

const touchItems = (
  <>
    <Item pictogram="touch-drag" verb="Move" how="Drag" />
    <Item pictogram="touch-turn" verb="Turn" how="Two fingers" />
    <Item pictogram="pinch" verb="Zoom" how="Pinch" />
    <Item pictogram="tap" verb="Find" how="Tap a change" />
  </>
);

/** The gestures above the rooms on a tablet held sideways, which has the height for them. */
export function TouchLegend({ className }: { className?: string | false }) {
  return (
    <ul aria-hidden="true" data-controls-hint="tablet" className={cn("m-0 hidden list-none grid-cols-4 gap-4 p-0 touch-wide:grid", className)}>
      {touchItems}
    </ul>
  );
}

/** The gestures under `touch`, at the foot of the feedback line's fixed height: drawn on arrival, then one line. */
export function TouchHint({ folded, className }: { folded: boolean; className?: string | false }) {
  return (
    <div aria-hidden="true" data-controls-hint="touch" className={cn("hidden touch:block touch-wide:hidden", className)}>
      <p className={cn("m-0 truncate text-xs text-muted-foreground touch-flat:whitespace-normal", !folded && "hidden touch-flat:block")}>
        <b>Drag</b> move · <b>Two fingers</b> turn · <b>Pinch</b> zoom · <b>Tap</b> what has changed
      </p>
      {!folded && (
        <ul data-small="" className="m-0 grid list-none grid-cols-4 gap-2 p-0 touch-flat:hidden">
          {touchItems}
        </ul>
      )}
    </div>
  );
}

const Arrows = () => (
  <>
    <GlyphKey glyph="left" />
    <GlyphKey glyph="up" />
    <GlyphKey glyph="down" />
    <GlyphKey glyph="right" />
  </>
);
