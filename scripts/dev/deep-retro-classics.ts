import { certify, budget, brokenRule } from "../../src/puzzles/reverse-chess/deep-retro";
import { retroKey } from "../../src/puzzles/reverse-chess/engine";
import { CLASSICS } from "../../src/puzzles/reverse-chess/fixtures/deep-retro-classics";

/**
 * T328. Runs the certificate over published last-move problems.
 *   tsx scripts/dev/deep-retro-classics.ts [maxDepth] [budget]
 */
const maxDepth = Number(process.argv[2] ?? 3);

for (const { no, fen, published } of CLASSICS) {
  const started = performance.now();
  const certificate = certify(fen, maxDepth, budget(Number(process.argv[3] ?? 20_000)));
  const ms = Math.round(performance.now() - started);
  const rules: Record<string, number> = {};
  for (const { rule, depth } of certificate.removed) {
    const label = depth ? `${rule} k=${depth}` : rule;
    rules[label] = (rules[label] ?? 0) + 1;
  }
  const survivors = certificate.survivors.map(({ retro }) => retroKey(retro));
  console.log(
    JSON.stringify({
      no,
      published,
      publishedSurvives: survivors.includes(published),
      diagramHolds: brokenRule(fen) ?? "yes",
      candidates: certificate.candidates,
      survivors: survivors.length,
      which: survivors.length <= 8 ? survivors : undefined,
      rules,
      cutShort: certificate.cutShort,
      ms,
    }),
  );
}
