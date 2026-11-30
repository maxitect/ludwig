import "server-only";
import { Link } from "react-email";
import { EmailButton, EmailLayout, EmailParagraph } from "../layout";
import { EMAIL_COLOURS } from "../tokens";

type TrailReminderProps = { url: string; unsubscribeUrl: string };

export const trailReminderSubject =
  "The first clue of The Snowed-In Case is open";

export function TrailReminder({ url, unsubscribeUrl }: TrailReminderProps) {
  return (
    <EmailLayout preview="The first clue is open.">
      <EmailParagraph>
        The first clue of The Snowed-In Case is open. A guest at the Hollin Moor
        Hotel is dead in a locked room, and the snow has shut every road.
      </EmailParagraph>
      <EmailParagraph>
        A new clue follows each day. This is the only email you will get about
        it, and your address is deleted afterwards.
      </EmailParagraph>
      <EmailButton href={url}>Open the case.</EmailButton>
      <EmailParagraph>
        <Link href={unsubscribeUrl} style={{ color: EMAIL_COLOURS.crayon }}>
          Delete my address now
        </Link>
      </EmailParagraph>
    </EmailLayout>
  );
}

export const trailReminder = (props: TrailReminderProps) => ({
  subject: trailReminderSubject,
  react: <TrailReminder {...props} />,
});
