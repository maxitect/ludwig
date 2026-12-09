import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import type { z } from "zod";
import type { db } from "@/db";
import type { puzzleTypes } from "@/db/schema";
import type { contentMetaSchema } from "@/lib/data/puzzle-upsert";
import { accusationModule } from "./accusation/module";
import { acrosticModule } from "./acrostic/module";
import { anagramModule } from "./anagram/module";
import { bookCipherModule } from "./book-cipher/module";
import { caesarModule } from "./caesar/module";
import { cctvMazeModule } from "./cctv-maze/module";
import { chessProblemModule } from "./chess-problem/module";
import { circle9Module } from "./circle9/module";
import { crosswordModule } from "./crossword/module";
import { detectiveSceneModule } from "./detective-scene/module";
import { fillominoModule } from "./fillomino/module";
import { futoshikiModule } from "./futoshiki/module";
import { gearTrainModule } from "./gear-train/module";
import { gearsModule } from "./gears/module";
import { kakuroModule } from "./kakuro/module";
import { keywordModule } from "./keyword/module";
import { knightsKnavesModule } from "./knights-knaves/module";
import { logicGridModule } from "./logic-grid/module";
import { napkinMathsModule } from "./napkin-maths/module";
import { nonogramModule } from "./nonogram/module";
import { norinoriModule } from "./norinori/module";
import { oddOneOutModule } from "./odd-one-out/module";
import { pictogramCipherModule } from "./pictogram-cipher/module";
import { railroadModule } from "./railroad/module";
import { reflectionsModule } from "./reflections/module";
import { reverseChessModule } from "./reverse-chess/module";
import { rotaModule } from "./rota/module";
import { sightlinesModule } from "./sightlines/module";
import { sceneDifferenceModule } from "./scene-difference/module";
import { spotDifferenceModule } from "./spot-difference/module";
import { starBattleModule } from "./star-battle/module";
import { sudokuModule } from "./sudoku/module";
import { troixModule } from "./troix/module";
import { wordLadderModule } from "./word-ladder/module";
import { wordSearchModule } from "./word-search/module";
import { wordWheelModule } from "./word-wheel/module";

export type Tx = Parameters<Parameters<(typeof db)["transaction"]>[0]>[0];

/** A content file's volume (slug) and position in it. */
export type ContentPlacement = Pick<
  z.infer<typeof contentMetaSchema>,
  "volume" | "volumePosition"
>;

/** What `puzzles:verify` hands a `verify` hook besides the content. */
export type VerifyAuthoring = {
  reviewNote?: string;
  workings?: string;
  /** Where the file puts its own puzzle, and a way to find any other content file's, for content that points at other puzzles. */
  placement?: ContentPlacement;
  find?(typeKey: string, slug: string): ContentPlacement | undefined;
};

export type PuzzleSchemas = {
  payloadSchema: z.ZodType;
  answerSchema: z.ZodType;
  contentSchema: z.ZodType;
  attemptSchema: z.ZodType;
  /** Present when a failed check names the parts that are wrong. */
  wrongPartSchema?: z.ZodType;
};

/** One part a failed check names as wrong, derived from the type's own `wrongPartSchema`. */
export type WrongPart<S extends PuzzleSchemas = PuzzleSchemas> = z.infer<
  NonNullable<S["wrongPartSchema"]>
>;

/** Method signatures keep the parameters bivariant, so one registry can hold modules of different types. */
export type PuzzleTypeModule<
  S extends PuzzleSchemas = PuzzleSchemas,
  TSolution = unknown,
