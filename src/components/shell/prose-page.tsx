import type { ReactNode } from "react";
import { GridPaper } from "@/components/brand";

/** The reading column of the text pages (About, Privacy, Cookies): wide enough for a table on a desktop, one column on a phone. */
export function ProsePage({ children }: { children: ReactNode }) {
  return (
    <GridPaper className="flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-12 sm:px-8">
        {children}
      </main>
    </GridPaper>
  );
}
