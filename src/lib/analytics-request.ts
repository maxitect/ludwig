import "server-only";
import { createHmac } from "node:crypto";
import { userAgent } from "next/server";
import { env } from "@/env";

/** The request's client as a keyed hash for the limiter, and whether its user agent is a known bot. No address or agent is kept. */
export function analyticsRequest(request: Request, scope: string) {
  const agent = userAgent(request);
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const client = forwarded || request.headers.get("x-real-ip") || "unknown";
  return {
    agent,
    isBot: agent.isBot || !agent.ua,
    limitKey: `${scope}${createHmac("sha256", env.BETTER_AUTH_SECRET).update(client).digest("base64url")}`,
  };
}

const MAX_BODY_BYTES = 2048;

/** The JSON body, or null when it is too large or not JSON. `maxBytes` is raised only for the one shape that needs it. */
export async function readSmallJson(
  request: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<unknown> {
  const text = await request.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
