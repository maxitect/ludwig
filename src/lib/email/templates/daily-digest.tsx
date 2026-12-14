import "server-only";
import { Link } from "react-email";
import { EmailButton, EmailLayout, EmailParagraph } from "../layout";
import { EMAIL_COLOURS } from "../tokens";

export type DigestPuzzle = { title: string; typeName: string; url: string };

type DailyDigestProps = {
  name: string;
  dailies: (DigestPuzzle & { done: boolean })[];
  picks: (DigestPuzzle & { reason: string })[];
  milestoneDays: number | null;
  url: string;
  unsubscribeUrl: string;
};

export const dailyDigestSubject = (milestoneDays: number | null) =>
  milestoneDays === null
    ? "Today's puzzles on Ludwig"
    : `${milestoneDays} days in a row on Ludwig.`;

const PuzzleLink = ({ title, typeName, url }: DigestPuzzle) => (
  <>
    {typeName}:{" "}
    <Link href={url} style={{ color: EMAIL_COLOURS.ink, textDecoration: "underline" }}>
      {title}
    </Link>
  </>
);

export function DailyDigest({
  name,
  dailies,
  picks,
  milestoneDays,
  url,
  unsubscribeUrl,
}: DailyDigestProps) {
  return (
    <EmailLayout preview="Today's dailies, and a few picked for you.">
      <EmailParagraph>Hello {name}.</EmailParagraph>
      {milestoneDays !== null && (
        <EmailParagraph>
          You have solved something every day for {milestoneDays} days. Well
          done.
        </EmailParagraph>
      )}
      {dailies.length > 0 && (
        <>
          <EmailParagraph>
            <strong>Today&apos;s dailies</strong>
          </EmailParagraph>
          {dailies.map((puzzle) => (
            <EmailParagraph key={puzzle.url}>
              <PuzzleLink {...puzzle} />
              {puzzle.done && <strong> (done)</strong>}
            </EmailParagraph>
          ))}
        </>
      )}
      {picks.length > 0 && (
        <>
          <EmailParagraph>
            <strong>Picked for you</strong>
          </EmailParagraph>
          {picks.map((puzzle) => (
            <EmailParagraph key={puzzle.url}>
              <PuzzleLink {...puzzle} />
              <br />
              <span style={{ color: EMAIL_COLOURS.crayon }}>{puzzle.reason}</span>
            </EmailParagraph>
          ))}
        </>
      )}
      <EmailButton href={url}>Open Ludwig.</EmailButton>
      <EmailParagraph>
        <Link href={unsubscribeUrl} style={{ color: EMAIL_COLOURS.crayon }}>
          Stop these emails
        </Link>
      </EmailParagraph>
    </EmailLayout>
  );
}

export const dailyDigest = (props: DailyDigestProps) => ({
  subject: dailyDigestSubject(props.milestoneDays),
  react: <DailyDigest {...props} />,
});