> = {
  schema: S;
  meta: Pick<typeof puzzleTypes.$inferSelect, "key">;
  load(puzzleId: string): Promise<z.infer<S["payloadSchema"]>>;
  loadSolution(puzzleId: string): Promise<TSolution>;
  check(
    payload: z.infer<S["payloadSchema"]>,
    solution: TSolution,
    answer: z.infer<S["answerSchema"]>,
    /** True on a step of the Snowed-In Case, so a checker can word its epilogue for the hotel. */
    trail?: boolean,
  ): { correct: boolean; epilogue?: string | string[]; wrongParts?: WrongPart<S>[] };
  /**
   * Turns a saved attempt into an answer where the two differ in shape; without it the attempt is
   * tried as the answer itself. The result is validated by `answerSchema`. Used to rebuild the epilogue of a solved puzzle.
   */
  answerFromAttempt?(
    attempt: z.infer<S["attemptSchema"]>,
  ): unknown;
  /** Per-cell check for grid types: whether `value` is the solution's value at `(row, col)`. */
  checkCell?(
    payload: z.infer<S["payloadSchema"]>,
    solution: TSolution,
    row: number,
    col: number,
    value: string,
  ): { correct: boolean };
  /** Per-cell reveal for grid types: the one value at `(row, col)`, or null when there is no such cell. */
  revealCell?(solution: TSolution, row: number, col: number): string | null;
  /**
   * Brings the subtype and child rows of a puzzle whose supertype row already exists in line with
   * `content`, in place: upsert on natural keys, delete only rows missing from `content`. Content
   * rows keep their ids and `*_attempt*` tables are never written. Removing a row that attempt
   * data references must fail (FK without cascade), never cascade.
   */
  upsertContent(
    tx: Tx,
    puzzleId: string,
    content: z.infer<S["contentSchema"]>,
  ): Promise<void>;
  /**
   * Opt-in: lets `db:seed` skip a file whose puzzle is already stored. Reads every stored puzzle of
   * the type in one batch, by slug, in the shape of `contentSchema`. The seed compares it with the
   * file in memory, treating undefined as null and arrays of objects as unordered (other arrays keep their
   * order), so a type whose object order carries meaning must put the order in a field. Without it every file is upserted.
   */
  readContent?(
    database: typeof db,
  ): Promise<Map<string, z.infer<S["contentSchema"]>>>;
  /** Brings a file's content into the shape `readContent` returns, where the two differ (defaults). */
  canonicalContent?(
    content: z.infer<S["contentSchema"]>,
  ): z.infer<S["contentSchema"]>;
  /** Replaces the `<type>_attempt*` rows of an attempt with `state`. Runs inside the caller's transaction. */
  replaceAttemptState(
    tx: Tx,
    attemptId: string,
    state: z.infer<S["attemptSchema"]>,
  ): Promise<void>;
  /** The `<type>_attempts` root table: an attempt has saved state exactly when it has a row here. */
  attemptRoot: PgTable & { attemptId: AnyPgColumn };
  /** Reads back what `replaceAttemptState` wrote, or null when the attempt has no saved state. */
  loadAttemptState(
    attemptId: string,
  ): Promise<z.infer<S["attemptSchema"]> | null>;
  /** Deletes the attempt's saved state, so a reset survives a reload. */
  clearAttemptState(attemptId: string): Promise<void>;
  /**
   * The payload `load` serves for `content`, for types whose payload is not simply the content
   * (kakuro derives its clues from the solution). `puzzles:verify` compares it with the stored puzzle.
   */
  payloadFromContent?(content: z.infer<S["contentSchema"]>): unknown;
  /**
   * Throws if the content is not uniquely solvable. `authoring` carries the file's meta notes
   * that are not stored, for types whose uniqueness only a human can judge.
   */
  verify?(
    content: z.infer<S["contentSchema"]>,
    authoring: VerifyAuthoring,
  ): void | Promise<void>;
};

export type PuzzleRegistry = Readonly<Record<string, PuzzleTypeModule>>;

const modules = {
  acrostic: acrosticModule,
  anagram: anagramModule,
  "book-cipher": bookCipherModule,
  caesar: caesarModule,
  "cctv-maze": cctvMazeModule,
  "chess-problem": chessProblemModule,
  circle9: circle9Module,
  crossword: crosswordModule,
  "detective-scene": detectiveSceneModule,
  fillomino: fillominoModule,
  futoshiki: futoshikiModule,
  "gear-train": gearTrainModule,
  gears: gearsModule,
  kakuro: kakuroModule,
  keyword: keywordModule,
  "knights-knaves": knightsKnavesModule,
  "logic-grid": logicGridModule,
  "napkin-maths": napkinMathsModule,
  nonogram: nonogramModule,
  norinori: norinoriModule,
  "odd-one-out": oddOneOutModule,
  "pictogram-cipher": pictogramCipherModule,
  railroad: railroadModule,
  reflections: reflectionsModule,
  "reverse-chess": reverseChessModule,
  rota: rotaModule,
  sightlines: sightlinesModule,
  "scene-difference": sceneDifferenceModule,
  "spot-difference": spotDifferenceModule,
  "star-battle": starBattleModule,
  sudoku: sudokuModule,
  troix: troixModule,
  "word-ladder": wordLadderModule,
  "word-search": wordSearchModule,
  "word-wheel": wordWheelModule,
  /** Last: its facts point at puzzles of other types, which `db:seed` must have written first. */
  accusation: accusationModule,
} as const;

export type PuzzleTypeKey = keyof typeof modules;

/** The payload each registered type renders and solves from. */
export type PayloadOf<K extends PuzzleTypeKey> = z.infer<
  (typeof modules)[K]["schema"]["payloadSchema"]
>;

export const registry: PuzzleRegistry = modules;

export function getPuzzleModule(
  typeKey: string,
  source: PuzzleRegistry = registry,
) {
  const puzzleModule = Object.hasOwn(source, typeKey)
    ? source[typeKey]
    : undefined;
  if (!puzzleModule) throw new Error(`Unknown puzzle type: ${typeKey}`);
  return puzzleModule;
}
