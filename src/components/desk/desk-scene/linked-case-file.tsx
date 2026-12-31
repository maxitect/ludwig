"use client";

import { useSyncExternalStore } from "react";
import { caseSlugInHash } from "@/utils/case-file-link";
import { CaseFileDialog, caseFileOf } from "./drawer-list";
import type { Drawer } from "./model";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/** The case file a `caseFileHref` link asks for, open over either view of the Desk. Nothing shows while its drawer is shut. */
export function LinkedCaseFile({ drawers }: { drawers: Drawer[] }) {
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => "",
  );
  const close = () => {
    window.history.replaceState(null, "", window.location.pathname);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };
  return <CaseFileDialog caseFile={caseFileOf(drawers, caseSlugInHash(hash))} onClose={close} />;
}
