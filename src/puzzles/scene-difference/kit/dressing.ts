import { ball, block, cushion, cylinder, facing, type Finish, type Piece, place, thread, turned } from "./build";
import { clockFace } from "./furniture";

/** The kit's set dressing: small things that stand on a surface at y = 0, about their own middle unless a comment says otherwise. */

/** Books standing in a row, from their left end at x = 0 with their backs at z = 0: each spine's width, height and finish. */
export function bookRow(spines: readonly (readonly [number, number, Finish])[], depth = 180): Piece[] {
  let x = 0;
  return spines.map(([width, height, finish]) => {
    const piece = block([x, 0, 0, x + width, height, depth], finish);
    x += width + 2;
    return piece;
  });
}

/** A Christmas card standing open, its fold at the origin. */
export const card = (finish: Finish, yaw = 0): Piece[] =>
  [-28, 152].flatMap((turn) => place([block([0, 0, -1, 90, 130, 1], finish)], { at: [0, 0, 0], yaw: yaw + turn }));

/** A wireless set: walnut case, ivory dial with a red needle, two knobs and a grille of slots, its back at z = 0. */
export function wireless(): Piece[] {
  const [x1, x2, z2] = [-200, 200, 200];
  const pieces: Piece[] = [
    block([x1, 0, 0, x2, 240, z2], "walnut"),
    block([x1 + 30, 50, z2, x1 + 170, 190, z2 + 4], "ivory"),
    cylinder({ x: x1 + 230, y: 110, z: z2 + 2, radius: 16, length: 14, along: "z" }, "ink"),
    cylinder({ x: x2 - 60, y: 110, z: z2 + 2, radius: 16, length: 14, along: "z" }, "ink"),
  ];
  for (let y = 150; y <= 200; y += 16) pieces.push(block([x1 + 200, y, z2, x2 - 30, y + 6, z2 + 3], "ink"));
  pieces.push(block([x1 + 80, 110, z2 + 4, x1 + 84, 180, z2 + 6], "red"));
  return pieces;
}

/** A blotter with two sheets of writing paper and a pen. */
export const stationery = (): Piece[] => [
  block([-160, 0, -140, 160, 6, 140], "ink"),
  block([-120, 6, -110, 90, 9, 100], "ivory"),
  block([-100, 9, -80, 110, 12, 130], "ivory"),
  cylinder({ x: 120, y: 12, z: 20, radius: 6, length: 150, along: "z" }, "ink"),
];

/** A telephone, its receiver across the cradle. */
export const telephone = (): Piece[] => [
  block([-65, 0, -55, 65, 60, 55], "ink"),
  block([-45, 60, -35, 45, 75, 35], "ink"),
  cylinder({ x: 0, y: 88, z: 0, radius: 16, length: 150, along: "z" }, "ink"),
  cylinder({ x: 0, y: 88, z: -70, radius: 24, length: 30, along: "z" }, "ink"),
  cylinder({ x: 0, y: 88, z: 70, radius: 24, length: 30, along: "z" }, "ink"),
];

/** A dial telephone facing +z: a stepped black case, an ivory dial with a red centre, and the receiver lifted on two horns. */
export const dialTelephone = (): Piece[] => [
  block([-95, 0, -70, 95, 26, 80], "ink"),
  block([-78, 26, -62, 78, 74, 54], "ink"),
  ...place([cylinder({ x: 0, y: 0, z: 0, radius: 40, length: 10, along: "z" }, "ivory"), cylinder({ x: 0, y: 0, z: 6, radius: 13, length: 6, along: "z" }, "red")], { at: [0, 50, 60] }),
  ...Array.from({ length: 10 }, (_, i) => {
    const t = ((i * 30 + 60) * Math.PI) / 180;
    return cylinder({ x: 27 * Math.cos(t), y: 50 + 27 * Math.sin(t), z: 66, radius: 5, length: 2, along: "z", segments: 8 }, "ink");
  }),
  ...[-48, 48].map((x) => block([x - 9, 74, -20, x + 9, 104, 14], "stone")),
  cylinder({ x: 0, y: 116, z: -3, radius: 14, length: 190, along: "x" }, "ink"),
  ...[-104, 104].map((x) => cylinder({ x, y: 104, z: -3, radius: 30, length: 34, along: "x" }, "ink")),
];

/** A room key on its red fob, from the fob's corner. */
export const roomKey = (): Piece[] => [block([0, 0, 0, 60, 9, 60], "red"), block([20, 0, 60, 32, 4, 120], "stone")];

