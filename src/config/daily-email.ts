/** The morning email's form, for a player without an account: the same limits as the trail reminder's (T188). */
export const DAILY_EMAIL_IP_LIMIT = { windowSeconds: 15 * 60, max: 5 };
export const DAILY_EMAIL_ADDRESS_LIMIT = { windowSeconds: 24 * 60 * 60, max: 1 };
/**
 * The site may send 100 emails a day in all (the Resend plan), and sign-ups, password resets, the digest and the
 * streak nudge need theirs. So the form takes this many requests a day from everyone together, and a morning's run
 * sends this many at most. Raise both with the plan.
 */
export const DAILY_EMAIL_TOTAL_LIMIT = { windowSeconds: 24 * 60 * 60, max: 25 };
export const DAILY_EMAIL_MAX_SENDS = 40;
export const DAILY_EMAIL_LIMIT_PREFIX = "daily-email:";
export const DAILY_EMAIL_PENDING_DAYS = 7;
