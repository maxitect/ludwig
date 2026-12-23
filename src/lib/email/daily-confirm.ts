import "server-only";
import { FROM_DAILY_EMAIL } from "@/config/prompts";
import { signedId } from "./signed-id";

/** Proves a confirmation email was sent for this address. Opening the link only asks; the Confirm button's POST records it. */
export const { create: createDailyConfirmToken, read: readDailyConfirmToken } = signedId("daily-confirm");

export const dailyConfirmUrl = (baseUrl: string, subscriberId: string) =>
  `${baseUrl}/daily-email/confirm?token=${createDailyConfirmToken(subscriberId)}`;

/** The sign-up form's address in a morning email. The token shows the box is already chosen, for as long as it is. */
export const dailySignUpPath = (subscriberId: string) =>
  `/sign-up?from=${FROM_DAILY_EMAIL}&token=${createDailyConfirmToken(subscriberId)}`;
