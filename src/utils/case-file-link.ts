const PREFIX = "#case-";

/** A link to the Desk with a case file taken out of its drawer. */
export const caseFileHref = (slug: string) => `/${PREFIX}${slug}`;

export const caseSlugInHash = (hash: string) => (hash.startsWith(PREFIX) ? hash.slice(PREFIX.length) : null);
