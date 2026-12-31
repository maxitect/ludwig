"use client";

import { createContext } from "react";

/** Whether the signed-in player has solved a gear puzzle before; the solve page provides it, past the chrome. */
export const SolvedGearsBefore = createContext(false);
