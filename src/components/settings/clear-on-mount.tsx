"use client";

import { useEffect } from "react";
import { clearAllProgress } from "@/utils/local-progress";

/** After an account is deleted, nothing of it should stay in this browser. */
export function ClearOnMount() {
  useEffect(() => {
    clearAllProgress();
  }, []);
  return null;
}
