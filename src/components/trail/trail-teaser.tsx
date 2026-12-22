import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { Credit, GridPaper } from "@/components/brand";
import {
  currentAirDate,
  formatDay,
  PREMISE,
  stepReleaseDate,
  SUSPECTS,
} from "@/config/trail";
import { CaseFileFolder } from "./case-file-folder";
import { PaperClip, Pin } from "./file-things";
import { PickUp } from "./pick-up";

/** Room 12 in 3D at ten o'clock, the "before" of step 3: its opening render on Paper, resized by `scripts/dev/make-og.ts`. */
const EXHIBIT = { src: "/scene-difference/room-12/exhibit-a.webp", width: 960, height: 720 };

const ROOM_LABEL =
  "Room 12 at ten o'clock, modelled in 3D: a fire lit in the brick hearth, a low bed, a tea tray on a table, a round-backed chair on a patterned rug, and snow beyond the leaded window. Nobody is in it.";

const AMBIENT_CG = "https://ambientcg.com";

function ExhibitCredit() {
  return (
    <>
      Room 12 as the night porter left it at ten, modelled in 3D for this site, with CC0 textures from{" "}
      <a href={AMBIENT_CG} className="underline underline-offset-4">
        ambientCG
      </a>
      .
    </>
  );
}

/** The first clue's opening day, counted back from the air date. */
export const firstClueLine = (airDate: string) =>
  `The first clue opens on ${formatDay(stepReleaseDate(1, airDate))}.`;

const item = (i: number, rotate: string) =>
  ({ "--i": i, transform: `rotate(${rotate})` }) as CSSProperties;

const SUSPECT_TILT = ["-1.6deg", "1.2deg", "0.8deg", "-1deg", "-0.6deg", "1.5deg"];

type Suspect = (typeof SUSPECTS)[number];

function IndexCard({ suspect, large = false }: { suspect: Suspect; large?: boolean }) {
  const { name, role, ledger } = suspect;
  return (
    <div
      className={`paper-sheet relative flex h-full flex-col ${large ? "gap-3 p-8 pt-10 text-lg" : "gap-1.5 p-3 pt-5 text-xs sm:p-4 sm:pt-6 sm:text-sm"}`}
    >
      <Pin className={`absolute left-1/2 -translate-x-1/2 ${large ? "-top-4 size-9" : "-top-3 size-6"}`} />
      <p
        className={`m-0 border-b-2 border-ludwig-red pb-1 font-display font-bold tracking-[0.04em] uppercase ${large ? "text-3xl" : "text-sm leading-tight sm:text-base"}`}
      >
        {name}
      </p>
      <div className="cf-ruled flex flex-1 flex-col gap-1.5">
        <p className="m-0 leading-6">{role}</p>
        <p className="m-0 font-display text-xs leading-6 font-semibold tracking-[0.06em] uppercase">
          The ledger says
        </p>
        <p className="m-0 leading-6">{ledger}</p>
      </div>
    </div>
  );
}

function ExhibitPhoto({ large = false }: { large?: boolean }) {
  return (
    <div className={`paper-sheet ${large ? "p-3 sm:p-5" : "p-2"}`}>
      <Image
        {...EXHIBIT}
        alt={ROOM_LABEL}
        unoptimized
        draggable={false}
        className="block h-auto w-full border-2 border-border"
      />
      <p
        className={`m-0 pt-2 font-display font-semibold tracking-[0.08em] uppercase ${large ? "text-base" : "text-xs"}`}
      >
        Exhibit A · Room 12
      </p>
    </div>
  );
}

