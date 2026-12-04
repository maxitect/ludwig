import Link from "next/link";
import { Suspense } from "react";
import { Walker } from "@/components/brand";
import { Desk, DeskFrame } from "../../_components/desk";

/** The signed-in Desk streams, and streamed content stays hidden without JavaScript, so the fallback says so. */
export default function DeskPage() {
  return (
    <Suspense
      fallback={
        <DeskFrame>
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
        </DeskFrame>
      }
    >
      <Desk />
    </Suspense>
  );
}
