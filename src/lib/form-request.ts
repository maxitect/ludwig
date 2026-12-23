import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { env } from "@/env";
import { authBaseURL } from "@/lib/auth";

/** Keyed, so a limiter row cannot be matched to an address or a client without the secret. */
export const limitKey = (prefix: string, scope: "ip" | "address", value: string) =>
  `${prefix}${scope}:${createHmac("sha256", env.BETTER_AUTH_SECRET).update(value).digest("base64url")}`;

/** The client of a Server Action's request, and the origin to build its emails' links on. */
export async function requestOrigin() {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  return {
    client: forwarded || requestHeaders.get("x-real-ip") || "unknown",
    origin:
      authBaseURL ??
      requestHeaders.get("origin") ??
      `${requestHeaders.get("x-forwarded-proto") ?? "http"}://${host}`,
  };
}
