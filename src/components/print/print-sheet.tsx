"use client";

import type { ComponentProps, ComponentType } from "react";
import { PrintHeader } from "@/components/puzzle/print-header";
import { goPath } from "@/config/go-tags";
import { SITE_URL } from "@/config/site";
import type { SolverProps } from "@/puzzles/solver-types";
import { getSolver } from "@/puzzles/solvers";

const noop = () => {};

type PrintSheetProps = ComponentProps<typeof PrintHeader> & {
  slug: string;
  payload: SolverProps["payload"];
};

export function PrintSheet(props: PrintSheetProps) {
  const Solver = getSolver(props.typeKey);
  return Solver ? <Sheet {...props} Solver={Solver} /> : null;
}

/** One pack puzzle as T273 prints it: as set, with no solver chrome, on its own page. */
function Sheet({
  slug,
  payload,
  Solver,
  ...header
}: PrintSheetProps & { Solver: ComponentType<SolverProps> }) {
  const address = decodeURIComponent(goPath("print", `/puzzles/${header.typeKey}/${slug}`));
  return (
    <section data-print-sheet data-solve-mode className="hidden flex-col gap-3 print:flex">
      <PrintHeader {...header} />
      <div data-print-flow>
        <Solver payload={payload} initialState={null} onStateChange={noop} registerCheck={noop} />
      </div>
      <p data-print-footer>
        Solve and check your answer at {SITE_URL.replace("https://", "")}
        {address}. Unofficial fan site for the BBC drama Ludwig.
      </p>
    </section>
  );
}
