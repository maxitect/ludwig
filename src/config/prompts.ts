/**
 * The lines that ask something of a player (T306, SPEC section 4.5), in the order one is chosen when several could
 * show. `signUp` marks those that lead to the sign-up form: they alone have a `signed_up` event.
 */
export const PROMPTS = [
  { id: "streak", signUp: true },
  { id: "resume", signUp: true },
  { id: "daily_email", signUp: true },
  { id: "solves", signUp: true },
  { id: "casebook", signUp: true },
  { id: "account_email", signUp: false },
] as const;

export type PromptId = (typeof PROMPTS)[number]["id"];
export type SignUpPromptId = Extract<(typeof PROMPTS)[number], { signUp: true }>["id"];
/** The one line the install offer (T308) takes in the same rule. */
export const INSTALL_PROMPT = "install";

export const SOLVES_BEFORE_PROMPT = 3;
export const STREAK_BEFORE_PROMPT = 2;
/** London days since a puzzle was begun for a solve to count as coming back to it. */
export const RESUMED_AFTER_DAYS = 2;

export const PROMPTS_STORAGE_KEY = "ludwig:prompts";

/** The `?from=` of a link to the sign-up form in the morning's email to an address without an account. */
export const FROM_DAILY_EMAIL = "daily_email";
