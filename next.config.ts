import { withSentryConfig } from "@sentry/nextjs/config";
import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";
import { goRewrites } from "./src/config/go-rewrites";

/** The link-preview crawlers the firewall lets through (T265) that Next's own list lacks. */
const PREVIEW_CRAWLERS = "meta-externalagent|Facebot|TelegramBot|Bluesky|Cardyb|Mastodon|Pinterestbot|Embedly|OpenGraph\\.io";

const nextConfig: NextConfig = {
  cacheComponents: true,
  serverExternalPackages: ["@resvg/resvg-js"],
  outputFileTracingIncludes: {
    "/api/cron/*": ["src/app/\\(app\\)/snowed-in/opengraph-image.png"],
  },
  partialPrefetching: false,
  /** These get their metadata in `<head>`: a page rendered on request, like a `/go` link's, otherwise streams it after. */
  htmlLimitedBots: new RegExp(`${HTML_LIMITED_BOT_UA_RE.source}|${PREVIEW_CRAWLERS}`, "i"),
  async rewrites() {
    return { beforeFiles: goRewrites, afterFiles: [], fallback: [] };
  },
  cacheLife: {
    unpublished: { stale: 60, revalidate: 60, expire: 300 },
  },
  /** Outside Vercel only: `next start` answers an RSC prefetch with a bare `s-maxage` and `stale-while-revalidate`, which Chrome revalidates in the background and never finishes. This is the header Vercel sends browsers. On Vercel the rule would be passed through and change what its CDN caches. */
  async headers() {
    return [
      ...(process.env.VERCEL
        ? []
        : [
            {
              source: "/:path*",
              has: [
                { type: "header" as const, key: "rsc" },
                { type: "header" as const, key: "next-router-prefetch" },
              ],
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=0, must-revalidate",
                },
              ],
            },
          ]),
      {
        source: "/serwist/:path*",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'",
          },
        ],
      },
    ];
  },
};

const config = withSerwist(nextConfig);

/** Source maps go to Sentry only where the build has its token (production). Elsewhere the config is untouched. */
export default process.env.SENTRY_AUTH_TOKEN
  ? withSentryConfig(config, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      telemetry: false,
      buildTimeInstrumentation: false,
      routeManifestInjection: false,
      suppressOnRouterTransitionStartWarning: true,
      sourcemaps: { deleteSourcemapsAfterUpload: true },
      errorHandler: (error) => console.warn("[sentry] source map upload failed:", error.message),
    })
  : config;
