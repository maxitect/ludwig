import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Walker } from "@/components/brand";
import { Desk } from "../../_components/desk";

/** Signed in, `/` is rewritten here, so the Desk is the landing's URL. */
export const metadata: Metadata = { alternates: { canonical: "/" } };

/**
 * The signed-in Desk streams, and streamed content stays hidden without JavaScript, so the fallback says so. The page
 * starts with an empty mark at the top of the stage: the router scrolls a page it shows again (back from `/casebook`)
 * to its first box when that is below the fold, and the Desk's shelves are under the hero; with the mark, the page's
 * top is on screen, so the Desk stays at the top where the book is set down.
 */
export default function DeskPage() {
  return (
    <>
      <span aria-hidden="true" className="absolute top-0" />
      <Suspense
        fallback={
          <>
            <Walker data-footer-pending />
            <noscript>
              <p>
                Your desk needs JavaScript to show your puzzles. The{" "}
                <Link
                  href="/puzzles"
                  prefetch={false}
                  className="font-bold underline underline-offset-4"
                >
                  Collection
                </Link>{" "}
                works without it.
              </p>
            </noscript>
          </>
        }
      >
        <Desk />
      </Suspense>
    </>
  );
}
