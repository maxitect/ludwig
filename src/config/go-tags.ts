/**
 * Tags for `/go/<tag>` links. Web Analytics on the Hobby plan counts only paths, so each tag is its own path.
 * Tags are opaque slugs: never a person's name, an email address or an organisation.
 */
export const GO_TAGS = [
  "share-daily",
  "share-solve",
  "share-trail",
  "bsky-trail",
  "hn",
  "reddit-puzzles",
  "reddit-tv",
  "tv-forum",
  "crossword-blog",
  "reddit-puzzles-made",
  "reddit-crossword",
  "reddit-chess",
  "print",
] as const;

export type GoTag = (typeof GO_TAGS)[number];

export function isGoTag(tag: string): tag is GoTag {
  return (GO_TAGS as readonly string[]).includes(tag);
}

/** A tagged link to a same-origin path. */
export function goPath(tag: GoTag, to: string) {
  return `/go/${tag}?to=${encodeURIComponent(to)}`;
}
