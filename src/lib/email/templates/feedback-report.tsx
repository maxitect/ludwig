import "server-only";
import { Text } from "react-email";
import { EmailButton, EmailLayout, EmailParagraph } from "../layout";

type FeedbackReportProps = {
  puzzleTitle: string;
  typeName: string;
  reason: string;
  note: string;
  url: string;
};

export function FeedbackReport({
  puzzleTitle,
  typeName,
  reason,
  note,
  url,
}: FeedbackReportProps) {
  return (
    <EmailLayout preview={`${puzzleTitle}: ${reason}`}>
      <EmailParagraph>
        A player reported a problem with {puzzleTitle} ({typeName}).
      </EmailParagraph>
      <EmailParagraph>Reason: {reason}</EmailParagraph>
      <Text style={{ fontSize: "16px", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
        {note}
      </Text>
      <EmailButton href={url}>Open the reports.</EmailButton>
    </EmailLayout>
  );
}

export const feedbackReport = (props: FeedbackReportProps) => ({
  subject: `Puzzle report: ${props.puzzleTitle}`,
  react: <FeedbackReport {...props} />,
});
