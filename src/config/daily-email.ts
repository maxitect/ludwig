/** The morning email's form, for a player without an account: the same limits as the trail reminder's (T188). */
export const DAILY_EMAIL_IP_LIMIT = { windowSeconds: 15 * 60, max: 5 };
export const DAILY_EMAIL_ADDRESS_LIMIT = { windowSeconds: 24 * 60 * 60, max: 1 };
export const DAILY_EMAIL_LIMIT_PREFIX = "daily-email:";
export const DAILY_EMAIL_PENDING_DAYS = 7;
