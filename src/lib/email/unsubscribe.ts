import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/env";

export const unsubscribeKinds = ["digest", "streak", "trail", "daily"] as const;
export type UnsubscribeKind = (typeof unsubscribeKinds)[number];

const sign = (payload: string) =>
  createHmac("sha256", env.BETTER_AUTH_SECRET)
    .update(`unsubscribe:${payload}`)
    .digest("base64url");

/** A link token that proves the email was sent for this subject and kind, so no session or bare id is needed. The subject is a user id, for `trail` a reminder id and for `daily` a subscriber id. */
export function createUnsubscribeToken(userId: string, kind: UnsubscribeKind) {
  const payload = Buffer.from(`${userId}.${kind}`).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readUnsubscribeToken(token: string) {
  const [payload, signature, ...rest] = token.split(".");
  if (!payload || !signature || rest.length) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return null;
  }
  const [userId, kind] = Buffer.from(payload, "base64url")
    .toString()
    .split(".");
  // Digest links already sent name it `favourites`.
  const current = kind === "favourites" ? "digest" : kind;
  const known = unsubscribeKinds.find((candidate) => candidate === current);
  return userId && known ? { userId, kind: known } : null;
}

export function unsubscribeUrl(
  baseUrl: string,
  userId: string,
  kind: UnsubscribeKind,
) {
  return `${baseUrl}/unsubscribe?token=${createUnsubscribeToken(userId, kind)}`;
}

/** For the mail client's own unsubscribe button, which posts here (RFC 8058). */
export const oneClickUrl = (baseUrl: string, userId: string, kind: UnsubscribeKind) =>
  `${baseUrl}/api/unsubscribe?token=${createUnsubscribeToken(userId, kind)}`;
