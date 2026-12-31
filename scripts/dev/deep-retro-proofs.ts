import { readFileSync, writeFileSync } from "node:fs";
import {
  brokenRule,
  cageAccount,
  pawnAccount,
  parseBoard,
  promotionAccount,
  type RuleName,
} from "../../src/puzzles/reverse-chess/deep-retro";
import {
  enumerateRetroSteps,
  stepRetro,
  type Retro,
} from "../../src/puzzles/reverse-chess/engine";

/**
 * T328. Picks twenty kept positions from the yield files and writes each with its certificate as a proof in words,
 * and the fixture the tests read.
 *   tsx scripts/dev/deep-retro-proofs.ts <out.md> <out.json> <kept.jsonl>...
 */
type Kept = {
  source: string;
  fen: string;
  answer: string;
  survivor: string;
  candidates: number;
  depth: number;
  deepest: RuleName;
  removed: { retro: string; prior: string; rule: RuleName; depth: number }[];
  moves: string;
};

const NAMES: Record<string, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};
const COLOURS = ["White", "Black"] as const;
const square = (s: number) => `${"abcdefgh"[s & 7]}${(s >> 3) + 1}`;
const plural = (n: number, word: string) =>
  `${n} ${word}${n === 1 ? "" : "s"}`;
const list = (items: string[], joiner = "and") =>
  items.length < 2
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} ${joiner} ${items.at(-1)}`;

const pieceAt = (fen: string, at: string) => {
  const board = parseBoard(fen);
  const unit = board.units.find((u) => square(u.square) === at);
  return unit ? NAMES[unit.kind] : "piece";
};

/** Why `fen` cannot have arisen, by the first single-position rule it breaks. */
function why(fen: string) {
  const rule = brokenRule(fen);
  if (rule === "castling") {
    return "the position keeps a castling right whose king or rook is not at home.";
  }
  if (rule === "pawn-captures") {
    const bad = pawnAccount(fen).find(
      (a) => a.count > 8 || a.needed > a.missing,
    )!;
    const who = COLOURS[bad.side];
    const them = COLOURS[1 - bad.side];
    if (bad.count > 8) return `${who} would have ${bad.count} pawns.`;
    if (bad.needed >= 1000) {
      return `${who}'s pawns cannot all have come from different files: no set of start files reaches where they stand.`;
    }
    const takers = bad.pawns
      .filter((p) => p.captures)
      .map(
        (p) =>
          `${square(p.square)} (from the ${"abcdefgh"[p.from]}-file, ${p.captures})`,
      );
    return `${who}'s pawns would need at least ${plural(bad.needed, "capture")} (${list(takers)}), but ${them} has lost ${bad.missing ? `only ${plural(bad.missing, "piece")}` : "none"}.`;
  }
  if (rule === "cage") {
    const sides = cageAccount(fen);
    const bad =
      sides.find((a) => !a.kingFree) ??
      sides.find((a) => a.count + a.promoted > 8) ??
      sides.find((a) => a.needed > a.budget)!;
    const who = COLOURS[bad.side];
    const them = COLOURS[1 - bad.side];
    if (!bad.kingFree) {
      return `the ${who} king could never have reached its square: unmoved pieces, and unmoved ${them} pawns giving check, wall it off from home.`;
    }
    if (bad.count + bad.promoted > 8) {
      return `${who} would have ${plural(bad.count, "pawn")} and ${plural(bad.promoted, "promoted piece")}, more than the eight pawns it began with. ${born(fen, bad.side)}`;
    }
    const gone = sides[1 - bad.side].takenAtHome.map(square);
    const home = `${them}'s ${gone.length > 1 ? "pieces" : "piece"} from ${list(gone)} never left (unmoved pieces shut ${gone.length > 1 ? "them" : "it"} in) and ${gone.length > 1 ? "are" : "is"} not there, so ${gone.length > 1 ? "they were" : "it was"} taken at home, where no ${who} pawn could reach`;
    if (bad.budget < 0) {
      return `${home}. That is ${plural(gone.length, "piece")}, but ${them} has lost only ${bad.missing}.`;
    }
    return `${who}'s pawns would need at least ${bad.needed >= 1000 ? "more captures than can be made" : plural(bad.needed, "capture")}, but only ${bad.budget} of the ${bad.missing} pieces ${them} has lost can have fallen to a pawn: ${home}.`;
  }
  const bad = promotionAccount(fen).find(
    (a) => !a.kingFree || a.needed > a.budget,
  )!;
  const them = COLOURS[1 - bad.side];
  const room =
    bad.budget > 0
      ? `only ${plural(bad.budget, "piece")} of ${them}'s can have fallen to them`
      : `${them} has lost nothing they could have taken`;
  const cost =
    bad.needed >= 1000
      ? "No pawn has a road to a promotion square from which that piece could have reached where it stands."
      : `${COLOURS[bad.side]}'s pawns, promotions included, then need at least ${plural(bad.needed, "capture")}, but ${room}.`;
  return `${born(fen, bad.side)} ${cost}`;
}

