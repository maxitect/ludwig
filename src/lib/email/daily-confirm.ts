import "server-only";
import { signedId } from "./signed-id";

/** Proves a confirmation email was sent for this address. Opening the link only asks; the Confirm button's POST records it. */
export const { create: createDailyConfirmToken, read: readDailyConfirmToken } = signedId("daily-confirm");

export const dailyConfirmUrl = (baseUrl: string, subscriberId: string) =>
  `${baseUrl}/daily-email/confirm?token=${createDailyConfirmToken(subscriberId)}`;
