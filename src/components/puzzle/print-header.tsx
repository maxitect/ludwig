import { rulesFor } from "@/puzzles/rules";
import type { SolverProps } from "@/puzzles/solver-types";
import { RulesText } from "./rules-text";

/** The first lines of a printed puzzle: type and difficulty, title, and its rules. */
export function PrintHeader({
  typeKey,
  typeName,
  difficulty,
  title,
  payload,
}: {
  typeKey: string;
  typeName: string;
  difficulty: number;
  title: string;
  payload: SolverProps["payload"];
}) {
  const rules = rulesFor(typeKey, payload);
  return (
    <div data-print-header className="hidden print:block">
      <p className="font-display text-sm tracking-[0.04em] uppercase">
        {typeName} · Difficulty {difficulty} of 5
      </p>
      <p className="font-display text-3xl font-bold tracking-[0.04em] uppercase">{title}</p>
      {rules && (
        <div className="text-sm leading-snug">
          <RulesText rules={rules} />
        </div>
      )}
    </div>
  );
}
