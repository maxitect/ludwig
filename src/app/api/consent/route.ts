import { CONSENT_IP_LIMIT, EVENTS_LIMIT_PREFIX } from "@/config/analytics";
import { analyticsRequest, readSmallJson } from "@/lib/analytics-request";
import {
  forgetVisitor,
  grantConsent,
  withdrawConsent,
} from "@/lib/data/analytics";
import { unlessDatabaseDown } from "@/lib/data/database-down";
import { takeRateLimit } from "@/lib/data/rate-limit";
import { consentSchema } from "@/lib/forms/analytics";

const noContent = () => new Response(null, { status: 204 });

/** Records the visitor's choice: grant adds the visitor and a record, withdraw deletes the visitor, forget deletes everything held about it. */
export function POST(request: Request) {
  return unlessDatabaseDown(() => store(request), new Response(null, { status: 503 }));
}

async function store(request: Request) {
  const { isBot, limitKey } = analyticsRequest(
    request,
    `${EVENTS_LIMIT_PREFIX}consent:`,
  );
  if (isBot) return noContent();
  const parsed = consentSchema.safeParse(await readSmallJson(request));
  if (!parsed.success) return new Response(null, { status: 400 });
  if (!(await takeRateLimit(limitKey, CONSENT_IP_LIMIT))) {
    return new Response(null, { status: 429 });
  }
  const { action, visitorId, noticeVersion } = parsed.data;
  if (action === "grant") await grantConsent(visitorId, noticeVersion);
  else if (action === "withdraw") await withdrawConsent(visitorId, noticeVersion);
  else await forgetVisitor(visitorId);
  return noContent();
}
