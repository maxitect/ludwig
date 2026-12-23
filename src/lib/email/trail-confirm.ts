import "server-only";
import { signedId } from "./signed-id";

/** Proves a confirmation email was sent for this reminder row. Opening the link only asks; the Confirm button's POST records it. */
export const { create: createTrailConfirmToken, read: readTrailConfirmToken } = signedId("trail-confirm");

export const trailConfirmUrl = (baseUrl: string, reminderId: string) =>
  `${baseUrl}/snowed-in/confirm?token=${createTrailConfirmToken(reminderId)}`;
