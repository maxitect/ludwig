"use client";

import { animate } from "motion/react";
import { Cord, CrosswordTag, HollySprig } from "./cover";
import { UNTIE_MS, UNTIE_OPEN_AT, type UntiePart, untieFrame } from "./untie";

const TIED = untieFrame(0);

function Run({ name }: { name: "left" | "right" | "up" | "down" }) {
  return (
    <g data-part={name}>
      <Cord d={TIED[name]} />
    </g>
  );
}

/**
 * The cover's cord, bow, holly and tag, drawn tied exactly as `CoverTies` draws them, with every part named so
 * `untie` can redraw it frame by frame.
 */
export function UntyingTies({ tagName = "For John", tagId }: { tagName?: string; tagId: string }) {
  return (
    <g>
      {/* The runs' cast, hidden under the cord until it lifts off the board. */}
      <g className="stroke-ink" fill="none" strokeWidth={10.5} opacity={0.28}>
        {(["shadow-left", "shadow-right", "shadow-up", "shadow-down"] as const).map((part) => (
          <path key={part} data-part={part} d={TIED[part]} />
        ))}
      </g>
      <Run name="left" />
      <Run name="right" />
      <Run name="up" />
      <Run name="down" />
      <g data-part="holly" transform={TIED.holly}>
        <HollySprig />
      </g>
      <path data-part="string" d={TIED.string} fill="none" className="stroke-ink" strokeWidth={1.6} />
      <g data-part="tag" transform={TIED.tag}>
        <CrosswordTag name={tagName.toUpperCase()} id={tagId} />
      </g>
      <g data-part="tail-left">
        <Cord d={TIED["tail-left"]} />
      </g>
      <g data-part="tail-right">
        <Cord d={TIED["tail-right"]} />
      </g>
      <g data-part="loop-left">
        <Cord d={TIED["loop-left"]} />
      </g>
      <g data-part="loop-right">
        <Cord d={TIED["loop-right"]} />
      </g>
      <path data-part="knot" d={TIED.knot} className="fill-ludwig-red stroke-ink" strokeWidth={2.5} />
      <path data-part="knot-marks" d={TIED["knot-marks"]} className="stroke-blood" strokeWidth={1.6} />
    </g>
  );
}

/** Plays the untie on an `UntyingTies` drawing and calls `onOpen` once the cover is free to swing. Returns a stop. */
export function untie(ties: SVGGElement, onOpen: () => void) {
  const parts = new Map<UntiePart, SVGElement[]>();
  for (const element of ties.querySelectorAll<SVGElement>("[data-part]")) {
    const part = element.dataset.part as UntiePart;
    const targets = element.tagName === "g" && part !== "holly" && part !== "tag"
      ? [...element.querySelectorAll<SVGElement>("path")]
      : [element];
    parts.set(part, targets);
  }
  let opened = false;
  const controls = animate(0, UNTIE_MS, {
    duration: UNTIE_MS / 1000,
    ease: "linear",
    onUpdate: (t) => {
      const frame = untieFrame(t);
      for (const [part, targets] of parts) {
        const attribute = part === "holly" || part === "tag" ? "transform" : "d";
        for (const target of targets) target.setAttribute(attribute, frame[part]);
      }
      if (!opened && t >= UNTIE_OPEN_AT) {
        opened = true;
        onOpen();
      }
    },
  });
  return () => controls.stop();
}
