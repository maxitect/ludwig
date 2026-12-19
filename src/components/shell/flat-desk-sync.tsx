"use client";

import { useLayoutEffect } from "react";
import { applyFlatDesk } from "@/utils/flat-desk";

/** Mirrors the signed-in account's flat_desk setting (null: never chosen) onto the root attribute that CSS and `useFlatDesk` read. */
export function FlatDeskSync({ flatDesk }: { flatDesk: boolean | null }) {
  useLayoutEffect(() => {
    applyFlatDesk(flatDesk);
  }, [flatDesk]);

  return null;
}
