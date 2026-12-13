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

export const proseLink = "underline underline-offset-4";

export function ProseSection({
  title,
  id,
  children,
}: {
  title: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="flex scroll-mt-4 flex-col gap-3">
      <h2 className="border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function ProseSubheading({ children }: { children: ReactNode }) {
  return (
    <h3 className="mt-2 font-display text-lg font-bold tracking-[0.04em] uppercase">
      {children}
    </h3>
  );
}

/** A table that scrolls sideways inside its own box on a phone instead of widening the page. */
export function ProseTable({
  caption,
  head,
  children,
}: {
  caption: string;
  head: string[];
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="overflow-x-auto border-2 border-border bg-card text-card-foreground focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-2 border-border">
            {head.map((label) => (
              <th key={label} scope="col" className="px-3 py-2 font-display font-bold uppercase tracking-[0.04em]">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:align-top [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2 [&_th]:align-top [&_tr:not(:last-child)]:border-b [&_tr:not(:last-child)]:border-border">
          {children}
        </tbody>
      </table>
    </div>
  );
}
