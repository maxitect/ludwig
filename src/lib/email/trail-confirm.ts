import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/env";

const sign = (payload: string) =>
  createHmac("sha256", env.BETTER_AUTH_SECRET)
    .update(`trail-confirm:${payload}`)
    .digest("base64url");

/** Proves a confirmation email was sent for this reminder row. Opening the link only asks; the Confirm button's POST records it. */
export function createTrailConfirmToken(reminderId: string) {
  const payload = Buffer.from(reminderId).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readTrailConfirmToken(token: string) {
  const [payload, signature, ...rest] = token.split(".");
  if (!payload || !signature || rest.length) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return null;
  }
  return Buffer.from(payload, "base64url").toString() || null;
}

export const trailConfirmUrl = (baseUrl: string, reminderId: string) =>
  `${baseUrl}/snowed-in/confirm?token=${createTrailConfirmToken(reminderId)}`;
