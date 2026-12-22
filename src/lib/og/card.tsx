import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ReactElement } from "react";
import { ImageResponse } from "next/og";
import { InkSplat } from "@/components/brand/ink-splat";
import { WORDMARK_PATH } from "@/components/brand/wordmark";
import { ogContentType, ogSize } from "@/config/og";
import { themeColors } from "@/config/theme-colors";
import { indexedPng } from "@/lib/og/indexed-png";
import { hashSeed, mulberry32 } from "@/puzzles/_shared/prng";

export { ogContentType, ogSize };

const { paper, ink } = themeColors;
const red = themeColors["ludwig-red"];

const font = (file: string) => readFile(path.join(process.cwd(), "src/app/fonts", file));

function Wordmark({ width }: { width: number }) {
  return (
    <svg viewBox="-8 -74 302 104" width={width} height={(width * 104) / 302}>
      <path d={WORDMARK_PATH} fill={red} />
    </svg>
  );
}

const credit = { textTransform: "uppercase", letterSpacing: "0.04em" } as const;

/** Marks that differ per card but never per render: every value comes from the seed alone. */
function marks(seed: string) {
  const next = mulberry32(hashSeed(seed));
  const between = (low: number, high: number) => low + next() * (high - low);
  const xy = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const ring = (width: number, height: number) => {
    const start = between(0, Math.PI * 2);
    const points = Array.from({ length: 12 }, (_, i) => {
      const angle = start + (i / 10.6) * Math.PI * 2;
      const wobble = between(0.9, 1);
      return [width / 2 + Math.cos(angle) * (width / 2 - 4) * wobble, height / 2 + Math.sin(angle) * (height / 2 - 4) * wobble] as const;
    });
    const mids = points.slice(1).map(([x, y], i) => xy((points[i][0] + x) / 2, (points[i][1] + y) / 2));
    return `M${xy(...points[0])} ${mids.map((mid, i) => `Q${xy(points[i][0], points[i][1])} ${mid}`).join(" ")}`;
  };
  const shard = (radius: number, count: number, rough: number) =>
    Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const r = radius * between(1 - rough, 1 + rough);
      return xy(Math.cos(angle) * r, Math.sin(angle) * r);
    }).join(" ");
  const cracks = Array.from({ length: 4 }, (_, i) => {
    const angle = ((i + between(0.1, 0.9)) / 4) * Math.PI * 2;
    const length = between(19, 23);
    return { from: xy(Math.cos(angle) * 9, Math.sin(angle) * 9), to: xy(Math.cos(angle) * length, Math.sin(angle) * length) };
  });
  const teeth = Array.from({ length: 41 }, (_, i) => `${i * 30} ${i % 2 ? between(2, 8).toFixed(1) : 0}`);
  const splatLow = next() < 0.5;
  const holeLow = next() < 0.5;
  return {
    tilt: between(-3.5, 3.5),
    splat: { size: between(170, 230), right: between(-50, 60), top: splatLow ? between(400, 460) : between(-60, 10), turn: between(0, 360) },
    hole: { x: between(70, 400), y: holeLow ? between(480, 500) : between(16, 44), size: between(84, 100), turn: between(0, 360), rim: shard(15, 14, 0.12), core: shard(10, 11, 0.1), cracks },
    ring: { pips: ring(220, 76), wordmark: ring(214, 98), turn: between(-7, 7) },
    teeth,
  };
}

function Difficulty({ level }: { level: number }) {
  return (
    <svg width={154} height={22} viewBox="0 0 110 16">
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={i * 22}
          y={1}
          width={16}
          height={14}
          fill={i < level ? ink : paper}
          stroke={ink}
          strokeWidth={2}
        />
      ))}
    </svg>
  );
}

/**
 * The link-preview card for a type or a puzzle: its name in the credits pattern beside the puzzle's unsolved starting state on a
 * tilted sheet, or the wordmark when there is no preview to draw. The seed places a red splat behind the sheet, a bullet hole through
 * the card's own paper clear of the type and the sheet, and a red-pencil ring around the difficulty (or the wordmark).
 */
