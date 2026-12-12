import "server-only";
import { EmailLayout, EmailParagraph } from "../layout";

export const accountDeletedSubject = "Your Ludwig. account has been deleted";

export function AccountDeleted({ name }: { name: string }) {
  return (
    <EmailLayout preview="Your account and its data are gone.">
      <EmailParagraph>
        Hello {name}. Your Ludwig. account has been deleted, along with your
        play history, settings, favourites and sessions. Backups roll off
        within a few hours. If you did not ask for this, reply to this email
        straight away.
      </EmailParagraph>
    </EmailLayout>
  );
}

export const accountDeleted = ({ name }: { name: string }) => ({
  subject: accountDeletedSubject,
  react: <AccountDeleted {...{ name }} />,
});
