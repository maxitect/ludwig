import { budget, certify } from "../../src/puzzles/reverse-chess/deep-retro";
import { retroKey } from "../../src/puzzles/reverse-chess/engine";
import { CLASSICS } from "../../src/puzzles/reverse-chess/fixtures/deep-retro-classics";
import { lockedCage } from "../../src/puzzles/reverse-chess/locked-cage";
import { placementOf } from "../../src/puzzles/reverse-chess/retro-board";

/**
 * T336. Which wrong candidates the locked-cage rule removes from the published problems the other rules cannot settle.
 *   tsx scripts/dev/deep-retro-cage.ts [states per choice] [numbers...]
 */
const [states = "20000", ...only] = process.argv.slice(2);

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