function Inside({ notice, stepsLink }: { notice: ReactNode; stepsLink: boolean }) {
  return (
    <div className="flex flex-col gap-8">
      {stepsLink && (
        <a
          href="#steps-heading"
          className="-mb-4 self-end font-display text-sm font-semibold tracking-[0.08em] uppercase underline underline-offset-4 lg:hidden"
        >
          Go to the steps
        </a>
      )}
      <article className="cf-item paper-sheet flex flex-col gap-4 p-5 sm:p-7" style={item(0, "-0.5deg")}>
        <p className="m-0 font-sans text-xs font-medium tracking-[0.14em] uppercase">
          <span className="whitespace-nowrap">Hollin Moor Hotel ·</span>{" "}
          <span className="whitespace-nowrap">Christmas Eve</span>
        </p>
        <Credit
          level={1}
          tabIndex={-1}
          top="A Christmas mystery"
          bottom="The Snowed-In Case"
          className="m-0 border-b-2 border-border pb-3 [&>span:last-child]:text-[1.7rem] [&>span:last-child]:leading-[1.05] sm:[&>span:last-child]:text-4xl"
        />
        <div className="flex flex-col gap-3">
          {PREMISE.map((paragraph) => (
            <p key={paragraph} className="m-0">
              {paragraph}
            </p>
          ))}
        </div>
      </article>

      <figure className="cf-item relative m-0 mx-auto -mt-2 w-[88%]" style={item(1, "1.4deg")}>
        <PaperClip className="absolute -top-6 left-[14%] z-10 h-14 w-5" />
        <PickUp
          label="Pick up Exhibit A, Room 12 at ten o'clock"
          title="Exhibit A: Room 12"
          held={
            <div className="relative flex flex-col gap-3">
              <PaperClip className="absolute -top-8 left-[14%] z-10 h-20 w-7" />
              <ExhibitPhoto large />
              <p className="m-0 bg-popover p-2 text-sm">
                <ExhibitCredit />
              </p>
            </div>
          }
        >
          <ExhibitPhoto />
        </PickUp>
        <figcaption className="pt-3 text-xs">
          <ExhibitCredit />
        </figcaption>
      </figure>

      <div className="cf-item" style={item(2, "0.6deg")}>
        {notice}
      </div>

      <section aria-labelledby="ledger-heading" className="flex flex-col gap-5">
        <div className="cf-item" style={item(3, "0deg")}>
          <Credit
            id="ledger-heading"
            top="Everyone owed her something"
            bottom="Mrs Quill's ledger"
            className="m-0 [&>span:first-child]:text-sm [&>span:last-child]:text-2xl"
          />
        </div>
        <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-6 p-0 sm:gap-x-4">
          {SUSPECTS.map((suspect, index) => (
            <li
              key={suspect.name}
              className="cf-item flex"
              style={item(4 + index, SUSPECT_TILT[index])}
            >
              <PickUp
                label={`Pick up ${suspect.name}'s card`}
                title={suspect.name}
                className="h-full"
                heldClassName="sm:max-w-md"
                held={<IndexCard suspect={suspect} large />}
              >
                <IndexCard suspect={suspect} />
              </PickUp>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Notice({
  airDate,
  firstClueOpen,
  reminder,
}: {
  airDate: string;
  firstClueOpen: boolean;
  reminder?: ReactNode;
}) {
  return (
    <section
      aria-labelledby="notice-heading"
      className="paper-sheet relative flex flex-col gap-3 p-5 sm:p-6"
    >
      <Pin className="absolute -top-3 left-6 size-6" />
      <Credit
        id="notice-heading"
        top="Notice to guests"
        bottom={firstClueOpen ? "A clue a day" : "When it starts"}
        className="m-0 [&>span:first-child]:text-sm [&>span:last-child]:text-2xl"
      />
      {firstClueOpen ? (
        <p className="m-0">
          Seven steps, one a day, until the special airs. Six are puzzles of a
          kind you may know from the show, and each gives John one fact about
          what happened in Room 12. The seventh asks you to put the facts
          together and name who killed Mrs Quill, how, and when. You don&apos;t
          need an account; sign in if you want your progress kept on every
          device.
        </p>
      ) : (
        <>
          <p className="m-0 text-lg font-medium">{firstClueLine(airDate)}</p>
          <p className="m-0">A new clue follows each day until the special airs.</p>
        </>
      )}
      <div data-slot="trail-reminder">{reminder}</div>
    </section>
  );
}

export function TrailTeaser({
  airDate = currentAirDate(),
  start,
  steps,
  firstClueOpen = false,
  reminder,
}: {
  airDate?: string;
  start?: ReactNode;
  steps?: ReactNode;
  firstClueOpen?: boolean;
  reminder?: ReactNode;
}) {
  return (
    <GridPaper className="flex-1">
      <main className="flex flex-col items-center gap-10 overflow-x-clip px-4 pt-6 pb-12">
        {start}
        <CaseFileFolder
          inside={
            <Inside
              stepsLink={Boolean(steps)}
              notice={
                <Notice airDate={airDate} firstClueOpen={firstClueOpen} reminder={reminder} />
              }
            />
          }
          back={steps}
        />
        <p className="m-0 max-w-2xl text-center text-sm">
          An unofficial fan piece with an original story. It is not connected to
          the BBC, and only John &ldquo;Ludwig&rdquo; Taylor comes from the show.
        </p>
      </main>
    </GridPaper>
  );
}