/** A tea tray: a pot, a milk jug and as many cups on saucers as `cups`. */
export const teaTray = (cups = 2): Piece[] => [
  block([-220, 0, -130, 220, 12, 130], "walnut"),
  block([-220, 12, -130, 220, 30, -118], "walnut"),
  block([-220, 12, 118, 220, 30, 130], "walnut"),
  cushion([-180, 12, -70, -40, 140, 50], "ivory", 46),
  cylinder({ x: -45, y: 85, z: -10, radius: 11, length: 80, along: "x" }, "ivory"),
  cylinder({ x: -110, y: 140, z: -10, radius: 18, length: 16 }, "ivory"),
  ...[[60, -70], [130, 50]].slice(0, cups).flatMap(([x, z]) => [
    cylinder({ x, y: 12, z, radius: 56, length: 6 }, "ivory"),
    cylinder({ x, y: 18, z, radius: 36, length: 48 }, "ivory"),
  ]),
  cylinder({ x: -170, y: 12, z: 90, radius: 24, length: 64 }, "ivory"),
];

/** A candle on a walnut stick, its wick's tip at `height`; `burnt` leaves a little wax run at its foot. */
export const candle = ({ height, burnt = false, wax = "ivory" }: { height: number; burnt?: boolean; wax?: "ivory" | "red" }): Piece[] => [
  cylinder({ x: 0, y: 0, z: 0, radius: 45, length: 35 }, "walnut"),
  cylinder({ x: 0, y: 35, z: 0, radius: 22, length: height - 47 }, wax),
  ...(burnt ? [cylinder({ x: 0, y: 35, z: 0, radius: 28, length: 6 }, wax)] : []),
  cylinder({ x: 0, y: height - 12, z: 0, radius: 2.5, length: 12, segments: 8 }, "ink"),
];

/** Books lying in a pile, the largest at the foot, each a little askew: `count` of them. */
export function bookPile(count = 3): Piece[] {
  const books: readonly (readonly [number, number, number, number, Finish])[] = [
    [250, 46, 180, 4, "leather"],
    [230, 38, 165, -9, "ivory"],
    [200, 42, 150, 12, "wool"],
    [180, 30, 130, -4, "red"],
  ];
  let y = 0;
  return books.slice(0, count).flatMap(([width, height, depth, yaw, finish]) => {
    const book = place(
      [
        block([-width / 2, y, -depth / 2, width / 2, y + height, depth / 2], finish),
        block([-width / 2 + 8, y + 6, depth / 2, width / 2, y + height - 6, depth / 2 + 1], finish === "ivory" ? "stone" : "ivory"),
      ],
      { at: [0, 0, 0], yaw },
    );
    y += height;
    return book;
  });
}

/** A book lying open, face up. */
export const openBook = (): Piece[] => [
  block([-150, 0, -110, 150, 8, 110], "leather"),
  ...[-1, 1].flatMap((side) => [
    block([side < 0 ? -140 : 2, 8, -102, side < 0 ? -2 : 140, 26, 102], "ivory"),
    ...[0, 1, 2, 3, 4].map((line) => block([side < 0 ? -122 : 20, 26, -72 + line * 34, side < 0 ? -20 : 122, 27, -64 + line * 34], "ink")),
  ]),
];

/** A stepped walnut clock for a mantel, its hands at `hour` and `minute`, its back to -z. */
export const mantelClock = ({ hour, minute }: { hour: number; minute: number }): Piece[] => [
  block([-190, 0, -60, 190, 34, 60], "walnut"),
  block([-130, 34, -50, 130, 270, 46], "walnut", "y"),
  block([-160, 270, -58, 160, 296, 56], "walnut"),
  block([-170, 34, -42, -130, 150, 38], "walnut", "y"),
  block([130, 34, -42, 170, 150, 38], "walnut", "y"),
  ...clockFace({ x: 0, y: 152, z: 46, radius: 92 }, hour, minute),
];

/** The bare winter branches and red berries that stand in the vase, spread across x. */
export function berries(): Piece[] {
  const branches: readonly (readonly [number, number, number])[][] = [
    [[0, 200, 0], [-30, 330, 6], [-95, 450, -4], [-130, 590, 8]],
    [[0, 200, 0], [10, 360, 14], [-10, 520, 4], [30, 690, 10]],
    [[0, 200, 0], [40, 320, -8], [110, 420, 6], [170, 540, -6]],
    [[-30, 330, 6], [-60, 430, 26], [-50, 520, 34]],
    [[40, 320, -8], [70, 440, -24], [66, 560, -20]],
  ];
  return [
    ...branches.map((points) => thread(points, { from: 5, to: 2 }, "ink")),
    ...branches.flatMap((points, i) =>
      points.slice(1).flatMap(([x, y, z], j) => [
        ball({ x: x + 12, y: y + 8 * (i % 2), z: z + 10, radius: 13 }, "red"),
        ...(j ? [ball({ x: x - 13, y: y - 26, z: z + 8, radius: 11 }, "red")] : []),
      ]),
    ),
  ];
}

