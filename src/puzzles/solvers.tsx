"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { SolverProps } from "./solver-types";

type SolverModule = { Solver: ComponentType<SolverProps> };

/** Each solver is its own chunk, so a solve page ships only the solver it renders. */
const lazy = (load: () => Promise<SolverModule>) =>
  dynamic(() => load().then((module) => module.Solver));

/** Client solvers by type key. Only the solve chrome imports this; the registry and scripts must never reach it. */
export const solvers: Readonly<Record<string, ComponentType<SolverProps>>> = {
  __fixture: lazy(() => import("./__fixture/solver")),
  accusation: lazy(() => import("./accusation/solver")),
  acrostic: lazy(() => import("./acrostic/solver")),
  anagram: lazy(() => import("./anagram/solver")),
  "book-cipher": lazy(() => import("./book-cipher/solver")),
  caesar: lazy(() => import("./caesar/solver")),
  "cctv-maze": lazy(() => import("./cctv-maze/solver")),
  "chess-problem": lazy(() => import("./chess-problem/solver")),
  circle9: lazy(() => import("./circle9/solver")),
  crossword: lazy(() => import("./crossword/solver")),
  "detective-scene": lazy(() => import("./detective-scene/solver")),
  fillomino: lazy(() => import("./fillomino/solver")),
  futoshiki: lazy(() => import("./futoshiki/solver")),
  "gear-train": lazy(() => import("./gear-train/solver")),
  gears: lazy(() => import("./gears/solver")),
  kakuro: lazy(() => import("./kakuro/solver")),
  keyword: lazy(() => import("./keyword/solver")),
  "knights-knaves": lazy(() => import("./knights-knaves/solver")),
  "logic-grid": lazy(() => import("./logic-grid/solver")),
  "napkin-maths": lazy(() => import("./napkin-maths/solver")),
  nonogram: lazy(() => import("./nonogram/solver")),
  norinori: lazy(() => import("./norinori/solver")),
  "odd-one-out": lazy(() => import("./odd-one-out/solver")),
  "pictogram-cipher": lazy(() => import("./pictogram-cipher/solver")),
  railroad: lazy(() => import("./railroad/solver")),
  reflections: lazy(() => import("./reflections/solver")),
  "reverse-chess": lazy(() => import("./reverse-chess/solver")),
  rota: lazy(() => import("./rota/solver")),
  sightlines: lazy(() => import("./sightlines/solver")),
  "scene-difference": lazy(() => import("./scene-difference/solver")),
  "spot-difference": lazy(() => import("./spot-difference/solver")),
  "star-battle": lazy(() => import("./star-battle/solver")),
  sudoku: lazy(() => import("./sudoku/solver")),
  troix: lazy(() => import("./troix/solver")),
  "word-ladder": lazy(() => import("./word-ladder/solver")),
  "word-search": lazy(() => import("./word-search/solver")),
  "word-wheel": lazy(() => import("./word-wheel/solver")),
};

export function getSolver(typeKey: string) {
  return Object.hasOwn(solvers, typeKey) ? solvers[typeKey] : null;
}

/** Types whose solver draws its own touch Check and Reset buttons through `requestCheck` and `requestReset`. */
export const ownsTouchControls = new Set(["reverse-chess", "chess-problem"]);

/** Types whose pad carries the solver's own buttons, Reset among them, so solve mode shows no Check and Reset row above it. */
export const ownsSlotControls = new Set(["word-wheel"]);

/** Types whose solver draws its own button to check the answer, so the chrome shows only Reset. */
export const ownsCheckButton = new Set(["accusation"]);
