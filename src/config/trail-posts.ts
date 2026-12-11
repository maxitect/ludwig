import { type GoTag, goPath } from "@/config/go-tags";
import { SITE_URL } from "@/config/site";
import {
  currentAirDate,
  SNOWED_IN_DESCRIPTION,
  SNOWED_IN_TITLE,
  stepReleaseDate,
  TRAIL_STEPS,
} from "@/config/trail";

/** The two cron runs that post: the 08:00 UTC digest run and the 17:00 UTC streak-nudge run. */
export type TrailPostRun = "morning" | "evening";

export const TRAIL_POST_HASHTAGS = ["#Ludwig", "#LudwigBBC", "#PuzzleHunt", "#Puzzles"] as const;

const UNOFFICIAL = "A free puzzle trail on an unofficial fan site.";

const trailLink = (tag: GoTag) => `${SITE_URL}${goPath(tag, "/snowed-in")}`;

/** The link card every automated post carries: `/snowed-in`'s own title, description and link-preview image, behind the tagged link. */
export const TRAIL_POST_CARD = {
  uri: trailLink("bsky-trail"),
  title: SNOWED_IN_TITLE,
  description: SNOWED_IN_DESCRIPTION,
};

export type TrailPost = {
  date: string;
  run: TrailPostRun;
  step: number;
  /** Opens the text and appears in no other post, so a repeat run can tell this post is already on the account. */
  marker: string;
  text: (title: string) => string;
};

const withFooter = (body: string) =>
  `${body}\n\n${UNOFFICIAL} ${TRAIL_POST_HASHTAGS.join(" ")}`;

const stepsLeft = (step: number) => {
  const left = TRAIL_STEPS - step;
  if (left === 0) return "It is the last one, on the day of the Ludwig Christmas special.";
  if (left === 1) return "One more to come, on the day of the Ludwig Christmas special.";
  return `${left} more to come, one a day, before the Ludwig Christmas special.`;
};

/**
 * Every automated post of the trail, in order: one each morning a step opens, naming the step (it is public by then),
 * and one in the evening run of the air date. Dates follow `stepReleaseDate` and the air date, never a typed date.
 */
export function trailPosts(airDate = currentAirDate()): TrailPost[] {
  const steps = Array.from({ length: TRAIL_STEPS }, (_, index) => {
    const step = index + 1;
    const marker = `Clue ${step} of ${TRAIL_STEPS}`;
    return {
      date: stepReleaseDate(step, airDate),
      run: "morning" as const,
      step,
      marker,
      text: (title: string) =>
        withFooter(
          `${marker} in The Snowed-In Case is open: ${title}. ${stepsLeft(step)}`,
        ),
    };
  });
  const tonight = "Tonight at 9pm on BBC One";
  return [
    ...steps,
    {
      date: airDate,
      run: "evening",
      step: TRAIL_STEPS,
      marker: tonight,
      text: () =>
        withFooter(
          `${tonight}: the Ludwig Christmas special. All seven clues of The Snowed-In Case are open, so there is still time to name who did it before it starts.`,
        ),
    },
  ];
}

/** True from step 1's release date to the air date, London dates; outside it the runs do nothing. */
export function isTrailPostWindow(today: string, airDate = currentAirDate()) {
  return today >= stepReleaseDate(1, airDate) && today <= airDate;
}

/**
 * The posts a run on London date `today` should make, if not already made: today's morning post on either run
 * (the evening run retries a morning failure), and today's evening post on the evening run only.
 */
export function dueTrailPosts(
  today: string,
  run: TrailPostRun,
  airDate = currentAirDate(),
) {
  if (!isTrailPostWindow(today, airDate)) return [];
  return trailPosts(airDate).filter(
    (post) =>
      post.date === today && (post.run === "morning" || run === "evening"),
  );
}

export type TrailOccasion = "opening" | "airing";

/** The owner's email goes out on step 1's day and on the air date. */
export function trailOccasion(
  today: string,
  airDate = currentAirDate(),
): TrailOccasion | null {
  if (today === stepReleaseDate(1, airDate)) return "opening";
  if (today === airDate) return "airing";
  return null;
}

const handPostedLead: Record<TrailOccasion, string> = {
  opening: `The first clue of The Snowed-In Case is open today, and a new one opens each day until the Ludwig Christmas special. Each clue is a free puzzle, and the last one asks who did it, how and when.`,
  airing: `The Ludwig Christmas special is on tonight at 9pm, and all seven clues of The Snowed-In Case are open. Each clue is a free puzzle, and the last one asks who did it, how and when.`,
};

/**
 * The communities the owner posts to by hand, where automated posting is not allowed. Each has its own tagged link,
 * a reminder of its self-promotion rule, and its title and body for the occasion.
 */
export const HAND_POSTED_COMMUNITIES = [
  {
    tag: "reddit-puzzles",
    name: "Reddit: puzzle community",
    rule: "Reddit asks you to take part beyond your own links. Check the subreddit's rules and flair before posting, and post once.",
    title: (occasion: TrailOccasion) =>
      occasion === "opening"
        ? "A free seven-day puzzle trail: a locked-room mystery, one clue a day"
        : "All seven clues of a locked-room puzzle trail are open",
  },
  {
    tag: "reddit-tv",
    name: "Reddit: the show's community",
    rule: "Check the subreddit's rules on fan projects and spoilers, use its flair, and post once.",
    title: (occasion: TrailOccasion) =>
      occasion === "opening"
        ? "I made a free puzzle trail for the Christmas special: one clue a day until it airs"
        : "Before tonight's special: a free puzzle trail, all seven clues open",
  },
  {
    tag: "tv-forum",
    name: "TV forum",
    rule: "Post in the show's thread rather than a new one, and check the forum's rules on links to your own site.",
    title: (occasion: TrailOccasion) =>
      occasion === "opening"
        ? "Puzzle trail for the Christmas special"
        : "Puzzle trail before tonight's special",
  },
] as const satisfies readonly {
  tag: GoTag;
  name: string;
  rule: string;
  title: (occasion: TrailOccasion) => string;
}[];

/** Ready-to-paste text for each hand-posted community on the occasion, each with its own tagged link. */
export function handPostedCopy(occasion: TrailOccasion) {
  return HAND_POSTED_COMMUNITIES.map(({ tag, name, rule, title }) => ({
    name,
    rule,
    title: title(occasion),
    body: `${handPostedLead[occasion]}\n\nIt's on an unofficial fan site, free to play: ${trailLink(tag)}`,
    link: trailLink(tag),
  }));
}
