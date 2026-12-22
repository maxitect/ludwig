/** The production origin: canonical URLs, the sitemap and link previews always name it, on previews too. */
export const SITE_URL = "https://ludwigpuzzles.com";

/** The origin as printed on paper, for a solver to type in. */
export const SITE_HOST = new URL(SITE_URL).host;

/** A search description that ends by saying what the site is, so a result never reads as the BBC's own. */
export const fanSiteDescription = (lead: string) =>
  `${lead} A free, unofficial fan site for the BBC drama Ludwig.`;

/** The project's Web Analytics tab: page views and referrers are read there, not copied in. */
export const VERCEL_ANALYTICS_URL = "https://vercel.com/maxitects-projects/ludwig/analytics";

/** A puzzle type's name as a noun phrase in mid-sentence: a leading "The" goes lower case, and the noun is added unless the name ends in "puzzle". */
const typeNoun = (typeName: string, plural: boolean) => {
  const named = typeName.replace(/^The /, (match) => match.toLowerCase());
  if (/puzzle$/i.test(typeName)) return named;
  return `${named} ${plural ? "puzzles" : "puzzle"}`;
};

export const withArticle = (typeName: string) => {
  const noun = typeNoun(typeName, false);
  if (typeName.startsWith("The ")) return noun;
  return `${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun}`;
};

/** Search title and description for one puzzle: the first sentence says it is a puzzle played here and stands alone. */
export const puzzleSnippet = (title: string, typeName: string, typeDescription: string) => ({
  title: `${title}: play ${withArticle(typeName)} online`,
  description: fanSiteDescription(
    `Play ${title}, ${withArticle(typeName)}, free online. ${typeDescription}`,
  ),
});

/** Search title and description for a puzzle type's page. */
export const typeSnippet = (typeName: string, typeDescription: string) => ({
  title: `${typeName}: puzzles to play online`,
  description: fanSiteDescription(`Play ${typeNoun(typeName, true)} free online. ${typeDescription}`),
});
