import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/dev",
        "/api",
        "/sign-in",
        "/sign-up",
        "/forgot-password",
        "/reset-password",
        "/verified",
        "/settings",
        "/unsubscribe",
        "/unsubscribed",
        "/snowed-in/confirm",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
