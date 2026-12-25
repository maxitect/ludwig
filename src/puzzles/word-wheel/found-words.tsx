import { cn } from "@/utils/cn";
import { ratingFor } from "./engine";

const byLengthThenAlpha = (a: string, b: string) =>
  a.length - b.length || a.localeCompare(b);

export function FoundWords({
  words,
  thresholds,
}: {
  words: ReadonlyArray<string>;
  thresholds: Parameters<typeof ratingFor>[1];
}) {
  const rating = ratingFor(words.length, thresholds);
  return (
    <>
      <p data-testid="wheel-rating">
        {rating ? `Rating: ${rating}.` : "No rating yet."} Average at{" "}
        {thresholds.average} words, Good at {thresholds.good}, Genius at{" "}
        {thresholds.genius}.
      </p>
      <ul
        aria-label="Found words"
        className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-lg uppercase"
      >
        {words.toSorted(byLengthThenAlpha).map((value) => (
          <li key={value} className={cn(value.length === 9 && "font-bold")}>
            {value}
          </li>
        ))}
      </ul>
    </>
  );
}
