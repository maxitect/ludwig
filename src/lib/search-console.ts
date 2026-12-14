import "server-only";
import { createSign } from "node:crypto";
import { z } from "zod";
import {
  INDEX_VERDICTS,
  SEARCH_CONSOLE_SITE,
  SEARCH_CONSOLE_SITEMAP,
  SEARCH_REQUEST_TIMEOUT_MS,
} from "@/config/search-console";
import type { serviceAccountKeySchema } from "@/env";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const SITE_PATH = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SEARCH_CONSOLE_SITE)}`;
const INSPECT_URL = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect";

export type ServiceAccountKey = z.infer<typeof serviceAccountKeySchema>;

/** Carries only the operation and status: a response body can repeat a query, an address or a key id. */
export class SearchConsoleError extends Error {
  constructor(operation: string, status: number) {
    super(`Search Console ${operation} failed with status ${status}`);
    this.name = "SearchConsoleError";
  }
}

export const searchRowSchema = z.object({
  keys: z.array(z.string()).optional(),
  clicks: z.number(),
  impressions: z.number(),
  position: z.number(),
});
export type SearchRow = z.infer<typeof searchRowSchema>;

const querySchema = z.object({ rows: z.array(searchRowSchema).default([]) });

const sitemapSchema = z.object({
  lastSubmitted: z.iso.datetime({ offset: true }).optional(),
  lastDownloaded: z.iso.datetime({ offset: true }).optional(),
  isPending: z.boolean().default(false),
  errors: z.coerce.number().int().default(0),
  warnings: z.coerce.number().int().default(0),
  contents: z
    .array(z.object({ type: z.string(), submitted: z.coerce.number().int().default(0) }))
    .default([]),
});
export type SitemapStatus = z.infer<typeof sitemapSchema>;

const inspectionSchema = z.object({
  inspectionResult: z.object({
    indexStatusResult: z.object({
      verdict: z.enum(INDEX_VERDICTS).default("VERDICT_UNSPECIFIED"),
      coverageState: z.string().default("Unknown"),
      googleCanonical: z.string().optional(),
      lastCrawlTime: z.iso.datetime({ offset: true }).optional(),
    }),
  }),
});
export type Inspection = z.infer<typeof inspectionSchema>["inspectionResult"]["indexStatusResult"];

export type SearchQuery = {
  startDate: string;
  endDate: string;
  dimensions?: ("date" | "query" | "page" | "country" | "device")[];
  rowLimit: number;
  startRow: number;
};

const base64Url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** The signed JWT a service account exchanges for an access token. */
export function serviceAccountAssertion(key: ServiceAccountKey, now: Date) {
  const issued = Math.floor(now.getTime() / 1000);
  const unsigned = `${base64Url({ alg: "RS256", typ: "JWT" })}.${base64Url({
    iss: key.client_email,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat: issued,
    exp: issued + 3600,
  })}`;
  return `${unsigned}.${createSign("RSA-SHA256").update(unsigned).sign(key.private_key, "base64url")}`;
}

/** The three read-only Search Console calls, sharing one access token. */
export function createSearchConsole(key: ServiceAccountKey) {
  let token: Promise<string> | undefined;

  async function send(operation: string, url: string, init: RequestInit) {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(SEARCH_REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new SearchConsoleError(operation, response.status);
    return response.json() as Promise<unknown>;
  }

  const accessToken = async () => {
    const body = await send("token", TOKEN_URL, {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: serviceAccountAssertion(key, new Date()),
      }),
    });
    return z.object({ access_token: z.string() }).parse(body).access_token;
  };

  async function call(operation: string, url: string, body?: object) {
    token ??= accessToken();
    return send(operation, url, {
      method: body ? "POST" : "GET",
      headers: {
        authorization: `Bearer ${await token}`,
        ...(body && { "content-type": "application/json" }),
      },
      body: body && JSON.stringify(body),
    });
  }

  return {
    async query(query: SearchQuery) {
      const body = { ...query, type: "web", dataState: "final" };
      return querySchema.parse(await call("searchanalytics.query", `${SITE_PATH}/searchAnalytics/query`, body))
        .rows;
    },
    async sitemap() {
      const url = `${SITE_PATH}/sitemaps/${encodeURIComponent(SEARCH_CONSOLE_SITEMAP)}`;
      return sitemapSchema.parse(await call("sitemaps.get", url));
    },
    async inspect(inspectionUrl: string) {
      const body = { inspectionUrl, siteUrl: SEARCH_CONSOLE_SITE, languageCode: "en-GB" };
      return inspectionSchema.parse(await call("urlInspection.index.inspect", INSPECT_URL, body))
        .inspectionResult.indexStatusResult;
    },
  };
}

export type SearchConsole = ReturnType<typeof createSearchConsole>;
