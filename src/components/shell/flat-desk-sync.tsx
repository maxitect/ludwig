"use client";

import { useLayoutEffect } from "react";
import { applyFlatDesk } from "@/utils/flat-desk";

/** Mirrors the signed-in account's flat_desk setting onto the root attribute that CSS and `useFlatDesk` read. */
export function FlatDeskSync({ flatDesk }: { flatDesk: boolean }) {
  useLayoutEffect(() => {
    applyFlatDesk(flatDesk);
  }, [flatDesk]);

  return null;
}
