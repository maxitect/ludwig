/** The production origin: canonical URLs, the sitemap and link previews always name it, on previews too. */
export const SITE_URL = "https://ludwigpuzzles.com";

/** A search description that ends by saying what the site is, so a result never reads as the BBC's own. */
export const fanSiteDescription = (lead: string) =>
  `${lead} A free, unofficial fan site for the BBC drama Ludwig.`;

/** The project's Web Analytics tab: page views and referrers are read there, not copied in. */
export const VERCEL_ANALYTICS_URL = "https://vercel.com/maxitects-projects/ludwig/analytics";
