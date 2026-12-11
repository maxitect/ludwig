import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import type { CameraStep } from "./derive";

/** What each camera button is called, and what the status line says once it has moved. */
export const STEPS: Record<CameraStep, { name: string; said: string }> = {
  "move-up": { name: "Move up", said: "Moved up." },
  "move-left": { name: "Move left", said: "Moved left." },
  "move-right": { name: "Move right", said: "Moved right." },
  "move-down": { name: "Move down", said: "Moved down." },
  "turn-up": { name: "Turn up", said: "Turned up." },
  "turn-left": { name: "Turn left", said: "Turned left." },
  "turn-right": { name: "Turn right", said: "Turned right." },
  "turn-down": { name: "Turn down", said: "Turned down." },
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

function StepButton({ step, onStep }: { step: CameraStep; onStep(step: CameraStep): void }) {
  return (
    <Button
      variant="secondary"
      size="icon"
      aria-label={STEPS[step].name}
      title={STEPS[step].name}
      data-step={step}
      onClick={() => onStep(step)}
    >
      <StepGlyph step={step} />
    </Button>
  );
}

const Label = ({ children }: { children: ReactNode }) => (
  <span aria-hidden="true" className="font-display text-xs font-semibold tracking-[0.12em] uppercase">
    {children}
  </span>
);

/** A four-way pad: up over left and right over down, in tab order. */
function Pad({ kind, label, onStep }: { kind: "move" | "turn"; label: string; onStep(step: CameraStep): void }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <Label>{label}</Label>
      <div className="grid grid-cols-3 gap-1">
        <span />
        <StepButton step={`${kind}-up`} onStep={onStep} />
        <span />
        <StepButton step={`${kind}-left`} onStep={onStep} />
        <span className="flex items-center justify-center text-muted-foreground" aria-hidden="true">
          <Glyph className="size-5">
            {kind === "move" ? (
              <path {...stroke} d="M12 4v16M4 12h16" strokeWidth={1.5} />
            ) : (
              <circle cx="12" cy="12" r="2.5" fill="currentColor" />
            )}
          </Glyph>
        </span>
        <StepButton step={`${kind}-right`} onStep={onStep} />
        <span />
        <StepButton step={`${kind}-down`} onStep={onStep} />
        <span />
      </div>
    </div>
  );
}

/** Every camera move as a button, beside "Back to the whole room". */
export function CameraButtons({ onStep, onBack }: { onStep(step: CameraStep): void; onBack(): void }) {
  return (
    <div role="group" aria-label="Camera" data-camera-buttons="" className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <Pad kind="move" label="Move" onStep={onStep} />
      <Pad kind="turn" label="Turn" onStep={onStep} />
      <div className="flex items-end gap-x-6 gap-y-4">
        <div className="flex flex-col items-center gap-1.5">
          <Label>Zoom</Label>
          <div className="flex gap-1">
            <StepButton step="zoom-in" onStep={onStep} />
            <StepButton step="zoom-out" onStep={onStep} />
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={onBack} className="mb-1 shrink-0 touch:mb-0">
          Back to the whole room
        </Button>
      </div>
    </div>
  );
}

const Key = ({ children, wide = false, big = false }: { children: ReactNode; wide?: boolean; big?: boolean }) => (
  <kbd
    className={cn(
      "inline-flex h-5 items-center justify-center border-2 border-border bg-background font-display leading-none font-bold shadow-[1px_1px_0_var(--cast)]",
      wide ? "px-1" : "w-5",
      big ? "text-sm" : "text-[0.625rem]",
    )}
  >
    {children}
  </kbd>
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
    <path {...stroke} d="M-4 15V0a4 4 0 0 1 8 0v15" />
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
      <g transform="translate(23.5 7) scale(0.6)">{ORBIT}</g>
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
      <Finger x={20} y={14} />
      <path {...stroke} d="M7 8h26M10 5 7 8l3 3M30 5l3 3-3 3" strokeWidth={1.75} />
    </>
  ),
  pinch: (
    <>
      <Finger x={13} y={14} />
      <Finger x={27} y={14} />
      <path {...stroke} d="M3 9h5M5 6.5 2.5 9 5 11.5M37 9h-5M35 6.5 37.5 9 35 11.5" strokeWidth={1.75} />
    </>
  ),
  tap: (
    <>
      <Finger x={20} y={15} />
      <path {...stroke} d="M11 8a9 9 0 0 1 18 0" strokeWidth={1.75} />
    </>
  ),
  "touch-turn": (
    <>
      <path d="M11 4h22v22H11z" fill="var(--cast)" />
      <path {...stroke} d="M8 1h22v22H8z" className="fill-background" />
      <g transform="translate(9 2) scale(0.83)">{ORBIT}</g>
    </>
  ),
} satisfies Record<string, ReactNode>;

function Item({ pictogram, verb, how, keys }: { pictogram: keyof typeof pictograms; verb: string; how: string; keys?: ReactNode }) {
  return (
    <li className="flex items-center gap-2 touch:flex-col touch:gap-1 touch:text-center">
      <svg viewBox="0 0 40 30" className="h-10 w-[3.3rem] shrink-0 text-foreground" aria-hidden="true">
        {pictograms[pictogram]}
      </svg>
      <span className="flex flex-col gap-0.5 leading-tight">
        <span className="font-display text-xs font-bold tracking-[0.08em] uppercase">{verb}</span>
        <span className="text-xs">{how}</span>
        {keys && <span className="flex items-center gap-0.5 pt-0.5">{keys}</span>}
      </span>
    </li>
  );
}

/**
 * The board's controls as a legend of drawn pictograms: mouse and keys on a fine pointer, gestures under `touch`. It is
 * a picture of the hidden text description, so screen readers skip it.
 */
export function ControlsHint({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" data-controls-hint="" className={className}>
      <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 touch:hidden">
        <Item pictogram="drag" verb="Move" how="Drag" keys={<><Key wide>Shift</Key><Arrows /></>} />
        <Item pictogram="orbit" verb="Turn" how="Right-drag" keys={<><Key wide>Alt</Key><Arrows /></>} />
        <Item pictogram="scroll" verb="Zoom" how="Scroll" keys={<><Key big>+</Key><Key big>−</Key></>} />
        <Item pictogram="click" verb="Try a spot" how="Click" keys={<><Arrows /><Key>↵</Key></>} />
      </ul>
      <ul className="m-0 hidden list-none grid-cols-4 gap-2 p-0 touch:grid">
        <Item pictogram="touch-drag" verb="Move" how="Drag" />
        <Item pictogram="pinch" verb="Zoom" how="Pinch" />
        <Item pictogram="tap" verb="Try a spot" how="Tap" />
        <Item pictogram="touch-turn" verb="Turn" how="Buttons below" />
      </ul>
    </div>
  );
}

const Arrows = () => (
  <>
    <Key>←</Key>
    <Key>↑</Key>
    <Key>↓</Key>
    <Key>→</Key>
  </>
);
