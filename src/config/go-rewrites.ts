/**
 * The targets whose card a `/go/<tag>?to=` link carries. A link-preview crawler runs no script, so the server
 * has to name the target: each is rewritten to a page of its own under the tag, static and cached like any
 * other. The address in the browser stays `/go/<tag>`, so analytics still counts one path per tag.
 */
const SEGMENT = "[a-z0-9-]+";

const TARGETS = [
  { to: `/puzzles/(?<type>${SEGMENT})/(?<slug>${SEGMENT})`, segments: "puzzles/:type/:slug" },
  { to: `/puzzles/(?<type>${SEGMENT})`, segments: "puzzles/:type" },
  { to: "/(?<page>snowed-in)", segments: ":page" },
];

export const goRewrites = TARGETS.map(({ to, segments }) => ({
  source: "/go/:tag",
  has: [{ type: "query" as const, key: "to", value: to }],
  destination: `/go/:tag/${segments}`,
}));
