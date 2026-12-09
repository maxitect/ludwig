import { attemptSchema as accusationAttempt } from "./accusation/schema";
import { attemptSchema as acrosticAttempt } from "./acrostic/schema";
import { attemptSchema as anagramAttempt } from "./anagram/schema";
import { attemptSchema as bookCipherAttempt } from "./book-cipher/schema";
import { attemptSchema as caesarAttempt } from "./caesar/schema";
import { attemptSchema as cctvMazeAttempt } from "./cctv-maze/schema";
import { attemptSchema as chessProblemAttempt } from "./chess-problem/schema";
import { attemptSchema as circle9Attempt } from "./circle9/schema";
import { attemptSchema as crosswordAttempt } from "./crossword/schema";
import { attemptSchema as detectiveSceneAttempt } from "./detective-scene/schema";
import { attemptSchema as fillominoAttempt } from "./fillomino/schema";
import { attemptSchema as futoshikiAttempt } from "./futoshiki/schema";
import { attemptSchema as gearTrainAttempt } from "./gear-train/schema";
import { attemptSchema as gearsAttempt } from "./gears/schema";
import { attemptSchema as kakuroAttempt } from "./kakuro/schema";
import { attemptSchema as keywordAttempt } from "./keyword/schema";
import { attemptSchema as knightsKnavesAttempt } from "./knights-knaves/schema";
import { attemptSchema as logicGridAttempt } from "./logic-grid/schema";
import { attemptSchema as napkinMathsAttempt } from "./napkin-maths/schema";
import { attemptSchema as nonogramAttempt } from "./nonogram/schema";
import { attemptSchema as norinoriAttempt } from "./norinori/schema";
import { attemptSchema as oddOneOutAttempt } from "./odd-one-out/schema";
import { attemptSchema as pictogramCipherAttempt } from "./pictogram-cipher/schema";
import { attemptSchema as railroadAttempt } from "./railroad/schema";
import { attemptSchema as reflectionsAttempt } from "./reflections/schema";
import { attemptSchema as reverseChessAttempt } from "./reverse-chess/schema";
import { attemptSchema as rotaAttempt } from "./rota/schema";
import { attemptSchema as sightlinesAttempt } from "./sightlines/schema";
import { attemptSchema as sceneDifferenceAttempt } from "./scene-difference/schema";
import { attemptSchema as spotDifferenceAttempt } from "./spot-difference/schema";
import { attemptSchema as starBattleAttempt } from "./star-battle/schema";
import { attemptSchema as sudokuAttempt } from "./sudoku/schema";
import { attemptSchema as troixAttempt } from "./troix/schema";
import { attemptSchema as wordLadderAttempt } from "./word-ladder/schema";
import { attemptSchema as wordSearchAttempt } from "./word-search/schema";
import { attemptSchema as wordWheelAttempt } from "./word-wheel/schema";

/** Attempt schemas for the types that have a solver, importable from client code (the registry is not). */
const attemptSchemas = {
  accusation: accusationAttempt,
  acrostic: acrosticAttempt,
  anagram: anagramAttempt,
  "book-cipher": bookCipherAttempt,
  caesar: caesarAttempt,
  "cctv-maze": cctvMazeAttempt,
  "chess-problem": chessProblemAttempt,
  circle9: circle9Attempt,
  crossword: crosswordAttempt,
  "detective-scene": detectiveSceneAttempt,
  fillomino: fillominoAttempt,
  futoshiki: futoshikiAttempt,
  "gear-train": gearTrainAttempt,
  gears: gearsAttempt,
  kakuro: kakuroAttempt,
  keyword: keywordAttempt,
  "knights-knaves": knightsKnavesAttempt,
  "logic-grid": logicGridAttempt,
  "napkin-maths": napkinMathsAttempt,
  nonogram: nonogramAttempt,
  norinori: norinoriAttempt,
  "odd-one-out": oddOneOutAttempt,
  "pictogram-cipher": pictogramCipherAttempt,
  railroad: railroadAttempt,
  reflections: reflectionsAttempt,
  "reverse-chess": reverseChessAttempt,
  rota: rotaAttempt,
  sightlines: sightlinesAttempt,
  "scene-difference": sceneDifferenceAttempt,
  "spot-difference": spotDifferenceAttempt,
  "star-battle": starBattleAttempt,
  sudoku: sudokuAttempt,
  troix: troixAttempt,
  "word-ladder": wordLadderAttempt,
  "word-search": wordSearchAttempt,
  "word-wheel": wordWheelAttempt,
} as const;

export function getAttemptSchema(typeKey: string) {
  return Object.hasOwn(attemptSchemas, typeKey)
    ? attemptSchemas[typeKey as keyof typeof attemptSchemas]
    : null;
}
