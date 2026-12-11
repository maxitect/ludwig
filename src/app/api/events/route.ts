import { getSessionCookie } from "better-auth/cookies";
import { DEVICE_TYPES, EVENTS_IP_LIMIT, EVENTS_LIMIT_PREFIX } from "@/config/analytics";
import { analyticsRequest, readSmallJson } from "@/lib/analytics-request";
import { recordEvent } from "@/lib/data/analytics";
import { takeRateLimit } from "@/lib/data/rate-limit";
import { eventSchema } from "@/lib/forms/analytics";

const noContent = () => new Response(null, { status: 204 });

const COUNTRY = /^[A-Z]{2}$/;

/**
 * Stores one play event. Anonymous unless the body carries a visitor id. `signed_in` is whether a session cookie came with it, the same optimistic check as `proxy.ts`. A bot gets 204 and nothing is stored;
 * the IP address and user agent are used for the limiter key and the device type only, and never kept.
 */
export async function POST(request: Request) {
  const { agent, isBot, limitKey } = analyticsRequest(request, EVENTS_LIMIT_PREFIX);
  if (isBot) return noContent();
  const parsed = eventSchema.safeParse(await readSmallJson(request));
  if (!parsed.success) return new Response(null, { status: 400 });
  if (!(await takeRateLimit(limitKey, EVENTS_IP_LIMIT))) {
    return new Response(null, { status: 429 });
  }
  const { data } = parsed;
  const country = request.headers.get("x-vercel-ip-country");
  const deviceType = agent.device.type === "mobile" || agent.device.type === "tablet"
    ? agent.device.type
    : DEVICE_TYPES[0];
  const landing = "utmSource" in data ? data : null;
  const stored = await recordEvent({
    kindKey: data.kind,
    puzzleId: "puzzleId" in data ? data.puzzleId : null,
    visitorId: data.visitorId ?? null,
    signedIn: Boolean(getSessionCookie(request)),
    country: country && COUNTRY.test(country) ? country : null,
    deviceType,
    utmSource: landing?.utmSource ?? null,
    utmMedium: landing?.utmMedium ?? null,
    utmCampaign: landing?.utmCampaign ?? null,
  });
  return stored ? noContent() : new Response(null, { status: 404 });
}
