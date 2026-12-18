"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import STILL from "@/config/book-still.json";
import { BOOK_REFERENCE, POSTER } from "@/config/scene-poster";
import { cn } from "@/utils/cn";

/** One class per poster so Tailwind sees each URL whole; only the theme's own image is fetched. */
const IMAGE = {
  desk: {
    desk: "bg-[url(/desk/poster-desk-desk-paper.webp)] ink:bg-[url(/desk/poster-desk-desk-ink.webp)]",
    casebook: "bg-[url(/desk/poster-desk-casebook-paper.webp)] ink:bg-[url(/desk/poster-desk-casebook-ink.webp)]",
  },
  easel: {
    desk: "bg-[url(/desk/poster-easel-desk-paper.webp)] ink:bg-[url(/desk/poster-easel-desk-ink.webp)]",
    casebook: "bg-[url(/desk/poster-easel-casebook-paper.webp)] ink:bg-[url(/desk/poster-easel-casebook-ink.webp)]",
  },
} as const;

const BOOK_IMAGE = {
  desk: "bg-[url(/desk/book-desk-paper.webp)] ink:bg-[url(/desk/book-desk-ink.webp)]",
  easel: "bg-[url(/desk/book-easel-paper.webp)] ink:bg-[url(/desk/book-easel-ink.webp)]",
  phone: "bg-[url(/desk/book-phone-paper.webp)] ink:bg-[url(/desk/book-phone-ink.webp)]",
} as const;

/**
 * The open book's still on the desk, by CSS: every desk hero is wider than the book's fit switches (`switch`), so the
 * book is sized to the hero's height, about the canvas's centre, as in its reference canvas.
 */
function deskBook(): CSSProperties {
  const { width, height } = BOOK_REFERENCE.desk;
  const { left, top, width: w, height: h } = STILL.desk.crop;
  const at = (px: number) => `${(px / height) * 100}cqh`;
  return { left: `calc(50cqw + ${at(left - width / 2)})`, top: `calc(50cqh + ${at(top - height / 2)})`, width: at(w), height: at(h) };
}

/**
 * The open book's still at the easel, placed from the hero's size and its control band (`clear`): the camera's centre
 * is the middle of the hero above the band, and the page fits the hero's width (narrower than `switch`, a phone, with
 * the still cut at a phone's shape) or the framed height (a tablet).
 */
function easelBook(width: number, height: number, clear: number): { still: "easel" | "phone"; place: CSSProperties } {
  const still = width / height < STILL.easel.switch ? "phone" : "easel";
  const reference = BOOK_REFERENCE[still];
  const fit = (w: number, h: number, c: number) => (h - c) * Math.min(w / (h * STILL.easel.switch), 1);
  const scale = fit(width, height, clear) / fit(reference.width, reference.height, 0);
  const { left, top, width: w, height: h } = STILL[still].crop;
  return {
    still,
    place: {
      left: width / 2 + (left - reference.width / 2) * scale,
      top: (height - clear) / 2 + (top - reference.height / 2) * scale,
      width: w * scale,
      height: h * scale,
    },
  };
}

/** The open book in hand over the Casebook's still, where the scene's first frame will draw it. */
function BookStill({ scene, clear }: { scene: "desk" | "easel"; clear: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    const node = ref.current?.parentElement;
    if (scene !== "easel" || !node) return;
    const observer = new ResizeObserver(() => setSize({ width: node.clientWidth, height: node.clientHeight }));
    observer.observe(node);
    return () => observer.disconnect();
  }, [scene]);
  const easel = scene === "easel" && size ? easelBook(size.width, size.height, clear) : null;
  const place = scene === "desk" ? deskBook() : easel?.place;
  return (
    <div
      ref={ref}
      className={cn("absolute bg-size-[100%_100%] bg-no-repeat", BOOK_IMAGE[easel?.still ?? scene], !place && "hidden")}
      style={place}
    />
  );
}

/** The easel's poster fills the hero's framed height (above the control band); its own band runs on below. */
const EASEL_SIZE = `auto calc((100% - 4rem - env(safe-area-inset-bottom)) * ${POSTER.easel.height / (POSTER.easel.height - POSTER.easel.clear)})`;

/**
 * What a hero holds while its scene loads (T284): a still of the empty scene (the desk or the easel, with the Casebook
 * at rest, or on `/casebook` open in hand, a still of its own over the scene's), framed as the scene frames it, so the
 * scene's first frame lands on it in place and fades in over it. Hidden once the scene has faded in. `clear` is the
 * easel's control band, in px.
 */
export function ScenePoster({
  scene,
  route,
  gone,
  clear = 0,
}: {
  scene: "desk" | "easel";
  route: "desk" | "casebook";
  gone: boolean;
  clear?: number;
}) {
  return (
    <div
      aria-hidden="true"
      data-scene-poster={scene}
      className={cn(
        "absolute inset-0 overflow-hidden bg-top bg-no-repeat transition-[visibility] [container-type:size]",
        IMAGE[scene][route],
        gone && "invisible delay-300",
      )}
      style={{ backgroundSize: scene === "desk" ? "auto 100%" : EASEL_SIZE }}
    >
      {route === "casebook" && <BookStill scene={scene} clear={clear} />}
    </div>
  );
}
