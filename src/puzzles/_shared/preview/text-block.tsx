import { fitLine, lineWidth } from "./fit-line";

const TILE = 11;
const MARGIN = 4;
const ROOM = 100 - 2 * MARGIN;

type Line = { text: string; heading?: boolean; accent?: string };

/** Short lines of text on a sheet, each cut at a word to fit its width. `accent` is a lead-in drawn in red before the text. */
export function TextLines({ lines }: { lines: readonly Line[] }) {
  return (
    <svg
      viewBox={`0 0 100 ${lines.length * 13 + 4}`}
      className="size-full"
      aria-hidden="true"
    >
      {lines.map(({ text, heading, accent }, i) => (
        <text
          key={i}
          x={MARGIN}
          y={12 + i * 13}
          fontSize={heading ? 9 : 8}
          className={
            heading
              ? "fill-ink font-display font-bold"
              : "fill-ink font-sans"
          }
        >
          {accent && (
            <tspan className="fill-ludwig-red font-bold">{accent}</tspan>
          )}
          {heading
            ? fitLine(text.toUpperCase(), ROOM / 9, "display")
            : fitLine(text, ROOM / 8 - lineWidth(accent ?? "", "bold"), "regular")}
        </text>
      ))}
    </svg>
  );
}

/** Letter tiles in rows of `perRow`, each a paper square with an ink edge. */
export function TileBlock({
  tiles,
  perRow = 8,
}: {
  tiles: readonly string[];
  perRow?: number;
}) {
  const columns = Math.min(perRow, tiles.length);
  const rows = Math.ceil(tiles.length / perRow);
  const place = (i: number) => ({
    x: (i % perRow) * (TILE + 2),
    y: Math.floor(i / perRow) * (TILE + 2),
  });
  return (
    <svg
      viewBox={`-1 -1 ${columns * (TILE + 2) + 1} ${rows * (TILE + 2) + 1}`}
      className="size-full"
      aria-hidden="true"
    >
      <path
        d={tiles
          .map((_, i) => {
            const { x, y } = place(i);
            return `M${x} ${y}h${TILE}v${TILE}h-${TILE}z`;
          })
          .join("")}
        className="fill-paper stroke-ink"
        strokeWidth={0.8}
      />
      {tiles.map((tile, i) => {
        const { x, y } = place(i);
        return (
          <text
            key={i}
            x={x + TILE / 2}
            y={y + TILE / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={8}
            className="fill-ink font-mono font-bold uppercase"
          >
            {tile}
          </text>
        );
      })}
    </svg>
  );
}
