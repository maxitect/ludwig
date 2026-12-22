"use client";

import { SolveLayout } from "../_shared/solve-layout";
import { CipherKeyPanel } from "../_shared/cipher-key/cipher-key-panel";
import { useCipherGuesses } from "../_shared/cipher-key/use-cipher-guesses";
import type { SolverProps } from "../solver-types";
import type * as schema from "./schema";

export function Solver({
  payload: { ciphertext },
  initialState,
  onStateChange,
  registerCheck,
}: SolverProps<typeof schema>) {
  const { guesses, guess, clear } = useCipherGuesses({
    ciphertext,
    savedAnswer: initialState?.answer,
    onStateChange,
    registerCheck,
  });

  return (
    <SolveLayout className="flex flex-col gap-4">
      <CipherKeyPanel
        ciphertext={ciphertext}
        guesses={guesses}
        onGuess={guess}
        onClear={clear}
      />
    </SolveLayout>
  );
}
