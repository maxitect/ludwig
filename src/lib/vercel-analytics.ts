import "server-only";
import { z } from "zod";
import {
  VERCEL_PROJECT_ID,
  VERCEL_TEAM_ID,
  WEB_ANALYTICS_ROW_LIMIT,
  type WebDimension,
} from "@/config/analytics";

export type WebBy = "day" | "requestPath" | WebDimension;

const responseSchema = z.object({
  data: z.array(
    z.object({
      visitors: z.number(),
      pageviews: z.number(),
      requestPath: z.string().optional(),
      referrerHostname: z.string().optional(),
      country: z.string().optional(),
      deviceType: z.string().optional(),
      osName: z.string().optional(),
      browserName: z.string().optional(),
      route: z.string().optional(),
    }),
  ),
});
export type WebRow = z.infer<typeof responseSchema>["data"][number];

/**
 * One day's page views grouped by `by`, from Vercel's `GET /v1/query/web-analytics/visits/aggregate`, production
 * only, with an access token for the team as the bearer. The day is the API's UTC bucket. The token is never logged.
 */
export async function fetchWebAnalytics(
  token: string,
  day: string,
  by: WebBy,
): Promise<WebRow[]> {
  const params = new URLSearchParams({
    projectId: VERCEL_PROJECT_ID,
    teamId: VERCEL_TEAM_ID,
    since: `${day}T00:00:00Z`,
    until: `${day}T${by === "day" ? "00" : "23"}:00:00Z`,
    by,
    environment: "production",
  });
  if (by !== "day") params.set("limit", String(WEB_ANALYTICS_ROW_LIMIT));
  const response = await fetch(
    `https://api.vercel.com/v1/query/web-analytics/visits/aggregate?${params}`,
    { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" },
  );
  if (!response.ok) {
    throw new Error(`Vercel Web Analytics answered ${response.status} for ${by}`);
  }
  return responseSchema.parse(await response.json()).data;
}
