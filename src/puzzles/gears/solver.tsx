"use client";

import { Minus, Plus } from "lucide-react";
import { useMotionValue } from "motion/react";
import { useContext, useEffect, useId, useMemo, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { hasLocalSolve } from "@/utils/local-progress";
import { useHydrated } from "@/utils/use-hydrated";
import type { SolverProps } from "../solver-types";
import { GearBoard } from "./board";
import { coachLine, positionKey } from "./coach";
import { useCrank } from "./crank";
import { markerOf } from "./dance";
import { applySwaps, lcmTeeth, seeingCount } from "./engine";
import { PanelSection } from "../_shared/panel-section";
import { BoardCell, PanelCell, SolveLayout } from "../_shared/solve-layout";
import { usePanelLayout } from "../_shared/use-panel-layout";
import { Scrubber } from "./scrubber";
import type * as schema from "./schema";
import { SolvedGearsBefore } from "./solved-before";
import {
  StateTable,
  StateTableToggle,
  useStateTableToggle,
} from "./state-table";
import { SwapPanel } from "./swap-panel";
import { pickGear, undoSwapOf } from "./swaps";
import { isWheelTrain, wordingFor } from "./wording";

/** Gone for good once any gear puzzle has been solved on this device. Holds room for its longest line, so + stays put. */
function Coach({ line }: { line: string }) {
  const [solvedHere] = useState(() => hasLocalSolve("gears"));
  if (solvedHere) return null;
  return (
    <p data-testid="gear-coach" className="min-h-15 max-w-xl border-l-4 border-primary pl-3 text-sm">
      {line}
    </p>
  );
}

/** The crank, the dance scrubber and the accuse flow are live. */
export function Solver({
  payload,
  initialState,
  onStateChange,
  registerCheck,
  requestCheck,
  solved,
  slug,
  trail,
}: SolverProps<typeof schema>) {
  const wording = wordingFor(slug);
  const cranks = lcmTeeth(payload.gears);
  const driver = payload.gears.find((gear) => gear.isDriver);
  if (!driver) throw new Error("gear puzzle has no driver");
  const [state, setState] = useState({
    crank: initialState?.crank ?? 0,
    convergence: initialState?.convergence ?? 1,
    accusedGearId: initialState?.accusedGearId ?? null,
    swaps: initialState?.swaps ?? [],
  });
  const { crank, convergence, accusedGearId, swaps } = state;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const diagram = useMemo(() => applySwaps(payload, swaps), [payload, swaps]);
  const adjustable = payload.maxAdjustments > 0;
  const [picked, setPicked] = useState(accusedGearId);
  const [accusations, setAccusations] = useState(0);
  const table = useStateTableToggle();
  const accuseHint = useId();
  const solvedBefore = useContext(SolvedGearsBefore);
  const position = useMotionValue(markerOf(convergence));
  const [atConvergence, setAtConvergence] = useState(true);
  const [visited, setVisited] = useState<ReadonlySet<string>>(new Set());
  const here = positionKey(convergence, crank);
  if (atConvergence && !visited.has(here)) setVisited(new Set(visited).add(here));
  // Stays off the puzzles whose words belong to a case, and Fix the Diagram, whose first step is a swap.
  const coachable =
    useHydrated() &&
    !adjustable &&
    !trail &&
    !isWheelTrain(slug) &&
    !solvedBefore &&
    !solved;

  function update(next: Partial<typeof state>) {
    const merged = { ...state, ...next };
    setState(merged);
    onStateChange(merged);
  }

  const labelOf = (id: string) =>
    payload.gears.find((gear) => gear.id === id)!.label;

  function pick(gearId: string) {
    if (solved) return;
    const result = pickGear(
      swaps,
      selectedId,
      gearId,
      payload.maxAdjustments,
      labelOf,
    );
    setSelectedId(result.selectedId);
    setNotice(result.notice);
    if (result.swaps !== swaps) update({ swaps: result.swaps });
  }

  function undo(gearId: string) {
    if (solved) return;
    setSelectedId(null);
    setNotice(null);
    update({ swaps: undoSwapOf(swaps, gearId) });
  }

  useEffect(() => {
    registerCheck(() =>
      accusedGearId
        ? {
            crank,
            convergence,
            accusedGearId,
            swaps,
          }
        : null,
    );
  }, [registerCheck, crank, convergence, accusedGearId, swaps]);

  useEffect(() => {
    if (accusations > 0) requestCheck?.();
  }, [accusations, requestCheck]);

  function settle(next: number | null) {
    setAtConvergence(next !== null);
    if (next !== null && next !== convergence) update({ convergence: next });
  }

  const setCrank = (next: number) => update({ crank: next });
  const turn = (by: number) => setCrank((crank + by + cranks) % cranks);
  const crankProps = useCrank({
    driver,
    slotCount: payload.slotCount,
    cranks,
    crank,
    onChange: setCrank,
  });
  const seeing = seeingCount(diagram, crank, convergence);
  const offConvergence = !solved && !atConvergence;

  const solvedHidden = "panel:group-data-[solved]/solve:hidden";
  const panel = usePanelLayout();
  const stateTable = table.shown && (
    <StateTable
      id={table.tableId}
      diagram={diagram}
      crank={crank}
      convergence={convergence}
      wording={wording}
    />
  );
  return (
    <SolveLayout className="flex flex-col gap-4">
      <PanelCell part="head">
        {adjustable && (
          <PanelSection
            title="The brief"
            name="gears-sections"
            defaultOpen
            className={solvedHidden}
          >
            <blockquote className="border-l-4 border-border pl-4">
              &ldquo;100% solvable if we adjust a couple of the starting
              positions.&rdquo;
              <p className="mt-1 text-sm">
                This diagram as printed has no solution. Swap up to{" "}
                {payload.maxAdjustments} {payload.maxAdjustments === 1 ? "pair" : "pairs"} of starting
                places to fix it, then find the crank, the convergence and the
                killer.
              </p>
            </blockquote>
          </PanelSection>
        )}
      </PanelCell>
      <BoardCell className={cn(table.shown && "panel:hidden")}>
        <GearBoard
          diagram={diagram}
          crank={crank}
          convergence={convergence}
          atConvergence={atConvergence}
          position={position}
          crankProps={crankProps}
          adjustments={
            adjustable ? { swaps, selectedId, onPick: pick } : undefined
          }
        />
      </BoardCell>
      {panel && stateTable && <BoardCell>{stateTable}</BoardCell>}
      <PanelCell keepSolved className="flex flex-col gap-4 panel:gap-3 panel:flex panel:h-full panel:flex-col">
      <Scrubber position={position} onSettle={settle} wording={wording} />
      <p
        aria-live="polite"
        data-testid="convergence-status"
        className="min-h-6"
      >
        {atConvergence ? (
          <span>
            Convergence {convergence}:{" "}
            <output data-testid="seeing-count" className="font-bold">
              {seeing}
            </output>{" "}
            {wording.seeing(seeing)}
          </span>
        ) : null}
      </p>
      {coachable && <Coach line={coachLine(visited, convergence, cranks)} />}
      <div className={cn("flex flex-col", solvedHidden)}>
      <StateTableToggle
        shown={table.shown}
        onToggle={table.toggle}
        tableId={table.tableId}
      />
      </div>
      {!panel && stateTable}
      {adjustable && (
        <PanelSection
          title="Adjust the diagram"
          name="gears-sections"
          scroll
          className={solvedHidden}
        >
          <SwapPanel
            gears={payload.gears}
            swaps={swaps}
            max={payload.maxAdjustments}
            selectedId={selectedId}
            notice={notice}
            onPick={pick}
            onUndo={undo}
          />
        </PanelSection>
      )}
      <div className={cn("flex flex-col gap-4 panel:flex-row panel:flex-wrap panel:items-start panel:gap-3", solvedHidden)}>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="icon"
          aria-label="Crank back one tooth"
          onClick={() => turn(-1)}
        >
          <Minus aria-hidden />
        </Button>
        <span className="min-w-24 text-center">
          Crank <output data-testid="crank">{crank}</output> of {cranks}
        </span>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Crank forward one tooth"
          onClick={() => turn(1)}
        >
          <Plus aria-hidden />
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="secondary"
              className="self-start"
              disabled={solved || !atConvergence}
              aria-describedby={offConvergence ? accuseHint : undefined}
            >
              {wording.name}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{wording.nameTitle}</AlertDialogTitle>
              <AlertDialogDescription>
                Crank {crank}, convergence {convergence}. {wording.nameQuestion}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">{wording.nameLegend}</legend>
              {payload.gears.map((gear) => (
                <label
                  key={gear.id}
                  className="flex cursor-pointer items-center gap-3 border-2 border-border p-3 has-checked:border-primary has-focus-visible:outline-3 has-focus-visible:outline-solid has-focus-visible:outline-ring"
                >
                  <input
                    type="radio"
                    name="killer-gear"
                    value={gear.id}
                    checked={picked === gear.id}
                    onChange={() => setPicked(gear.id)}
                    className="size-4 shrink-0 appearance-none border-2 border-border checked:border-primary checked:bg-primary"
                  />
                  {wording.gear} {gear.label}, {gear.teeth} teeth
                </label>
              ))}
            </fieldset>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={picked === null}
                onClick={() => {
                  update({ accusedGearId: picked });
                  setAccusations((n) => n + 1);
                }}
              >
                {wording.name}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {offConvergence && (
          <p id={accuseHint} className="text-sm">
            Move the scrubber onto a convergence marker {wording.toName}.
          </p>
        )}
      </div>
      </div>
      </PanelCell>
    </SolveLayout>
  );
}
