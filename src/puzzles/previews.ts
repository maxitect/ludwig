import type { ReactNode } from "react";
import type { PayloadOf, PuzzleTypeKey } from "./registry";
import { Preview as accusationPreview } from "./accusation/preview";
import { Preview as acrosticPreview } from "./acrostic/preview";
import { Preview as anagramPreview } from "./anagram/preview";
import { Preview as bookCipherPreview } from "./book-cipher/preview";
import { Preview as caesarPreview } from "./caesar/preview";
import { Preview as cctvMazePreview } from "./cctv-maze/preview";
import { Preview as chessProblemPreview } from "./chess-problem/preview";
import { Preview as circle9Preview } from "./circle9/preview";
import { Preview as crosswordPreview } from "./crossword/preview";
import { Preview as detectiveScenePreview } from "./detective-scene/preview";
import { Preview as fillominoPreview } from "./fillomino/preview";
import { Preview as futoshikiPreview } from "./futoshiki/preview";
import { Preview as gearTrainPreview } from "./gear-train/preview";
import { Preview as gearsPreview } from "./gears/preview";
import { Preview as kakuroPreview } from "./kakuro/preview";
import { Preview as keywordPreview } from "./keyword/preview";
import { Preview as knightsKnavesPreview } from "./knights-knaves/preview";
import { Preview as logicGridPreview } from "./logic-grid/preview";
import { Preview as napkinMathsPreview } from "./napkin-maths/preview";
import { Preview as nonogramPreview } from "./nonogram/preview";
import { Preview as norinoriPreview } from "./norinori/preview";
import { Preview as oddOneOutPreview } from "./odd-one-out/preview";
import { Preview as pictogramCipherPreview } from "./pictogram-cipher/preview";
import { Preview as railroadPreview } from "./railroad/preview";
import { Preview as reflectionsPreview } from "./reflections/preview";
import { Preview as reverseChessPreview } from "./reverse-chess/preview";
import { Preview as rotaPreview } from "./rota/preview";
import { Preview as sightlinesPreview } from "./sightlines/preview";
import { Preview as sceneDifferencePreview } from "./scene-difference/preview";
import { Preview as spotDifferencePreview } from "./spot-difference/preview";
import { Preview as starBattlePreview } from "./star-battle/preview";
import { Preview as sudokuPreview } from "./sudoku/preview";
import { Preview as troixPreview } from "./troix/preview";
import { Preview as wordLadderPreview } from "./word-ladder/preview";
import { Preview as wordSearchPreview } from "./word-search/preview";
import { Preview as wordWheelPreview } from "./word-wheel/preview";

/** `large` asks a preview that is a picture for the size a held sheet and a share card need; one that is drawn ignores it. */
type PreviewComponent<K extends PuzzleTypeKey> = (props: {
  payload: PayloadOf<K>;
  large?: boolean;
}) => ReactNode;

/** Server previews by type key. Typed so a registered type without a preview fails typecheck. */
export const previews = {
  accusation: accusationPreview,
  acrostic: acrosticPreview,
  anagram: anagramPreview,
  "book-cipher": bookCipherPreview,
  caesar: caesarPreview,
  "cctv-maze": cctvMazePreview,
  "chess-problem": chessProblemPreview,
  circle9: circle9Preview,
  crossword: crosswordPreview,
  "detective-scene": detectiveScenePreview,
  fillomino: fillominoPreview,
  futoshiki: futoshikiPreview,
  "gear-train": gearTrainPreview,
  gears: gearsPreview,
  kakuro: kakuroPreview,
  keyword: keywordPreview,
  "knights-knaves": knightsKnavesPreview,
  "logic-grid": logicGridPreview,
  "napkin-maths": napkinMathsPreview,
  nonogram: nonogramPreview,
  norinori: norinoriPreview,
  "odd-one-out": oddOneOutPreview,
  "pictogram-cipher": pictogramCipherPreview,
  railroad: railroadPreview,
  reflections: reflectionsPreview,
  "reverse-chess": reverseChessPreview,
  rota: rotaPreview,
  sightlines: sightlinesPreview,
  "scene-difference": sceneDifferencePreview,
  "spot-difference": spotDifferencePreview,
  "star-battle": starBattlePreview,
  sudoku: sudokuPreview,
  troix: troixPreview,
  "word-ladder": wordLadderPreview,
  "word-search": wordSearchPreview,
  "word-wheel": wordWheelPreview,
} satisfies { [K in PuzzleTypeKey]: PreviewComponent<K> };
