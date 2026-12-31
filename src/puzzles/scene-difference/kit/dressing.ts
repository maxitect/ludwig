import { block, cushion, cylinder, type Finish, type Piece, place } from "./build";

/** The kit's set dressing: small things that stand on a surface at y = 0, about their own middle unless a comment says otherwise. */

/** Books standing in a row, from their left end at x = 0 with their backs at z = 0: each spine's width, height and finish. */
export function bookRow(spines: readonly (readonly [number, number, Finish])[]): Piece[] {
  let x = 0;
  return spines.map(([width, height, finish]) => {
    const piece = block([x, 0, 0, x + width, height, 180], finish);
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

/** An ivory candle on a walnut stick, its wick's tip at `height`; `burnt` leaves a little wax run at its foot. */
export const candle = ({ height, burnt = false }: { height: number; burnt?: boolean }): Piece[] => [
  cylinder({ x: 0, y: 0, z: 0, radius: 45, length: 35 }, "walnut"),
  cylinder({ x: 0, y: 35, z: 0, radius: 22, length: height - 47 }, "ivory"),
  ...(burnt ? [cylinder({ x: 0, y: 35, z: 0, radius: 28, length: 6 }, "ivory")] : []),
  cylinder({ x: 0, y: height - 12, z: 0, radius: 2.5, length: 12, segments: 8 }, "ink"),
];
