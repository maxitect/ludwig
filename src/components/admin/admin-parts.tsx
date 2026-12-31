import Link from "next/link";
import { Suspense } from "react";
import { Credit, GridPaper, Walker } from "@/components/brand";
import { admitOrNotFound } from "@/components/admin/admit";
import { ADMIN_PAGES, ADMIN_RANGES, type AdminRange } from "@/config/admin";

const focus =
  "focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";
export const adminLink = `underline underline-offset-4 ${focus}`;

export const percent = (part: number, whole: number) =>
  whole === 0 ? "–" : `${Math.round((part / whole) * 100)}%`;

const numberFormat = new Intl.NumberFormat("en-GB");
export const formatCount = (value: number) => numberFormat.format(value);

const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
/** An ISO-8601 UTC timestamp, in London time. */
export function formatStamp(value: string | null) {
  return value ? dateTime.format(new Date(value)) : "Never";
}

export function Failed({ what }: { what: string }) {
  return (
    <section
      role="alert"
      className="flex flex-col gap-1 border-2 border-destructive bg-card p-4"
    >
      <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
        {what}
      </h3>
      <p className="text-sm font-semibold">
        This could not be read. Reload the page to try again.
      </p>
    </section>
  );
}

/** What the start and solve figures count: said wherever they are shown. */
export const PLAY_COUNTS =
  "A start is the first move or entry on a puzzle, not opening the page: page views are under Pages. A puzzle reset and begun again later counts a second start. A range can show more solves than starts, because a puzzle solved in it may have been started before it.";

export function PlayNote() {
  return <p className="text-xs font-semibold">{PLAY_COUNTS}</p>;
}

export function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-2 border-border bg-card p-4">
      <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">{title}</h3>
      <p className="text-sm font-semibold">{children}</p>
    </section>
  );
}

/** Each read runs on its own, so one that fails costs only its own chart. */
export async function settle<T>(what: string, read: Promise<T>) {
  try {
    return { what, value: await read, failed: false as const };
  } catch (error) {
    console.error(`admin: ${what}`, error);
    return { what, value: null, failed: true as const };
  }
}

export type Settled<T> = Awaited<ReturnType<typeof settle<T>>>;

/** The chart or an error in its place. */
export function Read<T>({
  read,
  children,
}: {
  read: Settled<T>;
  children: (value: T) => React.ReactNode;
}) {
  return read.failed ? <Failed what={read.what} /> : children(read.value);
}

export function RangeNav({
  days,
  path,
  keep,
}: {
  days: AdminRange;
  path: string;
  /** Other parameters each range keeps. */
  keep?: Record<string, string>;
}) {
  return (
    <nav aria-label="Range" className="flex flex-wrap gap-2">
      {ADMIN_RANGES.map(({ value, label }) => (
        <Link
          key={value}
          href={`${path}?${new URLSearchParams({ range: value, ...keep })}`}
          prefetch={false}
          aria-current={value === days ? "page" : undefined}
          className={`border-2 border-border px-3 py-1 font-display text-sm font-bold tracking-[0.04em] uppercase hover:bg-muted ${focus} aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

export const rangeLabel = (range: AdminRange) =>
  ADMIN_RANGES.find(({ value }) => value === range)!.label;

function AdminNav({ current }: { current: string }) {
  return (
    <nav aria-label="Admin" className="flex flex-wrap gap-2">
      {ADMIN_PAGES.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          prefetch={false}
          aria-current={href === current ? "page" : undefined}
          className={`border-b-4 border-transparent px-1 py-1 font-display text-lg font-bold tracking-[0.04em] uppercase hover:border-border ${focus} aria-[current=page]:border-primary`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

async function Admitted({
  current,
  heading,
  children,
}: {
  current: string;
  heading: string;
  children: React.ReactNode;
}) {
  await admitOrNotFound();
  return (
    <>
      <Credit level={1} top="Analytics" bottom={heading} />
      <AdminNav current={current} />
      {children}
    </>
  );
}

/** The frame of every admin page. Nothing but the not-found page renders before the admin check passes. */
export function AdminShell({
  current,
  heading,
  children,
}: {
  current: string;
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <GridPaper className="flex-1">
      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-12 sm:px-8">
        <Suspense fallback={<Walker data-footer-pending />}>
          <Admitted current={current} heading={heading}>
            {children}
          </Admitted>
        </Suspense>
      </main>
    </GridPaper>
  );
}

/** A table that scrolls inside its own box, so the page never scrolls sideways. */
export function AdminTable({
  caption,
  head,
  rows,
  empty = "Nothing here.",
}: {
  caption: string;
  head: string[];
  rows: { key: string; cells: React.ReactNode[] }[];
  empty?: string;
}) {
  return (
    <section className="flex flex-col gap-3 border-2 border-border bg-card p-4">
      <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">{caption}</h3>
      {rows.length === 0 ? (
        <p className="text-sm font-semibold">{empty}</p>
      ) : (
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={caption}>
          <table className="w-full text-left text-sm font-semibold">
            <thead>
              <tr className="border-b-2 border-border">
                {head.map((cell) => (
                  <th key={cell} scope="col" className="px-2 py-1 font-display tracking-[0.04em] whitespace-nowrap uppercase">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ key, cells }) => (
                <tr key={key} className="border-b border-border last:border-0">
                  {cells.map((cell, index) => (
                    <td key={index} className="px-2 py-1 align-top">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