const ORIGINALS: Record<string, number> = { q: 1, r: 2, b: 2, n: 2 };

/** Which of a side's pieces must be promoted pawns, and why the reader can see it. */
function born(fen: string, side: number) {
  const units = parseBoard(fen).units.filter((u) => u.side === side);
  const promoted = promotionAccount(fen)[side].promoted;
  if (!promoted.length) {
    const shut = cageAccount(fen)[side].shut.map(square);
    return `The originals from ${list(shut)} never left, being shut in by unmoved pieces, so a piece of their kind standing elsewhere is not one of them.`;
  }
  return promoted
    .map((p) => {
      const of = units.filter((u) => u.kind === p.kind).length;
      const what =
        of > ORIGINALS[p.kind]
          ? `${COLOURS[side]} would have ${of} ${NAMES[p.kind]}s, so one is a promoted pawn`
          : `The ${COLOURS[side]} ${NAMES[p.kind]} on ${square(p.square)} cannot be an original one (those are shut in, or on the other square colour), so it is a promoted pawn`;
      const how =
        p.captures >= 1000
          ? ""
          : ` (at best from the ${"abcdefgh"[p.from]}-file, with ${plural(p.captures, "capture")})`;
      return `${what}${how}.`;
    })
    .join(" ");
}

/** What each piece of the side that moved into `fen` runs into when its last move is taken back. */
function noWayBack(fen: string) {
  const board = parseBoard(fen);
  const mover = board.turn === 0 ? 1 : 0;
  const free: string[] = [];
  const reasons = new Map<string, string[]>();
  for (const unit of board.units.filter((u) => u.side === mover)) {
    const to = square(unit.square);
    const found = new Set<string>();
    for (let s = 0; s < 64; s++) {
      for (const uncapture of [undefined, "q", "r", "b", "n", "p"] as const) {
        for (const unpromote of [undefined, true]) {
          const retro = {
            from: square(s),
            to,
            uncapture,
            unpromote,
          } as Retro;
          const result = stepRetro(fen, retro, true);
          if (result.ok) return null;
          if (result.reason === "non_moving_side_in_check") {
            found.add("check");
          } else if (result.reason === "implausible_material") {
            found.add("material");
          }
        }
      }
    }
    const name = `${NAMES[unit.kind]} on ${to}`;
    if (!found.size) free.push(name);
    else {
      const text = [...found]
        .map((r) =>
          r === "check"
            ? `the ${COLOURS[1 - mover]} king would already have stood in check, with ${COLOURS[mover]} to move`
            : "the material would be impossible",
        )
        .join(", or else ");
      reasons.set(text, [...(reasons.get(text) ?? []), name]);
    }
  }
  return [
    ...[...reasons].map(
      ([text, pieces]) =>
        `for the ${list(pieces)}, every square to come from means ${text}`,
    ),
    ...(free.length
      ? [`the ${list(free)} ${free.length > 1 ? "have" : "has"} no square to have come from`]
      : []),
  ].join("; ");
}

const describe = (fen: string, key: string) => {
  const [from, to, uncapture, unpromote, special] = key.split(":");
  const piece = unpromote ? "pawn" : pieceAt(fen, to);
  if (special === "en_passant") return `pawn ${from}x${to} en passant`;
  if (special === "castle") return `castling, king ${from} to ${to}`;
  const became = unpromote ? `, becoming a ${pieceAt(fen, to)}` : "";
  return `${piece} ${from} to ${to}${uncapture ? ` taking a ${NAMES[uncapture]}` : ""}${became}`;
};

const keyOf = (r: Retro) =>
  [r.from, r.to, r.uncapture ?? "", r.unpromote ? "u" : "", r.special ?? ""].join(":");

/** Candidates that fall for the same reason are told together. */
function grouped(fen: string, items: { key: string; reason: string }[]) {
  const groups = new Map<string, string[]>();
  for (const { key, reason } of items) {
    groups.set(reason, [...(groups.get(reason) ?? []), describe(fen, key)]);
  }
  return [...groups];
}

