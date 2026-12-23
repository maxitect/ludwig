import type { ReactNode } from "react";
import type { z } from "zod";
import type { userSettings } from "@/db/schema";
import type { PuzzleSchemas, WrongPart } from "./registry";
import type { RungProblem } from "./word-ladder/schema";

export type SolverProps<S extends PuzzleSchemas = PuzzleSchemas> = {
  payload: z.infer<S["payloadSchema"]>;
  initialState: z.infer<S["attemptSchema"]> | null;
  onStateChange(state: z.infer<S["attemptSchema"]>): void;
  /** The solver registers a function that returns its current answer, or null while it is incomplete. */
  registerCheck(read: () => z.infer<S["answerSchema"]> | null): void;
  /** True once the chrome has accepted a correct answer. */
  solved?: boolean;
  /** Asks the chrome to check the registered answer now, for types that complete without a Check press. */
  requestCheck?(): void;
  /** Asks the chrome to reset the puzzle, for solvers that draw their own Check and Reset buttons. */
  requestReset?(): void;
  /** The rungs the last Check rejected, for the word ladder. A new array arrives with every wrong Check. */
  rungProblems?: RungProblem[];
  /** The parts the last full Check named as wrong. The chrome clears them on the player's next edit. */
  wrongParts?: WrongPart<S>[];
  /** On a one-screen type (`stageSolveTypes`), what the chrome has to say, for the solver's own feedback line. A new object arrives each time. */
  notice?: { kind: string; text: string } | null;
  /** The signed-in player's saved chess notation, or undefined when signed out. */
  chessNotation?: (typeof userSettings.$inferSelect)["chessNotation"];
  /** True on a step of the Snowed-In Case, so a solver can word its fixed copy for the hotel. */
  trail?: boolean;
  /** The puzzle's slug, so a solver can word its fixed copy for the case the puzzle belongs to. */
  slug?: string;
  /** On a one-screen type that is a trail step, the step's lead-in, for the solver's own feedback line. */
  leadIn?: string;
  /** Checks one cell on the server and records the hint. Null when the player is signed out or the call failed. */
  checkCell?(row: number, col: number, value: string): Promise<boolean | null>;
  /** Reveals one cell's value from the server and records the hint. Null when signed out or the call failed. */
  revealCell?(row: number, col: number): Promise<string | null>;
};

/** The method shorthand keeps the props bivariant, like the module methods in the registry. */
export type SolverComponent<S extends PuzzleSchemas = PuzzleSchemas> = {
  bivarianceHack(props: SolverProps<S>): ReactNode;
}["bivarianceHack"];
