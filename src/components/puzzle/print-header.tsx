import { PRINT_RULES } from "@/config/printable";

/** The first lines of a printed puzzle: type and difficulty, title, and a rules line where the solver shows none. */
export function PrintHeader({
  typeKey,
  typeName,
  difficulty,
  title,
}: {
  typeKey: string;
  typeName: string;
  difficulty: number;
  title: string;
}) {
  return (
    <div data-print-header className="hidden print:block">
      <p className="font-display text-sm tracking-[0.04em] uppercase">
        {typeName} · Difficulty {difficulty} of 5
      </p>
      <p className="font-display text-3xl font-bold tracking-[0.04em] uppercase">{title}</p>
      {PRINT_RULES[typeKey] && <p>{PRINT_RULES[typeKey]}</p>}
    </div>
  );
}
