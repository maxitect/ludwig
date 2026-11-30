import type { ReactNode } from "react";
import { Credit, GridPaper } from "@/components/brand";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  currentAirDate,
  formatDay,
  PREMISE,
  stepReleaseDate,
  SUSPECTS,
} from "@/config/trail";
import { SceneArt } from "@/puzzles/spot-difference/scene-art";
import { scenes } from "@/puzzles/spot-difference/scenes";

const SCENE_KEY = "room-12";

const headingClass =
  "border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase";

/** The first clue's opening day, from the air date alone; the air date itself is never printed. */
export const firstClueLine = (airDate: string) =>
  `The first clue opens on ${formatDay(stepReleaseDate(1, airDate))}.`;

export function TrailTeaser({
  airDate = currentAirDate(),
  steps,
  firstClueOpen = false,
  reminder,
}: {
  airDate?: string;
  steps?: ReactNode;
  firstClueOpen?: boolean;
  reminder?: ReactNode;
}) {
  const { width, height, credit, sourceUrl } = scenes[SCENE_KEY];
  return (
    <GridPaper className="flex-1">
      <main className="mx-auto flex max-w-4xl flex-col gap-10 px-4 py-12 sm:px-8">
        <Credit level={1} top="A Christmas mystery" bottom="The Snowed-In Case" />
        <div className="flex max-w-2xl flex-col gap-3 text-lg">
          {PREMISE.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <figure className="m-0 flex flex-col gap-2">
          <div className="paper-sheet p-2 sm:p-3">
            <SceneArt
              sceneKey={SCENE_KEY}
              width={width}
              height={height}
              version="original"
              role="img"
              aria-label="An engraved room with a fireplace, a tall canopied bed and a row of empty chairs. Nobody is in it."
            />
          </div>
          <figcaption className="text-sm">
            <span className="font-display font-semibold tracking-[0.04em] uppercase">
              Room 12.
            </span>{" "}
            Engraving by {credit.artist}, {credit.year},{" "}
            <a href={sourceUrl} className="underline underline-offset-4">
              The Metropolitan Museum of Art
            </a>
            , public domain.
          </figcaption>
        </figure>
        {steps && (
          <section className="flex flex-col gap-4">
            <h2 className={headingClass}>The steps</h2>
            <p className="max-w-2xl">
              Seven steps, one a day. Six are puzzles of a kind you may know
              from the show, and each gives John one fact about what happened in
              Room 12. The seventh asks you to put the facts together and name
              who killed Mrs Quill, how, and when. You don&apos;t need an
              account; sign in if you want your progress kept on every device.
            </p>
            {steps}
          </section>
        )}
        <section className="flex flex-col gap-4">
          <h2 className={headingClass}>Mrs Quill&apos;s ledger</h2>
          <p className="max-w-2xl">
            Everyone in the hotel owed her something. Six names are in her
            ledger.
          </p>
          <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {SUSPECTS.map(({ name, role, ledger }) => (
              <li key={name} className="flex">
                <Card className="w-full">
                  <CardHeader>
                    <CardTitle className="text-lg">{name}</CardTitle>
                    <CardDescription>{role}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="font-display text-xs font-semibold tracking-[0.04em] uppercase">
                      The ledger says
                    </p>
                    <p>{ledger}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
        <section className="flex flex-col gap-3">
          <h2 className={headingClass}>
            {firstClueOpen ? "A clue a day" : "When it starts"}
          </h2>
          {firstClueOpen ? (
            <p className="text-lg">
              A new clue opens each day until the special airs.
            </p>
          ) : (
            <>
              <p className="text-lg">{firstClueLine(airDate)}</p>
              <p>A new clue follows each day until the special airs.</p>
            </>
          )}
          <div data-slot="trail-reminder">{reminder}</div>
        </section>
        <p className="max-w-2xl text-sm">
          An unofficial fan piece with an original story. It is not connected to
          the BBC, and only John &ldquo;Ludwig&rdquo; Taylor comes from the show.
        </p>
      </main>
    </GridPaper>
  );
}
