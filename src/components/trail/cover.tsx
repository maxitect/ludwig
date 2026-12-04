import type { ComponentProps } from "react";

/** The cover's drawing space: a portrait folder board, 5 by 7. Every part below is placed in these units, so the Desk's file (T239) can draw the same cover at any size. */
export const COVER = { width: 500, height: 700 } as const;

/** Where the cord crosses and the bow sits, in cover units. */
export const KNOT = { x: 392, y: 512 } as const;

/** The label's box and its lines, as the cover prints them. */
export const COVER_LABEL = {
  x: 40,
  y: 84,
  width: 318,
  height: 272,
  over: "Hollin Moor Hotel · Room 12",
  kicker: "Case file",
  title: ["The", "Snowed-In", "Case"],
} as const;

type At = readonly [number, number];

/**
 * A holly leaf as an SVG path, `length` long along +x from its stalk at the origin: an elliptical blade whose edge
 * runs in concave scallops between four spines a side. The same outline as the Desk's 3D leaf (`christmas.tsx`).
 */
export function hollyLeafPath(length: number) {
  const half = length * 0.25;
  const spines = 4;
  const blade = (t: number) => Math.sin(Math.PI * t) * half;
  const ts = Array.from({ length: spines }, (_, i) => 0.14 + (i * 0.74) / (spines - 1));
  const upper: At[] = [[0, 0], ...ts.map((t): At => [length * t, blade(t) * 1.18]), [length, 0]];
  const lower = upper.map(([x, y]): At => [x, -y]).reverse();
  const r = (n: number) => Math.round(n * 10) / 10;
  let d = "M0 0";
  for (const [edge, sign] of [[upper, 1], [lower, -1]] as const) {
    for (let i = 1; i < edge.length; i++) {
      const mx = (edge[i - 1][0] + edge[i][0]) / 2;
      d += ` Q${r(mx)} ${r(sign * blade(mx / length) * 0.62)} ${r(edge[i][0])} ${r(edge[i][1])}`;
    }
  }
  return `${d} Z`;
}

/** A sprig of three holly leaves and three berries, its stalks meeting at the origin. */
export function HollySprig({ size = 1, ...props }: { size?: number } & ComponentProps<"g">) {
  const leaf = hollyLeafPath(86 * size);
  const leaves = [
    { angle: -158, scale: 1 },
    { angle: -104, scale: 0.92 },
    { angle: 168, scale: 0.84 },
  ];
  const berries: [number, number][] = [
    [-7, -6],
    [6, -9],
    [1, 5],
  ];
  return (
    <g {...props}>
      {leaves.map(({ angle, scale }) => (
        <g key={angle} transform={`rotate(${angle}) scale(${scale})`}>
          <path d={leaf} className="fill-ink stroke-ink" strokeWidth={2} strokeLinejoin="miter" />
          <path
            d={`M4 0 L${80 * size} 0 ${[0.25, 0.45, 0.65].map((t) => `M${t * 86 * size} 0 l${10 * size} ${-9 * size} M${t * 86 * size} 0 l${10 * size} ${9 * size}`).join(" ")}`}
            className="stroke-paper-deep"
            strokeWidth={1.1}
            fill="none"
          />
        </g>
      ))}
      {berries.map(([x, y]) => (
        <g key={`${x},${y}`} transform={`translate(${x * size} ${y * size})`}>
          <circle r={8.5 * size} className="fill-ludwig-red stroke-ink" strokeWidth={2} />
          <circle cx={-2.8 * size} cy={-2.8 * size} r={2.2 * size} className="fill-paper" />
        </g>
      ))}
    </g>
  );
}

/**
 * Red cord drawn as cord, not a line: an ink edge, the red body, and a twist mark every few units in the deeper red,
 * so it reads as a laid cord at any size. `d` is the cord's centre line.
 */
export function Cord({ d, width = 7 }: { d: string; width?: number }) {
  return (
    <g fill="none" strokeLinecap="butt" strokeLinejoin="round">
      <path d={d} className="stroke-ink" strokeWidth={width + 3.5} />
      <path d={d} className="stroke-ludwig-red" strokeWidth={width} />
      <path d={d} className="stroke-blood" strokeWidth={width} strokeDasharray="1.6 3.4" />
      <path d={d} className="stroke-paper" strokeWidth={1.2} strokeDasharray="1.6 3.4" strokeDashoffset={-1.7} opacity={0.75} />
    </g>
  );
}

