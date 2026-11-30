import type { MetadataRoute } from "next";
import { isTrailTeaserOpen } from "@/lib/data/trail";

const SITE_URL = "https://ludwigpuzzles.com";

const publicRoutes = [
  "/",
  "/puzzles",
  "/reverse-chess",
  "/gears",
  "/this-week",
  "/about",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = (await isTrailTeaserOpen())
    ? [...publicRoutes, "/snowed-in"]
    : publicRoutes;
  return routes.map((route) => ({ url: `${SITE_URL}${route}` }));
}
