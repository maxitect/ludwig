import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ReactElement } from "react";
import { ImageResponse } from "next/og";
import { WORDMARK_PATH } from "@/components/brand/wordmark";
import { themeColors } from "@/config/theme-colors";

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

/** The site's link preview: the wordmark and what the site is, in the Paper palette. */
export function SiteCard() {
  return (
    <div
      style={{
        ...ogSize,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: paper,
        color: ink,
        fontFamily: "Josefin Sans",
        border: `16px solid ${ink}`,
      }}
    >
      <Wordmark width={640} />
      <div
        style={{
          ...credit,
          marginTop: 40,
          paddingTop: 20,
          borderTop: `2px solid ${ink}`,
          fontSize: 40,
          fontWeight: 300,
        }}
      >
        Unofficial fan site
      </div>
    </div>
  );
}

/** A type's link preview: its name in the credits pattern beside a puzzle's unsolved starting state on a sheet, or the wordmark when there is no preview to draw. */
export function TypeCard({
  category,
  name,
  preview,
}: {
  category: string;
  name: string;
  preview: string | null;
}) {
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
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: 500, marginLeft: 48 }}>
        <div style={{ ...credit, fontSize: 30, fontWeight: 300 }}>{category}</div>
        <div style={{ ...credit, fontSize: name.length > 9 ? 56 : 72, fontWeight: 700, lineHeight: 1.05, marginTop: 8 }}>
          {name}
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
          {preview && <Wordmark width={180} />}
          <div style={{ ...credit, fontSize: 22, fontWeight: 300 }}>Unofficial fan site</div>
        </div>
      </div>
      {preview ? (
        <div
          style={{
            display: "flex",
            marginLeft: "auto",
            marginRight: 48,
            padding: 12,
            background: paper,
            border: `2px solid ${ink}`,
            boxShadow: `8px 8px 0 ${themeColors["paper-deep"]}`,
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