export function PuzzleCard({
  category,
  title,
  difficulty,
  preview,
  seed,
}: {
  category: string;
  title: string;
  difficulty?: number;
  preview: string | null;
  seed: string;
}) {
  const { tilt, splat, hole, ring, teeth } = marks(seed);
  return (
    <div
      style={{
        ...ogSize,
        display: "flex",
        alignItems: "center",
        background: paper,
        color: ink,
        fontFamily: "Josefin Sans",
        border: `16px solid ${ink}`,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div style={{ position: "absolute", right: splat.right, top: splat.top, display: "flex", transform: `rotate(${splat.turn}deg)` }}>
        <InkSplat width={splat.size} height={splat.size} style={{ color: red }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: 500, marginLeft: 48 }}>
        <div style={{ ...credit, fontSize: 38, fontWeight: 300, textWrap: "balance" }}>{category}</div>
        <div
          style={{
            ...credit,
            fontSize: title.length > 24 ? 44 : title.length > 14 ? 56 : 72,
            fontWeight: 700,
            lineHeight: 1.05,
            marginTop: 8,
            textWrap: "balance",
          }}
        >
          {title.replace(/ (?=\d+\b)/g, "\u00a0")}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 26,
            marginTop: 28,
            paddingTop: 24,
            borderTop: `2px solid ${ink}`,
          }}
        >
          <div style={{ display: "flex", position: "relative" }}>
            {difficulty ? <Difficulty level={difficulty} /> : <Wordmark width={150} />}
            <svg
              width={difficulty ? 220 : 214}
              height={difficulty ? 76 : 98}
              style={{ position: "absolute", left: -32, top: difficulty ? -27 : -23, transform: `rotate(${ring.turn}deg)` }}
            >
              <path d={difficulty ? ring.pips : ring.wordmark} fill="none" stroke={red} strokeWidth={4} strokeLinecap="round" />
            </svg>
          </div>
          <div style={{ ...credit, fontSize: 30, fontWeight: 300 }}>Unofficial fan site</div>
        </div>
      </div>
      {preview ? (
        <div
          style={{
            display: "flex",
            position: "relative",
            marginLeft: "auto",
            marginRight: 56,
            padding: 12,
            background: paper,
            border: `2px solid ${ink}`,
            boxShadow: `8px 8px 0 ${themeColors["paper-deep"]}`,
            transform: `rotate(${tilt}deg)`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain elements, not next/image */}
          <img src={preview} alt="" width={PREVIEW.width} height={PREVIEW.height} />
        </div>
      ) : (
        <div style={{ display: "flex", marginLeft: "auto", marginRight: 64 }}>
          <Wordmark width={480} />
        </div>
      )}
      <svg
        width={hole.size}
        height={hole.size}
        viewBox="-24 -24 48 48"
        style={{ position: "absolute", left: hole.x, top: hole.y, transform: `rotate(${hole.turn}deg)` }}
      >
        <polygon points={hole.rim} fill={themeColors["paper-deep"]} />
        {hole.cracks.map(({ from, to }) => (
          <path key={to} d={`M${from} L${to}`} stroke={themeColors["ink-soft"]} strokeWidth={1.2} strokeLinecap="round" />
        ))}
        <polygon points={hole.core} fill={ink} />
      </svg>
      <svg width={1200} height={14} viewBox="0 0 1200 14" style={{ position: "absolute", left: 0, bottom: 0 }}>
        <polygon points={`0 14 ${teeth.join(" ")} 1200 14`} fill={ink} />
      </svg>
    </div>
  );
}

/** The preview's box on the type card, 4:3 like the shelf thumbnails. */
export const PREVIEW = { width: 520, height: 390 };

/** The card as PNG bytes, which a `use cache` function can keep, so the image route prerenders. */
export async function ogPng(card: ReactElement) {
  const [light, bold] = await Promise.all([font("josefin-sans-300.ttf"), font("josefin-sans-700.ttf")]);
  const image = new ImageResponse(card, {
    ...ogSize,
    fonts: [
      { name: "Josefin Sans", data: light, weight: 300, style: "normal" },
      { name: "Josefin Sans", data: bold, weight: 700, style: "normal" },
    ],
  });
  return indexedPng(new Uint8Array(await image.arrayBuffer()));
}

export function pngResponse(png: Uint8Array<ArrayBuffer>) {
  return new Response(png, { headers: { "Content-Type": ogContentType } });
}
