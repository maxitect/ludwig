/** What a reason can be about: one puzzle, or a puzzle type or the whole site. */
export const FEEDBACK_SUBJECTS = ["puzzle", "general"] as const;

/** Seeded into `feedback_reasons` in this order. */
export const FEEDBACK_REASONS = [
  { key: "puzzle-answer", subject: "puzzle", label: "Wrong answer or more than one answer" },
  { key: "puzzle-wording", subject: "puzzle", label: "Clue or wording" },
  { key: "puzzle-display", subject: "puzzle", label: "Display or controls" },
  { key: "puzzle-other", subject: "puzzle", label: "Other" },
  { key: "bug", subject: "general", label: "Bug" },
  { key: "idea", subject: "general", label: "Idea" },
  { key: "other", subject: "general", label: "Other" },
] as const;

/** The admin page's subject filter. */
export const FEEDBACK_FILTER_SUBJECTS = ["puzzle", "type", "site"] as const;
export type FeedbackFilterSubject = (typeof FEEDBACK_FILTER_SUBJECTS)[number];

export type FeedbackReason = (typeof FEEDBACK_REASONS)[number]["key"];
export const FEEDBACK_REASON_KEYS = FEEDBACK_REASONS.map(({ key }) => key) as [
  FeedbackReason,
  ...FeedbackReason[],
];

export const reasonsFor = (subject: (typeof FEEDBACK_SUBJECTS)[number]) =>
  FEEDBACK_REASONS.filter((reason) => reason.subject === subject);

export const reasonLabel = (key: string) =>
  FEEDBACK_REASONS.find((reason) => reason.key === key)?.label ?? key;

/** The one reason that emails the owner at once. */
export const URGENT_REASON: FeedbackReason = "puzzle-answer";

export const FEEDBACK_PATH = "/feedback";
export const FEEDBACK_BODY_MAX = 2000;
export const REPLY_EMAIL_MAX = 254;
export const FEEDBACK_LIMIT = { windowSeconds: 60 * 60, max: 5 };
export const FEEDBACK_LIMIT_PREFIX = "feedback:";
export const FEEDBACK_RETENTION_YEARS = 2;
