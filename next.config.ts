import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  serverExternalPackages: ["@resvg/resvg-js"],
  outputFileTracingIncludes: {
    "/api/cron/*": ["src/app/\\(app\\)/snowed-in/opengraph-image.png"],
  },
  partialPrefetching: false,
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
        source: "/admin",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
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

export default withSerwist(nextConfig);
