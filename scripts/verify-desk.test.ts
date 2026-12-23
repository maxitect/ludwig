import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registry } from "@/puzzles/registry";
import { verifyPuzzles } from "./verify-puzzles";

let dir: string;

function caesar(slug: string, hidden?: object, publishedAt: string | null = "2026-12-01T00:00:00Z") {
  writeFileSync(
    path.join(dir, "caesar", `${slug}.ts`),
    `export const meta = ${JSON.stringify({ slug, title: slug, difficulty: 1, publishedAt, hidden })};
meta.publishedAt = meta.publishedAt && new Date(meta.publishedAt);
export const content = { plaintext: "the quick brown fox jumps over the lazy dog", shift: 3 };
`,
  );
}

function desk(value: object) {
  writeFileSync(path.join(dir, "desk.ts"), `export const desk = ${JSON.stringify(value)};\n`);
}

const errors = async () => (await verifyPuzzles(registry, dir)).failures.map(({ slug, error }) => `${slug}: ${error}`);

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "verify-desk-"));
  mkdirSync(path.join(dir, "caesar"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("puzzles:verify on the Desk's content", () => {
  it("passes hidden puzzles with a place, a case file of them, and locks that name what exists", async () => {
    caesar("loose", { place: "under-pad" });
    caesar("filed", { caseSlug: "the-case", casePosition: 1 });
    caesar("listed");
    desk({
      caseFiles: [{ slug: "the-case", title: "The Case", place: "left-top", report: ["It happened.", { body: "Done.", closesCase: true }] }],
      locks: [
        { place: "left-top", keys: [{ type: "caesar", slug: "loose" }] },
        { place: "right-top", solveThreshold: 3, puzzles: [{ type: "caesar", slug: "listed" }], types: ["caesar"] },
      ],
    });
    expect(await errors()).toEqual([]);
  });

  it("fails a hidden puzzle with no location on the desk", async () => {
    caesar("nowhere", {});
    expect(await errors()).toEqual([
      expect.stringMatching(/^nowhere: meta.hidden: a hidden puzzle needs a location on the desk/),
    ]);
  });

  it("fails a lock that names a puzzle or a type that does not exist", async () => {
    caesar("loose", { place: "under-pad" });
    desk({
      caseFiles: [],
      locks: [
        { place: "left-top", puzzles: [{ type: "caesar", slug: "missing" }] },
        { place: "right-top", types: ["no-such-type"] },
      ],
    });
    expect(await errors()).toEqual([
      "desk: lock left-top: puzzle caesar/missing does not exist",
      "desk: lock right-top: type no-such-type does not exist",
    ]);
  });

  it("fails a lock with no condition, a key that is not hidden or is inside its own drawer, and an empty case file", async () => {
    caesar("listed");
    caesar("inside", { place: "left-top" });
    desk({
      caseFiles: [{ slug: "empty", title: "Empty", place: "left-middle", report: ["Nothing.", { body: "Done.", closesCase: true }] }],
      locks: [
        { place: "left-top", keys: [{ type: "caesar", slug: "listed" }, { type: "caesar", slug: "inside" }] },
        { place: "right-top" },
      ],
    });
    expect(await errors()).toEqual([
      "desk: case file empty: holds no puzzles",
      "desk: lock left-top: key caesar/listed is not a hidden puzzle",
      "desk: lock left-top: key caesar/inside is inside the drawer it opens",
      "desk: lock right-top: names no condition (solveThreshold, puzzles, types or keys)",
    ]);
  });

  it("passes a jam whose one key lies at the drawer itself", async () => {
    caesar("scrap", { place: "right-bottom" });
    desk({ caseFiles: [], locks: [{ place: "right-bottom", fastening: "jam", keys: [{ type: "caesar", slug: "scrap" }] }] });
    expect(await errors()).toEqual([]);
  });

  it("fails a jam with no key, a second condition, a key elsewhere, or under the pad", async () => {
    caesar("scrap", { place: "right-bottom" });
    caesar("other", { place: "left-middle" });
    caesar("filed", { caseSlug: "the-case", casePosition: 1 });
    caesar("pad", { place: "under-pad" });
    desk({
      caseFiles: [{ slug: "the-case", title: "The Case", place: "left-bottom", report: [{ body: "Done.", closesCase: true }] }],
      locks: [
        { place: "right-bottom", fastening: "jam" },
        { place: "right-middle", fastening: "jam", solveThreshold: 3, keys: [{ type: "caesar", slug: "other" }] },
        { place: "left-bottom", fastening: "jam", keys: [{ type: "caesar", slug: "filed" }] },
        { place: "under-pad", fastening: "jam", keys: [{ type: "caesar", slug: "pad" }] },
      ],
    });
    expect(await errors()).toEqual([
      "desk: lock right-bottom: a jam has exactly one condition, one key",
      "desk: lock right-middle: a jam has exactly one condition, one key",
      "desk: lock right-middle: a jam's key lies at the drawer itself, and caesar/other does not",
      "desk: lock left-bottom: a jam's key lies at the drawer itself, and caesar/filed does not",
      "desk: lock under-pad: only a drawer jams",
    ]);
  });

  it.each([
    { key: "undated, as is the rest", scrap: null, filed: null, early: false },
    { key: "undated", scrap: null, filed: "2026-12-01T00:00:00Z", early: true },
    { key: "a day later", scrap: "2026-12-02T00:00:00Z", filed: "2026-12-01T00:00:00Z", early: true },
    { key: "a day sooner", scrap: "2026-12-01T00:00:00Z", filed: "2026-12-02T00:00:00Z", early: false },
  ])("holds a jammed drawer's puzzles until its key is out: key $key", async ({ scrap, filed, early }) => {
    caesar("scrap", { place: "right-bottom" }, scrap);
    caesar("filed", { caseSlug: "the-case", casePosition: 1 }, filed);
    desk({
      caseFiles: [{ slug: "the-case", title: "The Case", place: "right-bottom", report: [{ body: "Done.", closesCase: true }] }],
      locks: [{ place: "right-bottom", fastening: "jam", keys: [{ type: "caesar", slug: "scrap" }] }],
    });
    expect(await errors()).toEqual(
      early ? ["desk: lock right-bottom: caesar/filed is published before the key that frees it, caesar/scrap"] : [],
    );
  });

  it("fails a case file whose puzzles are not all published together, which would close it on the ones that are", async () => {
    caesar("first", { caseSlug: "the-case", casePosition: 1 });
    caesar("second", { caseSlug: "the-case", casePosition: 2 }, null);
    desk({ caseFiles: [{ slug: "the-case", title: "The Case", place: "left-middle", report: [{ body: "Done.", closesCase: true }] }], locks: [] });
    expect(await errors()).toEqual(["desk: case file the-case: its puzzles are not all published at the same time"]);
  });

  it("fails a paragraph revealed by a position the case lacks, and a case with no closing paragraph", async () => {
    caesar("filed", { caseSlug: "the-case", casePosition: 1 });
    desk({
      caseFiles: [
        {
          slug: "the-case",
          title: "The Case",
          place: "left-top",
          report: ["Facts.", { body: "Lost.", revealPosition: 4 }],
        },
      ],
      locks: [],
    });
    expect(await errors()).toEqual([
      "desk: case file the-case: a paragraph is revealed by position 4, which the case does not have",
      "desk: case file the-case: has no closing paragraph (closesCase: true)",
    ]);
  });

  it("fails a paragraph that is both revealed by a puzzle and closing", async () => {
    caesar("filed", { caseSlug: "the-case", casePosition: 1 });
    desk({
      caseFiles: [
        { slug: "the-case", title: "The Case", place: "left-top", report: [{ body: "Both.", revealPosition: 1, closesCase: true }] },
      ],
      locks: [],
    });
    expect(await errors()).toEqual(["desk: case file the-case: a paragraph cannot be both revealed by a puzzle and closing"]);
  });
});
