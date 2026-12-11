import "server-only";
import { Hr, Section, Text } from "react-email";
import type { handPostedCopy, TrailOccasion } from "@/config/trail-posts";
import { EmailLayout, EmailParagraph } from "../layout";
import { EMAIL_COLOURS } from "../tokens";

type TrailOwnerProps = {
  occasion: TrailOccasion;
  communities: ReturnType<typeof handPostedCopy>;
};

export const trailOwnerSubject = (occasion: TrailOccasion) =>
  occasion === "opening"
    ? "Trail posts to paste: the first clue is open"
    : "Trail posts to paste: the special airs tonight";

const pre = { whiteSpace: "pre-wrap" as const, fontSize: "16px", lineHeight: 1.5 };

export function TrailOwner({ occasion, communities }: TrailOwnerProps) {
  return (
    <EmailLayout preview="Ready-to-paste posts, one per community.">
      <EmailParagraph>
        {occasion === "opening"
          ? "The first clue of The Snowed-In Case is open."
          : "The special airs tonight and every clue is open."}{" "}
        The Bluesky account posts for itself. These communities are posted by
        hand: each has its own tagged link, so keep the link as it is.
      </EmailParagraph>
      {communities.map(({ name, rule, title, body }) => (
        <Section key={name}>
          <Hr style={{ borderColor: EMAIL_COLOURS.crayon }} />
          <Text style={{ fontSize: "16px", fontWeight: "bold" }}>{name}</Text>
          <Text style={{ fontSize: "14px", color: EMAIL_COLOURS.crayon }}>
            Rule: {rule}
          </Text>
          <Text style={pre}>Title: {title}</Text>
          <Text style={pre}>{body}</Text>
        </Section>
      ))}
    </EmailLayout>
  );
}

export const trailOwner = (props: TrailOwnerProps) => ({
  subject: trailOwnerSubject(props.occasion),
  react: <TrailOwner {...props} />,
});