/** A bow at the origin: two loops rising to either side of the knot and two tails falling away below it. */
export function Bow({ size = 1 }: { size?: number }) {
  const s = (n: number) => Math.round(n * size * 10) / 10;
  const loop = (side: 1 | -1) =>
    `M0 0 C${s(side * 18)} ${s(-34)} ${s(side * 66)} ${s(-52)} ${s(side * 74)} ${s(-26)} C${s(side * 80)} ${s(-6)} ${s(side * 46)} ${s(4)} 0 0`;
  const tail = (side: 1 | -1) =>
    `M0 0 C${s(side * 10)} ${s(22)} ${s(side * 6)} ${s(48)} ${s(side * 24)} ${s(78)}`;
  return (
    <g>
      <Cord d={tail(-1)} />
      <Cord d={tail(1)} />
      <Cord d={loop(-1)} />
      <Cord d={loop(1)} />
      <rect x={s(-9)} y={s(-8)} width={s(18)} height={s(16)} className="fill-ludwig-red stroke-ink" strokeWidth={2.5} transform="rotate(-8)" />
      <path d={`M${s(-5)} ${s(-6)} L${s(-2)} ${s(6)} M${s(2)} ${s(-6)} L${s(5)} ${s(6)}`} className="stroke-blood" strokeWidth={1.6} />
    </g>
  );
}

const TAG = { width: 104, height: 62 } as const;
const TAG_CELL = 8;
const TAG_LAST = Math.floor(TAG.width / TAG_CELL);
export const TAG_HOLE = { x: TAG.width - 13, y: TAG.height / 2 } as const;

/** A gift tag cut from a newspaper crossword: grid and blocks to the edges, a paper strip with the name, a punched and reinforced hole at its right end. `TAG_HOLE` is the hole, where its string ties on. */
export function CrosswordTag({ name, id }: { name: string; id: string }) {
  const outline = `M0 0 H${TAG.width - 14} L${TAG.width} 16 V${TAG.height - 16} L${TAG.width - 14} ${TAG.height} H0 Z`;
  const blocks = Array.from({ length: Math.ceil(TAG.height / TAG_CELL) }, (_, r) =>
    Array.from({ length: TAG_LAST + 1 }, (_, k) => [r, k] as const).filter(
      ([row, col]) => (row % 2 === 1 && col % 2 === 1) || (row + 2 * col) % 9 === 0,
    ),
  ).flat();
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={outline} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect width={TAG.width} height={TAG.height} className="fill-paper" />
        {blocks.map(([r, k]) => (
          <rect key={`${r}-${k}`} x={k * TAG_CELL} y={r * TAG_CELL} width={TAG_CELL} height={TAG_CELL} className="fill-ink" />
        ))}
        <path
          d={[
            ...Array.from({ length: TAG_LAST + 1 }, (_, k) => `M${k * TAG_CELL} 0 V${TAG.height}`),
            ...Array.from({ length: Math.ceil(TAG.height / TAG_CELL) + 1 }, (_, r) => `M0 ${r * TAG_CELL} H${TAG.width}`),
          ].join(" ")}
          className="stroke-ink"
          strokeWidth={0.9}
        />
        <rect x={6} y={19} width={74} height={24} className="fill-paper stroke-ink" strokeWidth={1.5} />
        <text x={43} y={35.5} textAnchor="middle" className="fill-ink font-display" fontSize={11.5} fontWeight={700} letterSpacing={0.8}>
          {name}
        </text>
      </g>
      <path d={outline} fill="none" className="stroke-ink" strokeWidth={2.5} />
      <circle cx={TAG_HOLE.x} cy={TAG_HOLE.y} r={6.5} className="fill-paper stroke-ink" strokeWidth={1.5} />
      <circle cx={TAG_HOLE.x} cy={TAG_HOLE.y} r={3} className="fill-paper-shade stroke-ink" strokeWidth={1.5} />
    </g>
  );
}

