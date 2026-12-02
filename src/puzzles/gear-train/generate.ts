import {
  type Difficulty,
  generateGraded,
  type GeneratorVersions,
  shuffle,
} from "../_shared/generate/pipeline";
import {
  collisions,
  meshes,
  radius,
  samePlacement,
  solve,
  type Board,
} from "./engine";
import type { Cog, Content } from "./schema";

const MAX_CANDIDATES = 200;
const MAX_STOCK = 6;
const TEETH: ReadonlyArray<Cog["teeth"]> = [8, 16, 24];

type Level = {
  sizes: ReadonlyArray<readonly [rows: number, cols: number]>;
  teeth: ReadonlyArray<Cog["teeth"]>;
  /** Cogs in the planted chain between the driver and the target. */
  chain: number;
  decoys: number;
  maxBolts: number;
};

/** Difficulty is the cogs to place, the decoys in the tray and the board size, up to the 12 by 12 the solver lays out. */
const levels: Readonly<Record<Difficulty, Level>> = {
  1: { sizes: [[5, 7], [6, 8]], teeth: [8], chain: 1, decoys: 1, maxBolts: 2 },
  2: {
    sizes: [[6, 9], [7, 9]],
    teeth: [8, 16],
    chain: 2,
    decoys: 2,
    maxBolts: 3,
  },
  3: {
    sizes: [[9, 12], [12, 11]],
    teeth: TEETH,
    chain: 3,
    decoys: 2,
    maxBolts: 4,
  },
  4: {
    sizes: [[11, 12], [12, 11]],
    teeth: TEETH,
    chain: 3,
    decoys: 4,
    maxBolts: 4,
  },
  5: { sizes: [[12, 12]], teeth: TEETH, chain: 4, decoys: 4, maxBolts: 5 },
};

const fits = (rows: number, cols: number, { row, col, teeth }: Cog) => {
  const r = radius({ teeth });
  return row >= r && row <= rows - 1 - r && col >= r && col <= cols - 1 - r;
};

/** A random cog that meshes the chain's last cog and keeps clear of every other cog in it. */
function nextCog(
  rng: () => number,
  rows: number,
  cols: number,
  chain: Cog[],
  teeth: Level["teeth"],
) {
  const end = chain[chain.length - 1];
  const found: Cog[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      for (const size of teeth) {
        const cog = { row, col, teeth: size };
        if (!fits(rows, cols, cog) || !meshes(end, cog)) continue;
        const clear = chain.every(
          (other) =>
            other === end ||
            (other.row - row) ** 2 + (other.col - col) ** 2 >
              (radius(other) + radius(cog)) ** 2,
        );
        if (clear) found.push(cog);
      }
    }
  }
  return found.length ? shuffle(rng, found)[0] : null;
}

/**
 * Version 1: plant a chain of cogs from the driver to the target, stock the tray with it and some
 * decoys, then bolt down one peg of a rival placement at a time until the exhaustive search finds
 * a single placement. The search stops at two placements, so only the kept board is searched to
 * the end.
 */
function generateV1(seed: string, difficulty: Difficulty) {
  const level = levels[difficulty];
  return generateGraded(seed, difficulty, MAX_CANDIDATES, (rng) => {
    const [rows, cols] = shuffle(rng, level.sizes)[0];
    const size = shuffle(rng, level.teeth)[0];
    const margin = radius({ teeth: size });
    const driver: Cog = {
      row: margin + Math.floor(rng() * (rows - 2 * margin)),
      col: margin + Math.floor(rng() * (cols - 2 * margin)),
      teeth: size,
    };

    const chain: Cog[] = [driver];
    for (let step = 0; step <= level.chain; step++) {
      const added = nextCog(rng, rows, cols, chain, level.teeth);
      if (!added) return null;
      chain.push(added);
    }
    const target = chain[chain.length - 1];
    const planted = chain.slice(1, -1);

    const stock = new Map<Cog["teeth"], number>();
    const stockUp = (teeth: Cog["teeth"]) =>
      stock.set(teeth, (stock.get(teeth) ?? 0) + 1);
    planted.forEach(({ teeth }) => stockUp(teeth));
    for (let i = 0; i < level.decoys; i++) {
      const open = level.teeth.filter(
        (teeth) => (stock.get(teeth) ?? 0) < MAX_STOCK,
      );
      if (open.length) stockUp(shuffle(rng, open)[0]);
    }

    const board: Board = {
      rows,
      cols,
      targetClockwise: (planted.length + 1) % 2 === 0,
      driver,
      target,
      bolts: [],
      inventory: TEETH.filter((teeth) => stock.has(teeth)).map((teeth) => ({
        teeth,
        count: stock.get(teeth)!,
      })),
    };

    for (;;) {
      const found = solve(board, 2);
      if (found.length === 0) return null;
      if (found.length === 1) {
        const bolts = [...board.bolts].sort(
          (a, b) => a.row - b.row || a.col - b.col,
        );
        return {
          content: { ...board, bolts, solution: found[0] },
          difficulty,
        };
      }
      if (board.bolts.length >= level.maxBolts) return null;
      const rival =
        found.find((placement) => !samePlacement(placement, planted)) ??
        found[0];
      const bolt = shuffle(rng, rival)
        .map(({ row, col }) => ({ row, col }))
        .find(
          (peg) =>
            !collisions({ ...board, bolts: [...board.bolts, peg] }, planted)
              .length,
        );
      if (!bolt) return null;
      board.bolts = [...board.bolts, bolt];
    }
  });
}

/** Each version pins one generator. Never edit an entry: add a new version instead. */
export const gearTrainGenerators: GeneratorVersions<Content> = {
  1: generateV1,
};
