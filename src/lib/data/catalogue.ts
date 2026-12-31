import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isNewlyPublished } from "@/config/new-puzzles";
import { db } from "@/db";
import { londonDate, untilLondonMidnight } from "@/utils/london-time";
import { isListed, isListedOn, isPublished } from "./puzzles";

/** Volume order, then position, then slug, so the choice is stable. Puzzles outside a volume come last. */
function firstInVolumeOrder<
  T extends {
    slug: string;
    volumePosition: number | null;
    volume: { sort: number } | null;
  },
>(puzzles: T[]) {
  return puzzles.toSorted(
    (a, b) =>
      (a.volume?.sort ?? Infinity) - (b.volume?.sort ?? Infinity) ||
      (a.volumePosition ?? 0) - (b.volumePosition ?? 0) ||
      a.slug.localeCompare(b.slug),
  )[0];
}

/** The daily shelf keeps a type page small: a year of dailies would add hundreds of thumbnails. */
const DAILY_SHELF_SIZE = 14;
const DAILY_STYLE = "Daily";

function newest<T extends { date: string }>(dailies: T[], count: number) {
  return dailies.toSorted((a, b) => b.date.localeCompare(a.date)).slice(0, count);
}

/** Every type as it stands on the London day `day`, which is part of the cache key: read once per server and day. */
export async function getCatalogue(day: string) {
  "use cache";
  cacheLife("days");
  cacheTag("puzzles");
  const categories = await db.query.puzzleCategories.findMany({
    columns: { key: true, name: true },
    orderBy: { sort: "asc" },
    with: {
      types: {
        columns: { key: true, name: true, description: true },
        orderBy: { sort: "asc" },
        with: {
          puzzles: {
            columns: {
              id: true,
              slug: true,
              volumePosition: true,
              publishedAt: true,
            },
            where: { RAW: isListedOn(day) },
            with: {
              volume: { columns: { sort: true } },
              daily: { columns: { date: true } },
              gearDaily: { columns: { date: true } },
            },
          },
        },
      },
    },
  });
  return categories.map((category) => ({
    ...category,
    types: category.types.map(({ puzzles, ...type }) => ({
      ...type,
      published: puzzles.length,
      newCount: puzzles.filter(
        ({ publishedAt, daily, gearDaily }) =>
          !daily && !gearDaily && isNewlyPublished(publishedAt),
      ).length,
      puzzleIds: puzzles.map(({ id }) => id),
      representativeId: firstInVolumeOrder(puzzles)?.id ?? null,
    })),
  }));
}

/** What a type's link-preview card shows today: its names, and the puzzle that stands for it, which one dated later may take over. */
export async function getTypeCard(typeKey: string) {
  "use cache";
  cacheLife(untilLondonMidnight(new Date()));
  cacheTag("puzzles");
  for (const { name: category, types } of await getCatalogue(londonDate(new Date()))) {
    const type = types.find(({ key }) => key === typeKey);
    if (type) return { category, name: type.name, representativeId: type.representativeId };
  }
  return null;
}
export type TypeCard = NonNullable<Awaited<ReturnType<typeof getTypeCard>>>;

/** One type's page as it stands on the London day `day`. */
export async function getTypeCatalogue(typeKey: string, day: string) {
  "use cache";
  cacheLife("days");
  cacheTag("puzzles");
  const type = await db.query.puzzleTypes.findFirst({
    where: { key: typeKey },
    columns: { key: true, name: true, description: true },
    with: {
      category: { columns: { name: true } },
      puzzles: {
        columns: {
          id: true,
          slug: true,
          title: true,
          difficulty: true,
          publishedAt: true,
        },
        where: { RAW: isListedOn(day) },
        orderBy: { title: "asc" },
        with: {
          volume: { columns: { id: true, title: true, sort: true } },
          crossword: { columns: { style: true } },
          daily: { columns: { date: true } },
          gearDaily: { columns: { date: true } },
        },
      },
    },
  });
  if (!type) return null;
  const { puzzles: rows, ...rest } = type;
  const puzzles = rows.map(({ crossword, daily, gearDaily, publishedAt, ...puzzle }) => ({
    ...puzzle,
    isNew: !daily && !gearDaily && isNewlyPublished(publishedAt),
    dailyDate: daily?.date ?? null,
    style: daily ? DAILY_STYLE : (crossword?.style ?? null),
  }));
  const dailies = newest(
    puzzles.flatMap((puzzle) =>
      puzzle.dailyDate ? [{ ...puzzle, date: puzzle.dailyDate }] : [],
    ),
    DAILY_SHELF_SIZE,
  );
  const volumes = new Map(
    puzzles.flatMap(({ volume }) => (volume ? [[volume.id, volume]] : [])),
  );
  return {
    type: rest,
    puzzleIds: puzzles.map(({ id }) => id),
    puzzles: [
      ...dailies,
      ...puzzles.filter(({ style }) => style !== DAILY_STYLE),
    ],
    volumes: [...volumes.values()]
      .sort((a, b) => a.sort - b.sort)
      .map(({ id, title }) => ({
        id,
        title,
        puzzleCount: puzzles.filter(({ volume }) => volume?.id === id).length,
      })),
  };
}

