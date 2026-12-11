import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ReactElement } from "react";
import { ImageResponse } from "next/og";
import { InkSplat } from "@/components/brand/ink-splat";
import { WORDMARK_PATH } from "@/components/brand/wordmark";
import { themeColors } from "@/config/theme-colors";
import { hashSeed, mulberry32 } from "@/puzzles/_shared/prng";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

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
  const points = Array.from({ length: 9 }, (_, i) => {
    const angle = (i / 9) * Math.PI * 2;
    return [150 + Math.cos(angle) * between(118, 138), 100 + Math.sin(angle) * between(70, 86)] as const;
  });
  const mid = (i: number) => {
    const [ax, ay] = points[i % 9];
    const [bx, by] = points[(i + 1) % 9];
    return `${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2).toFixed(1)}`;
  };
  const ring = `M${mid(8)} ${points.map(([x, y], i) => `Q${x.toFixed(1)} ${y.toFixed(1)} ${mid(i)}`).join(" ")} Z`;
  const teeth = Array.from({ length: 41 }, (_, i) => `${i * 30} ${i % 2 ? between(2, 8).toFixed(1) : 0}`);
  return {
    tilt: between(-3.5, 3.5),
    splat: { size: between(150, 210), x: between(-40, 120), y: between(-50, 30), turn: between(0, 360) },
    hole: { x: between(24, 72), y: between(24, 60), size: between(26, 38) },
    ring,
    teeth,
  };
}

function Difficulty({ level }: { level: number }) {
  return (
    <svg width={5 * 22} height={16} viewBox="0 0 110 16">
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
 * tilted sheet, with a red splat, a pencilled ring and a bullet hole placed by the seed, or the wordmark when there is no preview to draw.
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
      <div style={{ position: "absolute", right: splat.x - 40, top: splat.y, display: "flex", transform: `rotate(${splat.turn}deg)` }}>
        <InkSplat width={splat.size} height={splat.size} style={{ color: red }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: 500, marginLeft: 48 }}>
        <div style={{ ...credit, fontSize: 30, fontWeight: 300 }}>{category}</div>
        <div
          style={{
            ...credit,
            fontSize: title.length > 24 ? 44 : title.length > 14 ? 56 : 72,
            fontWeight: 700,
            lineHeight: 1.05,
            marginTop: 8,
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            marginTop: 32,
            paddingTop: 20,
            borderTop: `2px solid ${ink}`,
          }}
        >
          {difficulty ? <Difficulty level={difficulty} /> : <Wordmark width={150} />}
          <div style={{ ...credit, fontSize: 22, fontWeight: 300 }}>Unofficial fan site</div>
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
          <svg width={300} height={200} viewBox="0 0 300 200" style={{ position: "absolute", right: -56, bottom: -48 }}>
            <path d={ring} fill="none" stroke={red} strokeWidth={6} strokeLinejoin="round" />
          </svg>
          <svg
            width={hole.size * 2}
            height={hole.size * 2}
            viewBox="-20 -20 40 40"
            style={{ position: "absolute", left: hole.x - 40, top: hole.y - 30 }}
          >
            <polygon points="0,-17 6,-9 15,-10 11,-2 18,5 8,7 5,16 -2,9 -11,14 -9,5 -17,1 -8,-3 -9,-13" fill={ink} />
            <circle r={5} fill={paper} />
          </svg>
        </div>
      ) : (
        <div style={{ display: "flex", marginLeft: "auto", marginRight: 64 }}>
          <Wordmark width={480} />
        </div>
      )}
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
  return new Uint8Array(await image.arrayBuffer());
}

export function pngResponse(png: Uint8Array<ArrayBuffer>) {
  return new Response(png, { headers: { "Content-Type": ogContentType } });
}
