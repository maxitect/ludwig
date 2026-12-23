/** The part of the scene on its card, in scene units: the moon to the theatre, the skyline to the pavement. */
const VIEW = { x: 0, y: 24, width: 736, height: 552 } as const;
const GROUND = 540;
/** The line round the print. */
const FRAME = 7;

/** The card's red, in scene units: the moon, alone in the sky and far from every hidden title. Decoration, not a find. */
export const CAMBRIDGE_NIGHT_MARKS = [{ x: 50, y: 40, width: 84, height: 84 }] as const;

const SKY_LINES = Array.from({ length: 22 }, (_, i) => `M0 ${(30 + i * 9 + i * i * 0.34).toFixed(1)}H${VIEW.width}`).join("");
const STARS = [
  [318, 48],
  [404, 52],
  [452, 40],
  [536, 78],
  [592, 46],
  [684, 58],
] as const;
const PIERS = Array.from({ length: 11 }, (_, i) => 196 + i * 28);
const MERLONS = Array.from({ length: 9 }, (_, i) => i * 20);

/** Courses of brick scattered over a wall in white line, as an engraver suggests a wall. */
const bricks = (spots: readonly (readonly [number, number])[]) =>
  spots.map(([x, y]) => `M${x} ${y}h16M${x + 20} ${y}h16M${x + 8} ${y + 9}h16`).join("");

const BRICKWORK = bricks([
  [14, 252],
  [112, 284],
  [36, 332],
  [6, 420],
  [246, 172],
  [182, 292],
  [300, 318],
  [246, 352],
  [366, 178],
  [462, 338],
  [548, 138],
  [650, 138],
  [526, 270],
  [668, 270],
  [526, 470],
  [668, 392],
]);

const ARCHES = [534, 599, 664] as const;
const BULBS = Array.from({ length: 11 }, (_, i) => 529 + i * 17);
/** Books standing in the bookshop's window: left edge, width, height. */
const BOOKS = [
  [370, 12, 70],
  [384, 16, 84],
  [402, 10, 62],
  [414, 14, 76],
] as const;

/**
 * The street scene as a lino print, for a card: its own skyline at its own coordinates, cut in solid ink with the lit
 * windows left as paper and the moon in red. Every sign, notice and bill of the scene is left out, so it shows no
 * title and no place where one hides.
 */
