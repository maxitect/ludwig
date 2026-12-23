import "server-only";
import { Link } from "react-email";
import { EmailButton, EmailLayout, EmailParagraph } from "../layout";
import { EMAIL_COLOURS } from "../tokens";
import { dailyDigestSubject, type DigestPuzzle } from "./daily-digest";

type MorningPuzzlesProps = {
  dailies: DigestPuzzle[];
  url: string;
  signUpUrl: string;
  unsubscribeUrl: string;
};

/** The morning email for an address without an account: the day's dailies and nothing about the reader. */
export function MorningPuzzles({ dailies, url, signUpUrl, unsubscribeUrl }: MorningPuzzlesProps) {
  return (
    <EmailLayout preview="Today's dailies.">
      <EmailParagraph>
        <strong>Today&apos;s dailies</strong>
      </EmailParagraph>
      {dailies.map((puzzle) => (
        <EmailParagraph key={puzzle.url}>
          {puzzle.typeName}:{" "}
          <Link href={puzzle.url} style={{ color: EMAIL_COLOURS.ink, textDecoration: "underline" }}>
            {puzzle.title}
          </Link>
        </EmailParagraph>
      ))}
      <EmailButton href={url}>Open Ludwig.</EmailButton>
      <EmailParagraph>
        <Link href={signUpUrl} style={{ color: EMAIL_COLOURS.ink, textDecoration: "underline" }}>
          Create an account
        </Link>{" "}
        to keep your progress on any device.
      </EmailParagraph>
      <EmailParagraph>
        <Link href={unsubscribeUrl} style={{ color: EMAIL_COLOURS.crayon }}>
          Stop these emails
        </Link>
      </EmailParagraph>
    </EmailLayout>
  );
}

export const morningPuzzles = (props: MorningPuzzlesProps) => ({
  subject: dailyDigestSubject(null),
  react: <MorningPuzzles {...props} />,
});
