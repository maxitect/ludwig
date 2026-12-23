import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/env";

/** A link token proving an email was sent for one row. The scope keeps a token for one purpose from serving another. */
export function signedId(scope: string) {
  const sign = (payload: string) =>
    createHmac("sha256", env.BETTER_AUTH_SECRET).update(`${scope}:${payload}`).digest("base64url");
  return {
    create(id: string) {
      const payload = Buffer.from(id).toString("base64url");
      return `${payload}.${sign(payload)}`;
    },
    read(token: string) {
      const [payload, signature, ...rest] = token.split(".");
      if (!payload || !signature || rest.length) return null;
      const expected = Buffer.from(sign(payload));
      const given = Buffer.from(signature);
      if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
      return Buffer.from(payload, "base64url").toString() || null;
    },
  };
}
