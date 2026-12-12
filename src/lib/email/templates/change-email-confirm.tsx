import "server-only";
import { EmailButton, EmailLayout, EmailParagraph } from "../layout";

export const changeEmailConfirmSubject = "Confirm a change of email address";

type Props = { name: string; newEmail: string; url: string };

export function ChangeEmailConfirm({ name, newEmail, url }: Props) {
  return (
    <EmailLayout preview="Confirm the change to move your account.">
      <EmailParagraph>
        Hello {name}. Someone asked to change the email address on this
        account to {newEmail}. If that was you, use the button below, and we
        will then send a link to the new address to finish. If not, ignore
        this email and nothing will change. You may want to change your
        password.
      </EmailParagraph>
      <EmailButton href={url}>Confirm the change</EmailButton>
    </EmailLayout>
  );
}

export const changeEmailConfirm = (props: Props) => ({
  subject: changeEmailConfirmSubject,
  react: <ChangeEmailConfirm {...props} />,
});