export function CambridgeNightCard() {
  return (
    <svg
      viewBox={`${VIEW.x - FRAME / 2} ${VIEW.y - FRAME / 2} ${VIEW.width + FRAME} ${VIEW.height + FRAME}`}
      className="size-full"
      aria-hidden="true"
    >
      <rect {...VIEW} className="fill-paper-deep" />
      <path d={SKY_LINES} className="fill-none stroke-ink" strokeWidth={3} />
      <circle cx={92} cy={82} r={42} className="fill-ludwig-red" />
      <path d="M100 41a42 42 0 0 1 25 66a36 36 0 0 1 -25 -66z" className="fill-ink stroke-ink" strokeWidth={2} />
      <path d={STARS.map(([x, y]) => `M${x} ${y - 9}l3 6 6 3-6 3-3 6-3-6-6-3 6-3z`).join("")} className="fill-paper" />
      {/* Chapel */}
      <path
        d={`M172 540V100H484V540zM158 200V66l14-34 14 34V200zM478 200V66l14-34 14 34V200z${PIERS.map((x) => `M${x - 1} 102V84l4-14 4 14v18z`).join("")}`}
        className="fill-ink-soft stroke-ink"
        strokeWidth={4}
      />
      <path d={PIERS.map((x) => `M${x + 10} 190v-58q7-14 14 0v58z`).join("")} className="fill-paper-shade" />
      {/* Street */}
      <path
        d={`M0 540V150H170V190L260 126 350 190V160H510V130L615 86 720 130V200H736V540z${MERLONS.map((x) => `M${x} 152V134h12v18z`).join("")}M298 170V128h24v42z`}
        className="fill-ink"
      />
      <path
        d="M170 540V190L260 126 350 190M350 540V160H510M510 540V130L615 86 720 130V540M720 200h16"
        className="fill-none stroke-paper"
        strokeWidth={4}
        strokeLinejoin="miter"
      />
      <path d={BRICKWORK} className="fill-none stroke-paper-deep" strokeWidth={2.5} />
      <path d="M292 130h36M299 130v-14h8v14M313 130v-14h8v14" className="fill-ink stroke-paper" strokeWidth={3} />
      {/* Gatehouse: arrow slits and the shut gate */}
      <path d="M24 214v-34q8-14 16 0v34zM130 214v-34q8-14 16 0v34zM66 178h38v24l-19 12-19-12z" className="fill-paper-deep" />
      <path d="M0 230h170M0 238h170" className="stroke-paper-deep" strokeWidth={3} />
      <path d="M54 540V432a40 40 0 0 1 80 0v108z" className="fill-ink-soft stroke-paper" strokeWidth={4} />
      <path d="M94 394v146M54 470h80M74 402v138M114 402v138" className="fill-none stroke-ink" strokeWidth={3} />
      {/* Pub: someone at a lit window, a dark one, and the doors */}
      <rect x={186} y={208} width={46} height={56} className="fill-paper" />
      <path d="M197 264v-20q0-6 7-8a7.5 7.5 0 1 1 10 0q7 2 7 8v20z" className="fill-ink" />
      <path d="M186 208h46v56h-46zM180 267h58" className="fill-none stroke-paper" strokeWidth={4} />
      <path d="M290 208h46v56h-46zM313 208v56M290 236h46M284 267h58" className="fill-ink-soft stroke-paper" strokeWidth={3} />
      <path d="M182 400h48v78h-48zM292 400h48v78h-48z" className="fill-paper-shade" />
      <path d="M182 438h48M206 400v78M292 438h48M316 400v78" className="fill-none stroke-ink" strokeWidth={4} />
      <path d="M176 390h168" className="stroke-paper" strokeWidth={5} />
      <path d="M240 540V396h42v144M261 396v144" className="fill-ink-soft stroke-paper" strokeWidth={3} />
      {/* Bookshop: a dark flat above, books in the lit window */}
      <path d="M376 206h44v80h-44zM440 206h44v80h-44zM376 246h44M440 246h44M398 206v80M462 206v80" className="fill-ink-soft stroke-paper" strokeWidth={3} />
      <rect x={360} y={376} width={140} height={122} className="fill-paper" />
      <path
        d={`${BOOKS.map(([x, width, height]) => `M${x} 490v-${height}h${width}v${height}z`).join("")}M431 487l19-68 13 4-19 67zM456 490v-14h38v14zM460 474v-12h30v12zM457 460v-10h32v10z`}
        className="fill-ink"
      />
      <path d="M384 420h16M384 426h16M414 428h14M370 476h12M402 440h10M466 476v14M484 476v14" className="stroke-paper" strokeWidth={3} />
      <path d="M352 366h156l8 24H344z" className="fill-paper-deep stroke-ink" strokeWidth={4} />
      <path d="M383 366l-4 24M414 366l-2 24M446 366l2 24M477 366l4 24" className="fill-none stroke-ink" strokeWidth={4} />
      {/* Theatre: three arches, the lit canopy and the doors */}
      <path d={ARCHES.map((x) => `M${x - 6} 254v-72a22 22 0 0 1 44 0v72z`).join("")} className="fill-ink-soft stroke-paper" strokeWidth={4} />
      <path d={`M${ARCHES[1] - 6} 254v-72a22 22 0 0 1 44 0v72z`} className="fill-paper" />
      <circle cx={615} cy={114} r={10} className="fill-paper" />
      <path d="M506 294h222l-12 56H518z" className="fill-paper stroke-ink" strokeWidth={4} />
      {BULBS.map((x) => (
        <circle key={x} cx={x} cy={308} r={4.5} className="fill-ink" />
      ))}
      <path d="M526 326h178M530 337h170" className="stroke-ink" strokeWidth={3} />
      <path d="M576 540V372h78v168M615 372v168" className="fill-ink-soft stroke-paper" strokeWidth={4} />
      <path d="M600 452v20M630 452v20" className="stroke-paper" strokeWidth={5} />
      {/* Pavement, and the street lamp standing on it */}
      <rect y={GROUND} width={VIEW.width} height={40} className="fill-paper" />
      <path
        d="M0 544h736M58 544l-10 32M178 544l-7 32M298 544l-4 32M418 544v32M538 544v32M658 544l4 32"
        className="stroke-ink"
        strokeWidth={4}
      />
      <path d="M152 390v164" className="stroke-ink" strokeWidth={14} />
      <path d="M152 390v164" className="stroke-paper" strokeWidth={6} />
      <path d="M152 540v14M138 556h28" className="stroke-ink" strokeWidth={8} />
      <path d="M136 356h32l-8 34h-16z" className="fill-paper stroke-ink" strokeWidth={4} />
      <path d="M134 354l18-14 18 14z" className="fill-paper stroke-ink" strokeWidth={4} />
      <path d="M126 368l-14-4M127 382l-12 6M178 368l14-4M177 382l12 6" className="stroke-paper" strokeWidth={3} />
      <rect {...VIEW} className="fill-none stroke-ink" strokeWidth={FRAME} />
    </svg>
  );
}
