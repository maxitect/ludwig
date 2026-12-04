import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

/** A steel paper clip seen from above, 26 by 78: an ink wire with a light core so it reads as metal on paper or board. */
export function PaperClip({ className, ...props }: ComponentProps<"svg">) {
  const wire = "M9 70 V14 a6 6 0 0 1 12 0 V62 a9 9 0 0 1 -18 0 V8 a4 4 0 0 1 4 -4 h0";
  return (
    <svg aria-hidden="true" viewBox="0 0 26 78" className={cn("overflow-visible", className)} {...props}>
      <path d={wire} fill="none" className="stroke-ink" strokeWidth={5} strokeLinecap="round" />
      <path d={wire} fill="none" className="stroke-paper-deep" strokeWidth={2.2} strokeLinecap="round" />
      <path d="M10.6 22 V56" fill="none" className="stroke-paper" strokeWidth={0.9} />
    </svg>
  );
}

/** A drawing pin pressed in, seen from above and a little in front: a red head with a hard shadow to the lower right. */
export function Pin({ className, ...props }: ComponentProps<"svg">) {
  return (
    <svg aria-hidden="true" viewBox="0 0 28 28" className={cn("overflow-visible", className)} {...props}>
      <circle cx={17} cy={17} r={9} className="fill-ink" opacity={0.35} />
      <circle cx={13} cy={13} r={9.5} className="fill-ludwig-red stroke-ink" strokeWidth={2} />
      <circle cx={13} cy={13} r={4.5} className="fill-blood stroke-ink" strokeWidth={1.2} />
      <circle cx={9.6} cy={9.4} r={2} className="fill-paper" />
    </svg>
  );
}

/** A red wax seal, its edge pooled unevenly, with a number pressed into it. */
export function WaxSeal({ number, className }: { number: number; className?: string }) {
  const lobes = 11;
  const edge = Array.from({ length: lobes * 2 }, (_, i) => {
    const angle = (i / (lobes * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 19 + ((i * 7) % 3) : 16.5;
    return `${(20 + Math.cos(angle) * r).toFixed(1)},${(20 + Math.sin(angle) * r).toFixed(1)}`;
  }).join(" ");
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className={cn("overflow-visible", className)}>
      <polygon points={edge} transform="translate(2.5 2.5)" className="fill-ink" opacity={0.35} />
      <polygon points={edge} className="fill-ludwig-red stroke-ink" strokeWidth={1.8} strokeLinejoin="round" />
      <circle cx={20} cy={20} r={11} fill="none" className="stroke-blood" strokeWidth={2} />
      <text x={20} y={25.5} textAnchor="middle" className="fill-blood font-display" fontSize={15} fontWeight={700}>
        {number}
      </text>
    </svg>
  );
}

/** A post office's dated stamp: two rings round the day, wavy cancellation lines running off to the left. */
export function Postmark({ day, className }: { day: string; className?: string }) {
  const [date, month] = day.split(" ");
  return (
    <svg aria-hidden="true" viewBox="0 0 120 64" className={cn("overflow-visible", className)}>
      <g fill="none" className="stroke-ink" strokeWidth={1.6} opacity={0.75}>
        {[18, 28, 38, 48].map((y) => (
          <path key={y} d={`M0 ${y} q7 -5 14 0 t14 0 t14 0 t14 0`} />
        ))}
        <circle cx={88} cy={32} r={29} strokeWidth={2.2} />
        <circle cx={88} cy={32} r={22} />
      </g>
      <g className="fill-ink" opacity={0.8}>
        <text x={88} y={30} textAnchor="middle" className="font-display" fontSize={17} fontWeight={700}>
          {date}
        </text>
        <text x={88} y={44} textAnchor="middle" className="font-display uppercase" fontSize={9} fontWeight={600} letterSpacing={1}>
          {month?.slice(0, 3)}
        </text>
      </g>
    </svg>
  );
}

/** A red tick in a firm stroke, as on the Desk's tray. */
export function RedTick({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 48" className={cn("overflow-visible", className)}>
      <path d="M4 26 L22 42 L60 6" fill="none" className="stroke-ink" strokeWidth={11} strokeLinejoin="miter" />
      <path d="M4 26 L22 42 L60 6" fill="none" className="stroke-ludwig-red" strokeWidth={7} strokeLinejoin="miter" />
    </svg>
  );
}
