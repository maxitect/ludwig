import type { Metadata } from "next";
import Link from "next/link";
import { Credit, GridPaper } from "@/components/brand";
import { ClearOnMount } from "@/components/settings/clear-on-mount";

export const metadata: Metadata = {
  title: "Account deleted",
  robots: { index: false },
};

export default function AccountDeletedPage() {
  return (
    <GridPaper className="flex-1">
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-12 sm:px-8">
        <ClearOnMount />
        <Credit level={1} top="All gone" bottom="Account deleted" />
        <p>
          Your account and everything tied to it has been deleted, and you are
          signed out. We have emailed you to say so.
        </p>
        <p>
          Backups roll off within a few hours. You can still play every puzzle
          without an account.
        </p>
        <p>
          <Link href="/puzzles" className="underline underline-offset-4">
            Back to the puzzles
          </Link>
        </p>
      </main>
    </GridPaper>
  );
}
