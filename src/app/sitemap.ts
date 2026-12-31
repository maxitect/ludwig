import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { SITE_URL } from "@/config/site";
import { getSitemapPuzzles } from "@/lib/data/catalogue";
import { isTrailTeaserOpen } from "@/lib/data/trail";
import { untilLondonMidnight } from "@/utils/london-time";

const publicRoutes = [
  "/",
  "/puzzles",
  "/reverse-chess",
  "/gears",
  "/this-week",
  "/print",
  "/about",
  "/about/how-its-made",
  "/ludwig-puzzles",
];

const latest = (dates: (Date | null)[]) =>
  dates.reduce<Date | undefined>(
    (newest, date) => (date && (!newest || date > newest) ? date : newest),
    undefined,
  );

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife(untilLondonMidnight(new Date()));
  const [teaserOpen, types] = await Promise.all([isTrailTeaserOpen(), getSitemapPuzzles()]);
  const routes = teaserOpen ? [...publicRoutes, "/snowed-in"] : publicRoutes;
  return [
    ...routes.map((route) => ({ url: `${SITE_URL}${route}` })),
    ...types.flatMap(({ key, puzzles }) => [
      {
        url: `${SITE_URL}/puzzles/${key}`,
        lastModified: latest(puzzles.map(({ publishedAt }) => publishedAt)),
      },
      ...puzzles.map(({ slug, publishedAt }) => ({
        url: `${SITE_URL}/puzzles/${key}/${slug}`,
        lastModified: publishedAt ?? undefined,
      })),
    ]),
  ];
}
