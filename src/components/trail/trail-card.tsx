import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isTrailTeaserOpen } from "@/lib/data/trail";
import { cn } from "@/utils/cn";

/** Links to the trail teaser while it is public. Identical for every visitor, so it adds no cache variant. */
export async function TrailCard({ className }: { className?: string }) {
  if (!(await isTrailTeaserOpen())) return null;
  return (
    <Card className={cn("max-w-2xl", className)}>
      <CardHeader>
        <CardDescription>A Christmas mystery</CardDescription>
        <CardTitle className="text-2xl">The Snowed-In Case</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p>
          A locked room at a snowbound hotel, six suspects and a ledger of
          debts. An unofficial fan piece with an original story.
        </p>
        <Link
          href="/snowed-in"
          prefetch={false}
          className="self-start font-display text-sm font-semibold tracking-[0.04em] uppercase underline underline-offset-4 after:absolute after:inset-0 focus-visible:outline-none"
        >
          Meet the suspects
        </Link>
      </CardContent>
    </Card>
  );
}
