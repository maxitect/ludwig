import { Suspense, type ReactNode } from "react";
import { getPuzzlePayload } from "@/lib/data/previews";
import { previews } from "@/puzzles/previews";
import { getPuzzleModule, type PuzzleTypeKey } from "@/puzzles/registry";
import { samplePayloads } from "@/puzzles/sample-payloads";
import { cn } from "@/utils/cn";

const frameClass = "paper-sheet aspect-4/3 w-24 shrink-0 p-1 sm:w-32";

type PreviewRenderer = (props: { payload: never; large?: boolean }) => ReactNode;

/**
 * The shelf thumbnail of a published puzzle: its starting state, from the payload alone. `large` is for a card that
 * shows it wide, and for the Desk, whose 3D sheets are drawn from it.
 */
export function PuzzleThumbnail({
  typeKey,
  puzzleId,
  large,
  className,
}: {
  typeKey: string;
  puzzleId: string;
  large?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      data-preview={puzzleId}
      className={cn(frameClass, className)}
    >
      <Suspense fallback={null}>
        <Thumbnail typeKey={typeKey} puzzleId={puzzleId} large={large} />
      </Suspense>
    </div>
  );
}

async function Thumbnail({
  typeKey,
  puzzleId,
  large,
}: {
  typeKey: string;
  puzzleId: string;
  large?: boolean;
}) {
  if (!Object.hasOwn(previews, typeKey)) return null;
  const payload = await getPuzzlePayload(typeKey, puzzleId);
  const Preview = (previews as Record<string, PreviewRenderer>)[typeKey];
  return <Preview payload={payload as never} large={large} />;
}

/** A type card preview: the representative puzzle, or a dashed, faded sample motif when nothing is published. */
export function TypeThumbnail({
  typeKey,
  puzzleId,
  className,
}: {
  typeKey: string;
  puzzleId: string | null;
  className?: string;
}) {
  if (puzzleId) {
    return (
      <PuzzleThumbnail
        typeKey={typeKey}
        puzzleId={puzzleId}
        large
        className={className}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={cn(frameClass, "border-dashed! opacity-50", className)}
    >
      {Object.hasOwn(previews, typeKey) && <SampleMotif typeKey={typeKey} />}
    </div>
  );
}

function SampleMotif({ typeKey }: { typeKey: string }) {
  const key = typeKey as PuzzleTypeKey;
  const payload = getPuzzleModule(key).schema.payloadSchema.parse(
    samplePayloads[key],
  );
  const Preview = previews[key] as PreviewRenderer;
  return <Preview payload={payload as never} />;
}
