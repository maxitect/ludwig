import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { currentAirDate, TRAIL_VOLUME } from "../../src/config/trail";
import {
  handPostedCopy,
  TRAIL_POST_CARD,
  trailOccasion,
  trailPosts,
} from "../../src/config/trail-posts";

const usage = "usage: pnpm trail:posts [--air-date YYYY-MM-DD]";

/** Each trail step's title by its position, read from the content files' `meta`. */
function stepTitles(contentDir = "content") {
  const titles = new Map<number, string>();
  for (const type of readdirSync(contentDir, { withFileTypes: true })) {
    if (!type.isDirectory()) continue;
    for (const file of readdirSync(path.join(contentDir, type.name))) {
      if (!file.endsWith(".ts")) continue;
      const source = readFileSync(path.join(contentDir, type.name, file), "utf8");
      if (!source.includes(`volume: "${TRAIL_VOLUME}"`)) continue;
      const title = source.match(/^ {2}title: "(.+)",$/m)?.[1];
      const position = source.match(/^ {2}volumePosition: (\d+),$/m)?.[1];
      if (title && position) titles.set(Number(position), title);
    }
  }
  return titles;
}

/** Prints every planned trail post with its date and run, and the owner's email copy on its two dates, for review. Sends nothing. */
function main() {
  const { values } = parseArgs({ options: { "air-date": { type: "string" } } });
  const airDate = values["air-date"]
    ? currentAirDate({ TRAIL_AIR_DATE: values["air-date"] })
    : currentAirDate();
  const titles = stepTitles();
  console.log(`Air date ${airDate}. Card: ${TRAIL_POST_CARD.title} -> ${TRAIL_POST_CARD.uri}\n`);
  for (const post of trailPosts(airDate)) {
    const title = titles.get(post.step);
    if (!title) throw new Error(`No content file for step ${post.step}. ${usage}`);
    const run = post.run === "morning" ? "08:00 UTC run" : "17:00 UTC run";
    console.log(`=== Bluesky, ${post.date}, ${run}\n${post.text(title)}\n[card: ${TRAIL_POST_CARD.uri}]\n`);
    const occasion = post.run === "morning" ? trailOccasion(post.date, airDate) : null;
    if (!occasion) continue;
    for (const copy of handPostedCopy(occasion)) {
      console.log(
        `=== Owner email, ${post.date}: ${copy.name}\nRule: ${copy.rule}\nTitle: ${copy.title}\n${copy.body}\n`,
      );
    }
  }
}

main();
