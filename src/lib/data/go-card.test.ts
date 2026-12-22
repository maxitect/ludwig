import { mkdtempSync, rmSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { like } from "drizzle-orm";
import { matchHas, prepareDestination } from "next/dist/shared/lib/router/utils/prepare-destination";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { generateMetadata } from "@/app/go/[tag]/[...to]/page";
import { GO_TAGS, goPath } from "@/config/go-tags";
import { goRewrites } from "@/config/go-rewrites";
import { db } from "@/db";
import { hiddenPuzzles, puzzles, troixPuzzles } from "@/db/schema";
import { registry } from "@/puzzles/registry";
import { safeRedirectPath } from "@/utils/safe-redirect-path";
import { buildShare, buildTrailShare } from "@/utils/share-text";
import { seed } from "../../../scripts/seed";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const ORIGIN = "https://ludwigpuzzles.com";
const prefix = "zz-go-";
const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));

async function insertPuzzle(name: string, publishedAt: Date) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(puzzles)
      .values({ typeKey: "troix", slug: prefix + name, title: `Title ${name}`, difficulty: 1, publishedAt })
      .returning({ id: puzzles.id });
    await tx.insert(troixPuzzles).values({ puzzleId: row.id, size: 6 });
    return row.id;
  });
}

beforeAll(async () => {
  await seed({ db, registry, contentDir });
  const yesterday = new Date(Date.now() - 86_400_000);
  await insertPuzzle("listed", yesterday);
  await insertPuzzle("future", new Date(Date.now() + 86_400_000));
  await db.insert(hiddenPuzzles).values([
    { puzzleId: await insertPuzzle("drawer", yesterday), place: "left-top" },
    { puzzleId: await insertPuzzle("under-pad", yesterday), place: "under-pad" },
  ]);
}, 60_000);

afterAll(async () => {
  await db.delete(puzzles).where(like(puzzles.slug, `${prefix}%`));
  rmSync(contentDir, { recursive: true, force: true });
});

/** Where Next's own matcher sends a request under the configured rewrites; null when none applies. */
function rewritten(url: string) {
  const { pathname, searchParams } = new URL(url);
  const tag = /^\/go\/([^/]+)$/.exec(pathname)?.[1];
  const query = Object.fromEntries(searchParams);
  for (const { has, destination } of goRewrites) {
    const params = tag && matchHas({ headers: {} } as IncomingMessage, query, has, []);
    if (params) {
      return prepareDestination({ appendParamsToQuery: false, destination, params: { ...params, tag }, query }).newUrl;
    }
  }
  return null;
}

/** The metadata a crawler is sent for a link: that of the route it is rewritten to. */
async function metadataFor(url: string) {
  const destination = rewritten(url);
  if (!destination) return null;
  const [, , tag, ...to] = destination.split("/");
  return generateMetadata({ params: Promise.resolve({ tag, to }), searchParams: Promise.resolve({}) });
}

const share = (slug: string, dailyDate: string | null = null) =>
  buildShare(
    { title: "x", typeName: "Troix", dailyDate, durationMs: 1000, hints: 0, streak: null, to: `/puzzles/troix/${slug}` },
    ORIGIN,
  ).url;

const imageUrl = (metadata: Awaited<ReturnType<typeof metadataFor>>) =>
  (metadata?.openGraph?.images as { url: string }[] | undefined)?.[0].url;

describe("the card of a /go link", () => {
  it.each([
    ["a library puzzle", null],
    ["a daily", "2026-12-20"],
  ])("names the puzzle and its card in the exact address Share produces for %s", async (_, dailyDate) => {
    const url = share(`${prefix}listed`, dailyDate);
    expect(url).toContain(dailyDate ? "/go/share-daily?to=" : "/go/share-solve?to=");
    const metadata = await metadataFor(url);
    expect(metadata?.title).toMatch(/^Title listed: play/);
    expect(imageUrl(metadata)).toMatch(
      new RegExp(`^/puzzles/troix/${prefix}listed/opengraph-image-[0-9a-z]+/card$`),
    );
    expect(metadata?.robots).toEqual({ index: false });
  });

  it("names the trail's landing and card for both trail links", async () => {
    for (const url of [buildTrailShare({ solved: 7, total: 7 }, ORIGIN).url, `${ORIGIN}${goPath("bsky-trail", "/snowed-in")}`]) {
      const metadata = await metadataFor(url);
      expect(metadata?.title).toEqual({ absolute: "The Snowed-In Case" });
      expect(imageUrl(metadata)).toMatch(/^\/snowed-in\/opengraph-image-[0-9a-z]+\.png$/);
    }
  });

  it.each(["drawer", "under-pad", "future", "missing"])(
    "keeps the site card and names nothing for a %s puzzle",
    async (name) => {
      expect(await metadataFor(share(prefix + name))).toEqual({ robots: { index: false } });
    },
  );

  it.each(["https://example.com", "//example.com", "/\\example.com", "/puzzles/troix/../../sign-in", "puzzles"])(
    "leaves the off-site or malformed target %s to the plain tag page, which lands on /",
    async (to) => {
      expect(await metadataFor(`${ORIGIN}${goPath("share-solve", to)}`)).toBeNull();
      if (!to.startsWith("/puzzles")) expect(safeRedirectPath(to)).toBe("/");
    },
  );

  it("is a 404 for an unknown tag or an unknown page", async () => {
    await expect(metadataFor(`${ORIGIN}/go/nope?to=%2Fsnowed-in`)).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    await expect(
      generateMetadata({ params: Promise.resolve({ tag: "hn", to: ["sign-in"] }), searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });

  it("keeps the address of a tag link as it was, so links already posted still work", () => {
    for (const tag of GO_TAGS) expect(goPath(tag, "/snowed-in")).toBe(`/go/${tag}?to=%2Fsnowed-in`);
  });
});
