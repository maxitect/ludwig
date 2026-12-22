import { CAMERA_CASE, PILLAR_CASES } from "./sight-cases";
import { SightCone } from "./sight-cone";

const centre = ({ row, col }: { row: number; col: number }) => ({ x: col + 0.5, y: row + 0.5 });

const gridPath = (rows: number, cols: number) =>
  [
    ...Array.from({ length: rows + 1 }, (_, y) => `M0 ${y}H${cols}`),
    ...Array.from({ length: cols + 1 }, (_, x) => `M${x} 0V${rows}`),
  ].join("");

function Floor({ rows, cols }: { rows: number; cols: number }) {
  return (
    <>
      <rect width={cols} height={rows} className="fill-paper-shade" />
      <path d={gridPath(rows, cols)} fill="none" strokeWidth={0.04} className="stroke-ink/40" />
    </>
  );
}

/** A clear line is solid and ends on a dot; a blocked one is dashed and ends on a cross. */
function PillarCase({ lines, from, to, seen, caption }: (typeof PILLAR_CASES)[number]) {
  const a = centre(from);
  const b = centre(to);
  return (
    <figure className="flex flex-col gap-1">
      <svg aria-hidden viewBox="-0.05 -0.05 3.1 2.1" className="w-full">
        <Floor rows={2} cols={3} />
        {lines.flatMap((line, row) =>
          [...line].map((cell, col) =>
            cell === "#" ? <rect key={`${row},${col}`} x={col} y={row} width={1} height={1} className="fill-shadow" /> : null,
          ),
        )}
        <line
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          strokeWidth={0.07}
          strokeDasharray={seen ? undefined : "0.16 0.1"}
          className="stroke-ludwig-red"
        />
        <circle cx={a.x} cy={a.y} r={0.22} className="fill-ink" />
        {seen ? (
          <circle cx={b.x} cy={b.y} r={0.14} className="fill-ludwig-red" />
        ) : (
          <path
            d={`M${b.x - 0.2} ${b.y - 0.2}l0.4 0.4m0 -0.4l-0.4 0.4`}
            strokeWidth={0.1}
            className="stroke-ludwig-red"
          />
        )}
      </svg>
      <figcaption className="text-xs leading-tight">{caption}</figcaption>
    </figure>
  );
}

function CameraCase() {
  const { rows, cols, camera, seen, wall } = CAMERA_CASE;
  return (
    <figure className="flex flex-wrap items-center gap-3">
      <svg aria-hidden viewBox="-0.05 -0.05 4.1 4.1" className="w-28 shrink-0">
        <Floor rows={rows} cols={cols} />
        {seen.map(({ row, col }) => (
          <path
            key={`${row},${col}`}
            d={`M ${col + 0.15} ${row + 0.85} L ${col + 0.85} ${row + 0.15}`}
            strokeWidth={0.08}
            className="stroke-ludwig-red"
          />
        ))}
        <SightCone {...camera} reach={camera.rangeCells} ranged />
        <line {...wall} strokeWidth={0.14} strokeLinecap="square" className="stroke-ink" />
        <rect x={camera.col + 0.3} y={camera.row + 0.3} width={0.4} height={0.4} className="fill-ludwig-red" />
      </svg>
      <figcaption className="min-w-32 flex-1 text-xs leading-tight">
        A camera facing north-east, 90 degrees, range 3. Each stroked cell is seen, on the edge of the cone and beyond
        the wall too.
      </figcaption>
    </figure>
  );
}

/** The drawing beside a rule about what an observer can see (SPEC §2.3). */
export function SightDiagram({ kind }: { kind: "pillars" | "camera" }) {
  if (kind === "camera") return <CameraCase />;
  return (
    <div data-sight-diagram className="grid max-w-md grid-cols-[repeat(auto-fit,minmax(4.75rem,1fr))] gap-2 panel:grid-cols-2 print:hidden">
      {PILLAR_CASES.map((example) => (
        <PillarCase key={example.caption} {...example} />
      ))}
    </div>
  );
}
