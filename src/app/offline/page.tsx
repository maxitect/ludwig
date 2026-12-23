import type { Metadata } from "next";
import Link from "next/link";
import { Credit, Walker, Wordmark } from "@/components/brand";
import { SavedList } from "@/components/shell/saved-list";

export const metadata: Metadata = {
  title: "Offline",
  robots: { index: false },
};

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-start gap-6 px-4 py-16">
      <Link href="/" aria-label="Ludwig, home" className="w-24 shrink-0">
        <Wordmark />
      </Link>
      <Credit level={1} top="No connection" bottom="Offline" />
      <Walker aria-label="Waiting for a connection" />
      <p className="max-w-prose text-lg">
        Ludwig cannot reach the network, and this page has not been saved on
        your device. Puzzles you have opened can still be solved, and are
        checked when you are back online.
      </p>
      <SavedList />
      <Link
        href="/"
        className="font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Try the home page
      </Link>
    </main>
  );
}
