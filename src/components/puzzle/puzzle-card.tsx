import type { ReactNode } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { PuzzleThumbnail } from "@/components/puzzle/puzzle-thumbnail";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/utils/cn";

export const cardCastClass = "shadow-[4px_4px_0_var(--cast)]";

export const linkCardCastClass = cn(
  cardCastClass,
  "hover:shadow-[4px_4px_0_var(--color-blood)] has-[a:focus-visible]:shadow-[4px_4px_0_var(--color-blood)] ink:hover:shadow-[4px_4px_0_var(--color-ludwig-red)] ink:has-[a:focus-visible]:shadow-[4px_4px_0_var(--color-ludwig-red)]",
);

export const stretchedLinkClass =
  "after:absolute after:inset-0 focus-visible:outline-none";

/** A card for one puzzle: its starting state across the top, then title, type, difficulty and the solved slot. */
export function PuzzleCard({
  href,
  typeKey,
  puzzleId,
  title,
  typeName,
  difficulty,
  note,
  solved,
  reason,
  className,
}: {
  href: string;
  typeKey: string;
  puzzleId: string;
  title: string;
  typeName: string;
  difficulty: number | null;
  note?: string;
  solved?: ReactNode;
  reason?: string;
  className?: string;
}) {
  return (
    <Card className={cn("h-full", linkCardCastClass, className)}>
      <CardContent>
        <PuzzleThumbnail
          typeKey={typeKey}
          puzzleId={puzzleId}
          className="w-full sm:w-full"
        />
      </CardContent>
      <CardHeader>
        <CardTitle>
          <Link href={href} className={stretchedLinkClass}>
            {title}
          </Link>
        </CardTitle>
        <CardDescription>
          {typeName}
          {note ? ` · ${note}` : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          {difficulty !== null && (
            <Badge variant="difficulty" level={difficulty} />
          )}
          {solved}
        </div>
        {reason && <p className="text-sm font-semibold">{reason}</p>}
      </CardContent>
    </Card>
  );
}

export function SolvedMark() {
  return (
    <Badge variant="outline" className="bg-paper text-ink">
      <Check aria-hidden="true" />
      Solved
    </Badge>
  );
}
