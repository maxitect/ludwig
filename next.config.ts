import { withSentryConfig } from "@sentry/nextjs/config";
import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";
import { goRewrites } from "./src/config/go-rewrites";

const nextConfig: NextConfig = {
  cacheComponents: true,
  serverExternalPackages: ["@resvg/resvg-js"],
  outputFileTracingIncludes: {
    "/api/cron/*": ["src/app/\\(app\\)/snowed-in/opengraph-image.png"],
  },
  partialPrefetching: false,
  async rewrites() {
    return { beforeFiles: goRewrites, afterFiles: [], fallback: [] };
  },
  /** Old addresses of renamed puzzles. */
  async redirects() {
    return [
      {
        source: "/puzzles/spot-difference/room-12",
        destination: "/puzzles/spot-difference/the-state-bedchamber",
        permanent: true,
      },
    ];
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
