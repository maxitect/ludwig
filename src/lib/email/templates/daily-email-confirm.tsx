import "server-only";
import { Link } from "react-email";
import { EmailButton, EmailLayout, EmailParagraph } from "../layout";
import { EMAIL_COLOURS } from "../tokens";

type DailyEmailConfirmProps = { url: string; unsubscribeUrl: string };

export const dailyEmailConfirmSubject = "Confirm your morning puzzles from Ludwig";

export function DailyEmailConfirm({ url, unsubscribeUrl }: DailyEmailConfirmProps) {
  return (
    <EmailLayout preview="One press to confirm.">
      <EmailParagraph>
        Someone asked for the day&apos;s puzzles to be sent to this address each
        morning. If that was you, open the link and press Confirm. Every email
        has a link that stops them.
      </EmailParagraph>
      <EmailButton href={url}>Confirm my address.</EmailButton>
      <EmailParagraph>
        If it was not you, ignore this email: no puzzles are sent unless you
        confirm. The address is deleted after 7 days.{" "}
        <Link href={unsubscribeUrl} style={{ color: EMAIL_COLOURS.crayon }}>
          Delete my address now
        </Link>
      </EmailParagraph>
    </EmailLayout>
  );
}

export const dailyEmailConfirm = (props: DailyEmailConfirmProps) => ({
  subject: dailyEmailConfirmSubject,
  react: <DailyEmailConfirm {...props} />,
});
