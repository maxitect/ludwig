import { SolvedStamp } from "@/components/brand/solved-stamp";

export type CaseFileEntry = { position: number; sentence: string };

/** The facts of the steps the player has solved, in step order; nothing at all while there are none. When the case is closed (`closing` is set) it ends with that text and the Solved stamp, or with a line saying so when the text could not be fetched. */
export function CaseFile({
  entries,
  closing,
  closingFailed = false,
}: {
  entries: CaseFileEntry[];
  closing: string | null;
  closingFailed?: boolean;
}) {
  if (entries.length === 0 && closing === null && !closingFailed) return null;
  return (
    <section
      aria-labelledby="case-file-heading"
      data-testid="case-file"
      className="paper-sheet flex flex-col gap-4 p-4"
    >
      <h2
        id="case-file-heading"
        className="m-0 font-display text-xl font-bold tracking-[0.04em] uppercase"
      >
        The case file
      </h2>
      {entries.length > 0 && (
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {entries.map(({ position, sentence }) => (
            <li key={position} className="flex gap-3" data-fact={position}>
              <span
                aria-hidden="true"
                className="w-6 shrink-0 font-display text-xl leading-tight font-bold"
              >
                {position}
              </span>
              <span className="sr-only">Step {position}: </span>
              <p className="m-0 max-w-2xl">{sentence}</p>
            </li>
          ))}
        </ol>
      )}
      {closingFailed && (
        <p role="alert" className="m-0 border-t-2 border-current pt-4">
          The last page of the case file could not be fetched. Reload the page
          to try again.
        </p>
      )}
      {closing !== null && (
        <div
          data-testid="case-closed"
          className="flex flex-wrap items-center gap-x-8 gap-y-6 border-t-2 border-current pt-4"
        >
          <SolvedStamp data-testid="case-stamp" />
          <p className="m-0 max-w-xl flex-1 basis-64">{closing}</p>
        </div>
      )}
    </section>
  );
}
