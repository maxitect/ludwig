import { getSessionCookie } from "better-auth/cookies";
import {
  DEVICE_TYPES,
  EVENTS_IP_LIMIT,
  EVENTS_LIMIT_PREFIX,
  JOURNEY_BODY_BYTES,
} from "@/config/analytics";
import { analyticsRequest, readSmallJson } from "@/lib/analytics-request";
import { recordEvent, recordJourney } from "@/lib/data/analytics";
import { unlessDatabaseDown } from "@/lib/data/database-down";
import { takeRateLimit } from "@/lib/data/rate-limit";
import { eventSchema } from "@/lib/forms/analytics";
import { journeyRows } from "@/utils/journey";

const noContent = () => new Response(null, { status: 204 });

const COUNTRY = /^[A-Z]{2}$/;
const DEFAULT_BODY_BYTES = 2048;

/**
 * Stores one play event, or one visit's entry and page steps as a batch (which needs a visitor and counts once against the
 * limit). Anonymous unless the body carries a visitor id. `signed_in` is whether a session cookie came with it, the same
 * optimistic check as `proxy.ts`. A bot gets 204 and nothing is stored; the IP address and user agent are used for the
 * limiter key and the device type only, and never kept.
 */
export function POST(request: Request) {
  return unlessDatabaseDown(() => store(request), new Response(null, { status: 503 }));
}

async function store(request: Request) {
  const { agent, isBot, limitKey } = analyticsRequest(request, EVENTS_LIMIT_PREFIX);
  if (isBot) return noContent();
  const body = await readSmallJson(request, JOURNEY_BODY_BYTES);
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return new Response(null, { status: 400 });
  const { data } = parsed;
  if (data.kind !== "journey" && JSON.stringify(body).length > DEFAULT_BODY_BYTES) {
    return new Response(null, { status: 400 });
  }
  if (!(await takeRateLimit(limitKey, EVENTS_IP_LIMIT))) {
    return new Response(null, { status: 429 });
  }
  const country = request.headers.get("x-vercel-ip-country");
  const deviceType: (typeof DEVICE_TYPES)[number] =
    agent.device.type === "mobile" || agent.device.type === "tablet"
      ? agent.device.type
      : DEVICE_TYPES[0];
  const context = {
    signedIn: Boolean(getSessionCookie(request)),
    country: country && COUNTRY.test(country) ? country : null,
    deviceType,
    standalone: data.standalone ?? false,
  };
  if (data.kind === "journey") {
    const stored = await recordJourney(data.visitorId, journeyRows(data), context);
    return stored ? noContent() : new Response(null, { status: 404 });
  }
  const landing = "utmSource" in data ? data : null;
  const stored = await recordEvent({
    ...context,
    id: "id" in data ? data.id : undefined,
    kindKey: data.kind,
    puzzleId: "puzzleId" in data ? data.puzzleId : null,
    visitorId: ("visitorId" in data && data.visitorId) || null,
    utmSource: landing?.utmSource ?? null,
    utmMedium: landing?.utmMedium ?? null,
    utmCampaign: landing?.utmCampaign ?? null,
  });
  return stored ? noContent() : new Response(null, { status: 404 });
}
