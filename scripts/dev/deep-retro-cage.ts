import { Chess } from "chess.js";
import { budget, certify } from "../../src/puzzles/reverse-chess/deep-retro";
import { retroKey } from "../../src/puzzles/reverse-chess/engine";
import { CLASSICS } from "../../src/puzzles/reverse-chess/fixtures/deep-retro-classics";
import { lichessGames } from "../../src/puzzles/reverse-chess/fixtures/games";
import { lockedCage } from "../../src/puzzles/reverse-chess/locked-cage";
import { placementOf } from "../../src/puzzles/reverse-chess/retro-board";

/**
 * T336. Which wrong candidates the locked-cage rule removes from the published problems the other rules cannot settle.
 *   tsx scripts/dev/deep-retro-cage.ts [states per choice] [numbers...]
 * Or runs the whole rule on the true positions of the committed games, every nth ply, for at most so many minutes.
 *   tsx scripts/dev/deep-retro-cage.ts sound <every> <states per choice> <minutes>
 */
const [states = "20000", ...only] = process.argv.slice(2);

function sound(every: number, budget_: number, minutes: number) {
  const until = Date.now() + minutes * 60_000;
  const tally = { games: 0, positions: 0, rejected: [] as string[] };
  for (const game of lichessGames()) {
    if (Date.now() > until) break;
    const chess = new Chess();
    tally.games += 1;
    game.forEach((lan, ply) => {
      chess.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] });
      if ((ply + tally.games) % every) return;
      tally.positions += 1;
      if (lockedCage(chess.fen(), budget_).locked) tally.rejected.push(chess.fen());
    });
  }
  console.log(JSON.stringify(tally));
}

if (states === "sound") {
  const [every, choice, minutes] = only.map(Number);
  sound(every, choice, minutes);
  process.exit(0);
}

for (const { no, fen, published } of CLASSICS) {
  if (only.length && !only.includes(String(no))) continue;
  const started = performance.now();
  const { survivors } = certify(fen, 2, budget(20_000));
  if (survivors.length < 2) continue;
  const left: string[] = [];
  const locked: { retro: string; kept: string; states?: number }[] = [];
  for (const { retro, prior } of survivors) {
    const verdict = lockedCage(prior, Number(states));
    if (verdict.locked) {
      locked.push({ retro: retroKey(retro), kept: placementOf(verdict.kept!), states: verdict.states });
    } else left.push(retroKey(retro));
  }
  console.log(
    JSON.stringify({
      no,
      published,
      position: lockedCage(fen, Number(states)).locked ? "LOCKED" : "not shown locked",
      before: survivors.length,
      left,
      locked,
      ms: Math.round(performance.now() - started),
    }),
  );
}
