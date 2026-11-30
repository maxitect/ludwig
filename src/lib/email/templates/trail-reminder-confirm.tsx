import "server-only";
import { Link } from "react-email";
import { EmailButton, EmailLayout, EmailParagraph } from "../layout";
import { EMAIL_COLOURS } from "../tokens";

type TrailReminderConfirmProps = { url: string; unsubscribeUrl: string };

export const trailReminderConfirmSubject =
  "Confirm your reminder for The Snowed-In Case";

export function TrailReminderConfirm({
  url,
  unsubscribeUrl,
}: TrailReminderConfirmProps) {
  return (
    <EmailLayout preview="One press to confirm.">
      <EmailParagraph>
        Someone asked for a reminder when the first clue of The Snowed-In Case
        opens. If that was you, open the link and press Confirm. You will get
        one email on the day, and your address is deleted afterwards.
      </EmailParagraph>
      <EmailButton href={url}>Confirm my reminder.</EmailButton>
      <EmailParagraph>
        If it was not you, ignore this email and nothing will be sent.{" "}
        <Link href={unsubscribeUrl} style={{ color: EMAIL_COLOURS.crayon }}>
          Delete my address now
        </Link>
      </EmailParagraph>
    </EmailLayout>
  );
}

export const trailReminderConfirm = (props: TrailReminderConfirmProps) => ({
  subject: trailReminderConfirmSubject,
  react: <TrailReminderConfirm {...props} />,
});