/** The case file's front cover: the board, its printed label and filing block, and the CLOSED stamp once the case is closed. The cord, holly and tag are drawn separately (`CoverTies`) so they can come off. */
export function CoverBoard({ closed = false }: { closed?: boolean }) {
  const { x, y, width, height, over, kicker, title } = COVER_LABEL;
  return (
    <g>
      <rect x={1} y={1} width={COVER.width - 2} height={COVER.height - 2} className="fill-paper-shade stroke-ink" strokeWidth={3} />
      <path d={`M24 1 V${COVER.height - 1}`} className="stroke-paper-deep" strokeWidth={2} />
      <path d={`M30 1 V${COVER.height - 1}`} className="stroke-paper-deep" strokeWidth={1} />
      <rect x={x + 5} y={y + 5} width={width} height={height} className="fill-ink" opacity={0.28} />
      <rect x={x} y={y} width={width} height={height} className="fill-paper stroke-ink" strokeWidth={3} />
      <rect x={x + 8} y={y + 8} width={width - 16} height={height - 16} fill="none" className="stroke-ink" strokeWidth={1.2} />
      <text x={x + 24} y={y + 44} className="fill-ink font-sans uppercase" fontSize={12.5} fontWeight={600} letterSpacing={1.6}>
        {over}
      </text>
      <path d={`M${x + 24} ${y + 60} H${x + width - 24}`} className="stroke-ink" strokeWidth={3} />
      <text x={x + 24} y={y + 92} className="fill-ink font-display uppercase" fontSize={19} fontWeight={300} letterSpacing={1.6}>
        {kicker}
      </text>
      {title.map((line, index) => (
        <text
          key={line}
          x={x + 24}
          y={y + 144 + index * 42}
          className="fill-ink font-display uppercase"
          fontSize={index === 1 ? 41 : 36}
          fontWeight={700}
          letterSpacing={0.8}
        >
          {line}
        </text>
      ))}
      <g transform={`translate(44 ${COVER.height - 126})`}>
        {(
          [
            ["File no.", "12"],
            ["Opened", "25 Dec."],
            ["Inquiry", "J. Taylor"],
          ] as const
        ).map(([field, value], index) => (
          <g key={field} transform={`translate(0 ${index * 30})`}>
            <text y={20} className="fill-ink font-display uppercase" fontSize={12} fontWeight={600} letterSpacing={1.2}>
              {field}
            </text>
            <path d="M82 24 H196" className="stroke-ink" strokeWidth={1.2} />
            <text x={88} y={20} className="fill-ink font-sans" fontSize={15} fontWeight={500}>
              {value}
            </text>
          </g>
        ))}
      </g>
      {closed && <ClosedStamp />}
    </g>
  );
}

/** CLOSED struck in red across the label's foot, double-ruled like the Desk's closed folders. */
export function ClosedStamp() {
  return (
    <g transform={`translate(${COVER_LABEL.x + 214} ${COVER_LABEL.y + COVER_LABEL.height + 22}) rotate(-9)`} className="stroke-ludwig-red">
      <rect x={-104} y={-34} width={208} height={68} fill="none" strokeWidth={6} />
      <rect x={-95} y={-25} width={190} height={50} fill="none" strokeWidth={2} />
      <text y={14} textAnchor="middle" className="fill-ludwig-red stroke-none font-display" fontSize={40} fontWeight={700} letterSpacing={4}>
        CLOSED
      </text>
    </g>
  );
}

/** The cord tied round the cover across and down, the bow at `KNOT`, holly tucked under it and the crossword tag hanging from it. */
export function CoverTies({ tagName = "For John", tagId }: { tagName?: string; tagId: string }) {
  const over = 6;
  const HANG = { x: KNOT.x - 44, y: KNOT.y + 84 };
  return (
    <g>
      <Cord d={`M${-over} ${KNOT.y} H${COVER.width + over}`} />
      <Cord d={`M${KNOT.x} ${-over} V${COVER.height + over}`} />
      <HollySprig transform={`translate(${KNOT.x - 6} ${KNOT.y - 10})`} />
      <path d={`M${KNOT.x + 2} ${KNOT.y + 6} C${KNOT.x + 4} ${KNOT.y + 50} ${KNOT.x - 26} ${KNOT.y + 72} ${HANG.x} ${HANG.y}`} fill="none" className="stroke-ink" strokeWidth={1.6} />
      <g transform={`translate(${HANG.x} ${HANG.y}) rotate(-14) translate(${-TAG_HOLE.x} ${-TAG_HOLE.y})`}>
        <CrosswordTag name={tagName.toUpperCase()} id={tagId} />
      </g>
      <g transform={`translate(${KNOT.x} ${KNOT.y})`}>
        <g className="cf-bow">
          <Bow />
        </g>
      </g>
    </g>
  );
}