/** The proof that nothing `depth` moves long leads into `fen`. */
function dead(fen: string, depth: number, indent: string): string[] {
  const mover = COLOURS[parseBoard(fen).turn === 0 ? 1 : 0];
  const steps = [...enumerateRetroSteps(fen, undefined, true)];
  if (!steps.length) {
    return [`${indent}- ${mover} has no move to take back: ${noWayBack(fen)}.`];
  }
  const lines = [`${indent}- Each move ${mover} might have made last fails:`];
  const flat: { key: string; reason: string }[] = [];
  for (const { retro, prior } of steps) {
    if (brokenRule(prior)) {
      flat.push({ key: keyOf(retro), reason: why(prior) });
    }
  }
  for (const [reason, moves] of grouped(fen, flat)) {
    lines.push(`${indent}  - ${list(moves)}: before it, ${reason}`);
  }
  for (const { retro, prior } of steps) {
    if (brokenRule(prior)) continue;
    lines.push(`${indent}  - ${describe(fen, keyOf(retro))}: before it,`);
    lines.push(...dead(prior, depth - 1, `${indent}    `));
  }
  return lines;
}

const diagram = (fen: string) => {
  const rows = fen.split(" ")[0].split("/");
  return [
    "```",
    ...rows.map(
      (row, i) =>
        `${8 - i}  ${row.replace(/\d/g, (n) => ".".repeat(Number(n))).split("").join(" ")}`,
    ),
    "   a b c d e f g h",
    "```",
  ].join("\n");
};

const [outMd, outJson, ...files] = process.argv.slice(2);
if (!files.length) throw new Error("usage: deep-retro-proofs.ts <out.md> <out.json> <kept.jsonl>...");

const all: Kept[] = files.flatMap((file) =>
  readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line)),
);

const rank = ["castling", "pawn-captures", "cage", "promotion", "no-earlier-move"];
const difficulty = (kept: Kept) => {
  const deep = kept.removed.filter((r) => rank.indexOf(r.rule) === rank.indexOf(kept.deepest)).length;
  return 10 * rank.indexOf(kept.deepest) + 10 * kept.depth + Math.min(9, deep);
};

/** Twenty, spread over the rule and depth that finish the proof, and over the sources; shortest proofs first. */
const buckets = new Map<string, Kept[]>();
for (const kept of all) {
  const key = `${kept.deepest}|${kept.depth}|${kept.source}`;
  buckets.set(key, [...(buckets.get(key) ?? []), kept]);
}
for (const bucket of buckets.values()) {
  bucket.sort((a, b) => a.removed.length - b.removed.length || a.fen.localeCompare(b.fen));
}
const chosen: Kept[] = [];
const structures = new Set<string>();
for (let round = 0; chosen.length < 20 && round < 200; round++) {
  for (const key of [...buckets.keys()].sort()) {
    const kept = buckets.get(key)![round];
    const structure = kept && `${key}|${kept.survivor}`;
    if (!kept || structures.has(structure) || chosen.length >= 20) continue;
    structures.add(structure);
    chosen.push(kept);
  }
}
chosen.sort((a, b) => difficulty(a) - difficulty(b) || a.fen.localeCompare(b.fen));

const text = chosen.map((kept, index) => {
  const toMove = COLOURS[parseBoard(kept.fen).turn];
  const mover = COLOURS[1 - parseBoard(kept.fen).turn];
  const shallow = kept.removed
    .filter((r) => r.rule !== "no-earlier-move")
    .map((r) => ({ key: r.retro, reason: why(r.prior) }));
  const lines = [
    `### ${index + 1}. ${toMove} to move (${kept.source}, score ${difficulty(kept)})`,
    "",
    `\`${kept.fen}\``,
    "",
    diagram(kept.fen),
    "",
    `**Answer:** ${mover} has just played ${describe(kept.fen, kept.survivor)} (${kept.answer}). The local rules allow ${kept.candidates} last moves; the certificate removes ${kept.removed.length}. Deepest rule: ${kept.deepest}${kept.depth ? `, ${kept.depth} back` : ""}.`,
    "",
    ...grouped(kept.fen, shallow).map(
      ([reason, moves]) => `- Not ${list(moves, "or")}: before it, ${reason}`,
    ),
  ];
  for (const removal of kept.removed.filter((r) => r.rule === "no-earlier-move")) {
    lines.push(`- Not ${describe(kept.fen, removal.retro)}: before it,`);
    lines.push(...dead(removal.prior, removal.depth, "  "));
  }
  return lines.join("\n");
});

writeFileSync(outMd, `${text.join("\n\n")}\n`);
writeFileSync(
  outJson,
  `${JSON.stringify(
    chosen.map(({ source, fen, survivor, depth, deepest, moves }) => ({
      source,
      fen,
      survivor,
      depth,
      deepest,
      moves,
    })),
    null,
    1,
  )}\n`,
);
console.log(
  JSON.stringify({
    read: all.length,
    buckets: Object.fromEntries([...buckets].map(([k, v]) => [k, v.length])),
    chosen: chosen.length,
    lines: text.join("\n").split("\n").length,
  }),
);
