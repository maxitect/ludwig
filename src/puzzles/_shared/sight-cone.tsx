import { FACING_DEG } from "./visibility";

const WEDGE_RADIUS = 1.5;

/**
 * A view cone in cell units, apex on the middle of its cell: a short filled wedge for the way it faces, and dashed
 * edges out to `reach` so they can be read against the grid. `ranged` closes the far end with the range's arc.
 */
export function SightCone({
  row,
  col,
  facing,
  fovDeg,
  reach,
  ranged,
}: {
  row: number;
  col: number;
  facing: keyof typeof FACING_DEG;
  fovDeg: number;
  reach: number;
  ranged?: boolean;
}) {
  const cx = col + 0.5;
  const cy = row + 0.5;
  const full = fovDeg >= 360;
  const point = (bearing: number, radius: number) => {
    const rad = (bearing * Math.PI) / 180;
    return `${(cx + radius * Math.sin(rad)).toFixed(3)} ${(cy - radius * Math.cos(rad)).toFixed(3)}`;
  };
  const from = FACING_DEG[facing] - fovDeg / 2;
  const to = FACING_DEG[facing] + fovDeg / 2;
  const arc = (radius: number) =>
    full
      ? `M ${point(0, radius)} A ${radius} ${radius} 0 1 1 ${point(180, radius)} A ${radius} ${radius} 0 1 1 ${point(0, radius)}`
      : `M ${point(from, radius)} A ${radius} ${radius} 0 ${fovDeg > 180 ? 1 : 0} 1 ${point(to, radius)}`;
  const wedge = Math.min(WEDGE_RADIUS, reach);
  return (
    <g data-cone>
      <path
        d={full ? `${arc(wedge)} Z` : `${arc(wedge).replace("M", `M ${cx} ${cy} L`)} Z`}
        strokeWidth={0.05}
        strokeLinejoin="round"
        className="fill-ludwig-red/25 stroke-ludwig-red"
      />
      <path
        data-cone-edges
        d={[
          full ? "" : `M ${point(from, reach)} L ${cx} ${cy} L ${point(to, reach)}`,
          ranged ? arc(reach) : "",
        ].join(" ")}
        fill="none"
        strokeWidth={0.04}
        strokeDasharray="0.14 0.08"
        className="stroke-ludwig-red"
      />
    </g>
  );
}
