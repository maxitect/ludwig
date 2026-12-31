import { readFileSync } from "node:fs";
import { budget, certify } from "../../src/puzzles/reverse-chess/deep-retro";
import { retroKey } from "../../src/puzzles/reverse-chess/engine";
import { CLASSICS } from "../../src/puzzles/reverse-chess/fixtures/deep-retro-classics";

/**
 * T328. How many take-backs in a row are forced, one certificate after another, for the written-up positions and
 * the published problems the rules settle.
 *   tsx scripts/dev/deep-retro-chains.ts <kept.json>
 */
const MAX_CHAIN = 6;

function forced(fen: string) {
  const chain: string[] = [];
  let position = fen;
  while (chain.length < MAX_CHAIN) {
    const { survivors } = certify(
      position,
      3,
      budget(20_000),
      chain.length > 0,
    );
    if (survivors.length !== 1) return { chain, then: survivors.length };
    chain.push(retroKey(survivors[0].retro));
    position = survivors[0].prior;
  }
  return { chain, then: 1 };
}

const kept: { fen: string }[] = JSON.parse(readFileSync(process.argv[2], "utf8"));
const lengths: Record<number, number> = {};
for (const [name, fen] of [
  ...kept.map(({ fen }, i) => [`kept ${i + 1}`, fen]),
  ...CLASSICS.map(({ no, fen }) => [`classic ${no}`, fen]),
]) {
  const { chain, then } = forced(fen);
  if (!chain.length) continue;
  lengths[chain.length] = (lengths[chain.length] ?? 0) + 1;
  if (chain.length > 1) console.log(name, fen, chain.join(" "), `then ${then}`);
}
console.log("chain length: positions", JSON.stringify(lengths));