/** An ivory stoneware vase. */
export const vase = (): Piece[] => [turned([[0, 0], [52, 0], [70, 30], [82, 90], [70, 150], [40, 196], [34, 220], [44, 236], [36, 236], [28, 216]], "ivory")];

/** A photograph in a standing walnut frame, propped on its strut; with `down`, it lies on its face. */
export function photograph(down = false): Piece[] {
  const frame: Piece[] = [
    block([-80, 0, 0, 80, 14, 14], "walnut"),
    block([-80, 196, 0, 80, 210, 14], "walnut"),
    block([-80, 14, 0, -66, 196, 14], "walnut", "y"),
    block([66, 14, 0, 80, 196, 14], "walnut", "y"),
    block([-66, 14, 2, 66, 196, 8], "ivory"),
    facing([[-46, 34], [46, 34], [46, 176], [-46, 176]], 9, "stone"),
    facing([[-34, 34], [34, 34], [24, 88], [-24, 88]], 10, "ink"),
    cylinder({ x: 0, y: 112, z: 10, radius: 21, length: 1, along: "z" }, "ink"),
  ];
  if (down) return [block([-80, 0, -100, 80, 14, 110], "walnut", "z"), block([-20, 14, -10, 20, 18, 100], "walnut", "z")];
  return [...frame, ...place([block([-20, 0, -80, 20, 6, 0], "walnut", "z")], { at: [0, 0, 0] })];
}

/** A cup on its saucer. */
export const cup = (): Piece[] => [
  cylinder({ x: 0, y: 0, z: 0, radius: 64, length: 7 }, "ivory"),
  turned([[0, 7], [24, 7], [30, 14], [42, 40], [44, 62], [39, 62], [34, 30]], "ivory"),
  cylinder({ x: 0, y: 52, z: 0, radius: 38, length: 2 }, "ink"),
  block([42, 24, -5, 60, 30, 5], "ivory"),
  block([42, 48, -5, 60, 54, 5], "ivory"),
  block([56, 24, -5, 62, 54, 5], "ivory"),
];

/** Christmas parcels in ivory paper tied with red ribbon, one on another: `count` of them. */
export function parcels(count = 2): Piece[] {
  const boxes = [
    { size: [320, 170, 240], at: [0, 0, 0], yaw: 8 },
    { size: [220, 130, 170], at: [-20, 170, 0], yaw: -14 },
    { size: [150, 90, 120], at: [10, 300, 6], yaw: 22 },
  ] as const;
  return boxes.slice(0, count).flatMap(({ size: [w, h, d], at, yaw }, i) =>
    place(
      [
        block([-w / 2, 0, -d / 2, w / 2, h, d / 2], i % 2 ? "stone" : "ivory"),
        block([-14, 0, -d / 2 - 2, 14, h + 2, d / 2 + 2], "red"),
        block([-w / 2 - 2, 0, -12, w / 2 + 2, h + 2, 12], "red"),
        ...(i === count - 1
          ? [
              ...place([block([-40, h + 2, -10, 0, h + 34, 10], "red")], { at: [0, 0, 0], yaw: 30 }),
              ...place([block([0, h + 2, -10, 40, h + 34, 10], "red")], { at: [0, 0, 0], yaw: 30 }),
            ]
          : []),
      ],
      { at, yaw },
    ),
  );
}

/** A folded newspaper, its masthead and columns in ink. */
export const newspaper = (): Piece[] => [
  block([-150, 0, -200, 150, 10, 200], "ivory"),
  block([-146, 10, -196, 154, 15, 196], "ivory"),
  block([-126, 15, -176, 126, 16, -140], "ink"),
  ...[0, 1, 2].flatMap((column) =>
    [0, 1, 2, 3, 4, 5, 6].map((line) => block([-126 + column * 86, 15, -112 + line * 40, -52 + column * 86, 16, -92 + line * 40], "stone")),
  ),
  block([46, 15, -112, 126, 17, -30], "ink"),
];

/** A soft felt hat, crown up. */
export const hat = (): Piece[] => [
  turned([[0, 0], [165, 0], [172, 8], [165, 14], [104, 12], [104, 16]], "ink"),
  turned([[104, 14], [106, 44], [104, 46]], "red"),
  turned([[104, 44], [98, 100], [80, 126], [40, 118], [0, 108]], "ink"),
];

/** A scatter cushion standing on a seat, leaning back a little, with a square woven on it. */
export const scatter = (): Piece[] => [
  cushion([-190, 0, -46, 190, 360, 46], "ivory", 45),
  facing([[-70, 110], [70, 110], [70, 250], [-70, 250]], 48, "ink"),
  facing([[-44, 136], [44, 136], [44, 224], [-44, 224]], 49, "ivory"),
  facing([[-20, 160], [20, 160], [20, 200], [-20, 200]], 50, "red"),
];

