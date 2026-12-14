/** Limiter keys for account actions end in the user id, so deleting the account can clear them. */
export const ACCOUNT_LIMIT_PREFIX = "account:";
export const EXPORT_LIMIT = { windowSeconds: 60 * 60, max: 5 };
export const DELETE_LIMIT = { windowSeconds: 15 * 60, max: 5 };
export const EMAIL_CHANGE_LIMIT = { windowSeconds: 15 * 60, max: 3 };

export const accountLimitKey = (
  action: "export" | "delete" | "email" | "feedback",
  userId: string,
) =>
  `${ACCOUNT_LIMIT_PREFIX}${action}:${userId}`;

export const ACCOUNT_DELETED_PATH = "/account-deleted";
export const EXPORT_PATH = "/api/account/export";

/** An expired session or verification row is useless, and Better Auth only removes one when its token is presented again. */
export const LIMITER_RETENTION_HOURS = 24;
