import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  cacheLife: {
    unpublished: { stale: 60, revalidate: 60, expire: 300 },
  },
  /** Self-hosted only: `next start` sends RSC responses with a bare `stale-while-revalidate` that Chrome revalidates in the background and never finishes. Vercel already sends browsers `max-age=0, must-revalidate`, and passing this value through would let its CDN cache them. */
  async headers() {
    return [
      ...(process.env.VERCEL
        ? []
        : [
            {
              source: "/:path*",
              has: [{ type: "header" as const, key: "rsc" }],
              headers: [
                {
                  key: "Cache-Control",
                  value:
                    "public, max-age=0, must-revalidate, s-maxage=3600, stale-while-revalidate=82800",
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

export default withSerwist(nextConfig);
