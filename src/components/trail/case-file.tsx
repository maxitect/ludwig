"use client";

import { motion } from "motion/react";
import { Credit } from "@/components/brand/credit";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { CaseShareButton } from "./case-share-button";

export type CaseFileEntry = { position: number; sentence: string };

/** The rubber stamp across a finished report: CLOSED in red, double-ruled, struck at an angle. */
function ClosedStamp() {
  const reduceMotion = useReduceMotion();
  return (
    <motion.div
      data-testid="case-stamp"
      initial={{ opacity: 0, scale: 1.4, rotate: -16 }}
      animate={{ opacity: 1, scale: 1, rotate: -8 }}
      transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 18, delay: 0.2 }}
      className="w-fit shrink-0 border-4 border-ludwig-red p-1"
    >
      <div className="border-2 border-ludwig-red px-4 pt-2 pb-1 font-display text-4xl leading-none font-bold tracking-[0.12em] text-ludwig-red uppercase">
        Closed
      </div>
    </motion.div>
  );
}

/** Two ruled lines waiting for a fact. */
function BlankLines() {
  return (
    <span aria-hidden="true" className="flex flex-1 flex-col gap-4 pt-4">
      <span className="block border-b border-dashed border-ink-soft/50" />
      <span className="block w-2/3 border-b border-dashed border-ink-soft/50" />
    </span>
  );
}

/**
 * John's typed report: one numbered line per fact step, filled in as the player solves it and ruled blank until then.
 * When the case is closed (`closing` is set) it ends with that text and the CLOSED stamp, or with a line saying so
 * when the text could not be fetched.
 */
export function CaseFile({
  lines,
  entries,
  closing,
  closingFailed = false,
  solvedSteps,
}: {
  /** How many fact lines the report has: every step but the accusation. */
  lines: number;
  entries: CaseFileEntry[];
  closing: string | null;
  closingFailed?: boolean;
  /** How many steps the player has solved: all the share of a closed case is built from. */
  solvedSteps: number;
}) {
  const sentences = new Map(entries.map(({ position, sentence }) => [position, sentence]));
  return (
    <section
      aria-labelledby="case-file-heading"
      data-testid="case-file"
      className="paper-sheet relative flex flex-col gap-5 p-5 sm:p-7"
      style={{ rotate: "-0.4deg" }}
    >
      <div className="flex flex-col gap-1 border-b-2 border-border pb-3">
        <Credit
          id="case-file-heading"
          top="The case file"
          bottom="Report on Room 12"
          className="m-0 [&>span:first-child]:text-sm [&>span:last-child]:text-2xl"
        />
        <p className="m-0 text-xs font-medium tracking-[0.1em] uppercase">
          <span className="whitespace-nowrap">Death of Mrs Verity Quill ·</span>{" "}
          <span className="whitespace-nowrap">Inquiry by J. Taylor</span>
        </p>
      </div>
      <ol className="m-0 flex list-none flex-col gap-4 p-0">
        {Array.from({ length: lines }, (_, index) => {
          const position = index + 1;
          const sentence = sentences.get(position);
          return sentence ? (
            <li key={position} className="flex gap-3" data-fact={position}>
              <span aria-hidden="true" className="w-6 shrink-0 font-display text-xl leading-tight font-bold">
                {position}
              </span>
              <span className="sr-only">Step {position}: </span>
              <p className="m-0 max-w-2xl">{sentence}</p>
            </li>
          ) : (
            <li key={position} className="flex gap-3 text-ink-soft">
              <span aria-hidden="true" className="w-6 shrink-0 font-display text-xl leading-tight font-bold">
                {position}
              </span>
              <span className="sr-only">Step {position}: not yet known.</span>
              <BlankLines />
            </li>
          );
        })}
      </ol>
      <div id="case-file-end" className="flex flex-col gap-3 border-t-2 border-border pt-4">
        <p className="m-0 font-display text-xs font-semibold tracking-[0.1em] uppercase">Conclusion</p>
        {closingFailed && (
          <p role="alert" className="m-0">
            The last page of the case file could not be fetched. Reload the page to try again.
          </p>
        )}
        {closing !== null ? (
          <div data-testid="case-closed" className="flex flex-wrap items-center gap-x-8 gap-y-6">
            <p className="m-0 max-w-xl flex-1 basis-64">{closing}</p>
            <ClosedStamp />
          </div>
        ) : (
          !closingFailed && (
            <p className="m-0 flex text-ink-soft">
              <span className="sr-only">Not yet reached.</span>
              <BlankLines />
            </p>
          )
        )}
        {(closing !== null || closingFailed) && (
          <CaseShareButton solved={solvedSteps} total={lines + 1} />
        )}
      </div>
    </section>
  );
}