/** A pair of slippers, side by side with their toes to +z. */
export const slippers = (): Piece[] =>
  [-62, 62].flatMap((x) => [
    cushion([x - 46, 0, -130, x + 46, 22, 130], "ink", 10),
    cushion([x - 46, 14, -10, x + 46, 74, 128], "leather", 26),
    cushion([x - 40, 20, -122, x + 40, 34, -6], "ivory", 6),
  ]);

/** A chessboard with a game in progress; with `fallen`, a white piece lies on its side at the edge. */
export function chessboard(fallen = false): Piece[] {
  const cell = 42;
  const at = (square: number) => (square - 3.5) * cell;
  const pieces: Piece[] = [block([-4 * cell - 24, 0, -4 * cell - 24, 4 * cell + 24, 24, 4 * cell + 24], "walnut"), block([-4 * cell, 24, -4 * cell, 4 * cell, 26, 4 * cell], "ivory")];
  for (let file = 0; file < 8; file++)
    for (let rank = 0; rank < 8; rank++)
      if ((file + rank) % 2) pieces.push(block([at(file) - cell / 2, 26, at(rank) - cell / 2, at(file) + cell / 2, 27, at(rank) + cell / 2], "ink"));
  const man = (height: number): readonly (readonly [number, number])[] => [
    [0, 0], [15, 0], [15, 6], [8, 12], [6, height * 0.6], [11, height * 0.66], [7, height * 0.72], [10, height * 0.86], [0, height],
  ];
  const white: readonly (readonly [number, number, number])[] = [[0, 7, 60], [3, 7, 78], [4, 7, 90], [7, 6, 60], [1, 6, 44], [2, 5, 44], [4, 4, 44], [6, 6, 44], [5, 5, 62]];
  const black: readonly (readonly [number, number, number])[] = [[0, 0, 60], [4, 0, 90], [5, 1, 44], [6, 1, 44], [3, 2, 44], [2, 3, 44], [1, 1, 44], [7, 0, 60]];
  for (const [set, finish] of [[white, "ivory"], [black, "ink"]] as const) {
    for (const [file, rank, height] of set) {
      if (fallen && finish === "ivory" && height === 78) continue;
      pieces.push(...place([turned(man(height), finish, 12)], { at: [at(file), 27, at(rank)] }));
    }
  }
  return pieces;
}

/**
 * A place laid at a table, the diner at +z: a plate with a banded napkin on it, a fork and a knife, and a stoneware
 * goblet behind the knife. `goblet` and `napkin` say whether each is there.
 */
export const placeSetting = ({ goblet = true, napkin = true }: { goblet?: boolean; napkin?: boolean } = {}): Piece[] => [
  turned([[0, 0], [78, 0], [128, 14], [128, 19], [80, 8], [0, 8]], "ivory"),
  cylinder({ x: 0, y: 8, z: 0, radius: 76, length: 0.6 }, "ink"),
  cylinder({ x: 0, y: 8, z: 0, radius: 71, length: 1.2 }, "ivory"),
  ...(napkin ? [cushion([-44, 9, -84, 44, 32, 84], "linen", 8), block([-46, 9, -14, 46, 34, 14], "red")] : []),
  block([-172, 0, -86, -158, 5, 94], "stone"),
  block([-178, 0, -96, -152, 5, -50], "stone"),
  block([158, 0, -96, 176, 5, 94], "stone"),
  ...(goblet ? place([turned([[0, 0], [38, 0], [38, 6], [9, 16], [9, 62], [34, 86], [43, 124], [40, 172], [34, 172], [34, 120], [0, 96]], "ivory", 20), cylinder({ x: 0, y: 140, z: 0, radius: 35, length: 2, segments: 16 }, "leather")], { at: [172, 0, -150] }) : []),
];

/** A stoneware bowl heaped with fruit; with `fewer`, the two on the top are gone. */
export const fruitBowl = (fewer = false): Piece[] => [
  turned([[0, 0], [62, 0], [62, 14], [120, 62], [156, 104], [146, 104], [108, 70], [0, 58]], "ivory"),
  ...([[-62, 96, 30, "red"], [20, 98, 62, "leather"], [78, 96, 0, "wool"], [30, 98, -64, "red"], [-54, 98, -48, "leather"], [-22, 138, -6, "wool"], [36, 142, 4, "red"]] as const)
    .slice(0, fewer ? 5 : 7)
    .map(([x, y, z, finish]) => ball({ x, y, z, radius: 42 }, finish)),
];