/** Includes the next published puzzle in the same volume, ordered by position. */
export async function getPuzzleSummary(typeKey: string, slug: string) {
  "use cache";
  cacheTag("puzzles");
  const puzzle = await db.query.puzzles.findFirst({
    where: { typeKey, slug, RAW: isPublished },
    columns: { title: true, difficulty: true, volumePosition: true },
    with: {
      daily: { columns: { date: true } },
      gearDaily: { columns: { date: true } },
      type: {
        columns: { name: true, description: true },
        with: { category: { columns: { name: true } } },
      },
      volume: {
        columns: { id: true, slug: true },
        with: {
          puzzles: {
            columns: { typeKey: true, slug: true, volumePosition: true },
            where: { RAW: isPublished },
            orderBy: { volumePosition: "asc" },
          },
        },
      },
    },
  });
  if (!puzzle) {
    cacheLife("unpublished");
    return null;
  }
  const position = puzzle.volumePosition ?? 0;
  const next =
    puzzle.volume?.puzzles.find(
      ({ volumePosition }) => (volumePosition ?? 0) > position,
    ) ?? null;
  // A volume's next step is the one part a date can change: it may open at a London midnight.
  if (puzzle.volume && !next) cacheLife(untilLondonMidnight(new Date()));
  else cacheLife("max");
  return {
    title: puzzle.title,
    difficulty: puzzle.difficulty,
    typeName: puzzle.type.name,
    typeDescription: puzzle.type.description,
    categoryName: puzzle.type.category.name,
    volumeSlug: puzzle.volume?.slug ?? null,
    dailyDate: puzzle.daily?.date ?? puzzle.gearDaily?.date ?? null,
    next,
  };
}

/** Prerenders curated puzzles, each type's shelf dailies and today's gear daily. Other published dailies render on first request, and an unpublished one is never prerendered as a 404. */
export async function getPuzzleStaticParams() {
  const rows = await db.query.puzzles.findMany({
    columns: { typeKey: true, slug: true },
    where: { RAW: isListed },
    with: {
      daily: { columns: { date: true } },
      gearDaily: { columns: { date: true } },
    },
  });
  const curated = rows.filter(({ daily, gearDaily }) => !daily && !gearDaily);
  const dailies = rows.flatMap(({ typeKey, slug, daily }) =>
    daily ? [{ typeKey, slug, date: daily.date }] : [],
  );
  const gearDailies = rows.flatMap(({ typeKey, slug, gearDaily }) =>
    gearDaily ? [{ typeKey, slug, date: gearDaily.date }] : [],
  );
  const shelves = [
    ...Map.groupBy(dailies, ({ typeKey }) => typeKey).values(),
  ].flatMap((typeDailies) => newest(typeDailies, DAILY_SHELF_SIZE));
  return [...curated, ...shelves, ...newest(gearDailies, 1)].map(
    ({ typeKey, slug }) => ({ type: typeKey, slug }),
  );
}

/** Every type's name by key, for labelling a link back to a type page. */
export async function getTypeNames(): Promise<Record<string, string>> {
  "use cache";
  cacheLife("max");
  cacheTag("puzzles");
  const rows = await db.query.puzzleTypes.findMany({
    columns: { key: true, name: true },
  });
  return Object.fromEntries(rows.map(({ key, name }) => [key, name]));
}

export async function getTypeStaticParams() {
  const rows = await db.query.puzzleTypes.findMany({ columns: { key: true } });
  return rows.map(({ key }) => ({ type: key }));
}

/**
 * Every type and every listed puzzle, for the sitemap: no hidden drawer puzzle, unreleased trail step or future
 * daily. Read again after each London midnight, when a dated puzzle opens, so the sitemap adds one ISR write a day at most (SPEC §7.7).
 */
export async function getSitemapPuzzles() {
  "use cache";
  cacheLife(untilLondonMidnight(new Date()));
  cacheTag("puzzles");
  return db.query.puzzleTypes.findMany({
    columns: { key: true },
    orderBy: { sort: "asc" },
    with: {
      puzzles: {
        columns: { slug: true, publishedAt: true },
        where: { RAW: isListed },
        orderBy: { slug: "asc" },
      },
    },
  });
}
