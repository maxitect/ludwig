import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { TransactionRollbackError, eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/db";
import { puzzles } from "@/db/schema";
import { upsertPuzzle } from "@/lib/data/puzzle-upsert";
import { registry } from "@/puzzles/registry";
import { type ContentFile, loadContentFiles } from "./content-files";
import { readDictionaryFile } from "../src/puzzles/word-ladder/dictionary";
import { seed } from "./seed";
import { findUnchanged, sameContent } from "./seed-unchanged";

type Path = (string | number)[];
type Leaf = { path: Path; signature: string; value: string | number | boolean };

const contentDir = path.resolve("content");
const typeKeys = Object.keys(registry);
const dirs: string[] = [];
const dictionary = readDictionaryFile();

function leavesOf(value: unknown, at: Path = []): Leaf[] {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return [
      {
        path: at,
        signature: at.map((key) => (typeof key === "number" ? "[]" : key)).join("."),
        value,
      },
    ];
  }
  if (Array.isArray(value)) return value.flatMap((item, i) => leavesOf(item, [...at, i]));
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, entry]) => leavesOf(entry, [...at, key]));
  }
  return [];
}

/** Every array of two or more items once per distinct path, so each ordered or unordered set is reordered once. */
function arraysOf(value: unknown, at: Path = []): { path: Path; signature: string; items: unknown[] }[] {
  const signature = at.map((key) => (typeof key === "number" ? "[]" : key)).join(".");
  const own = Array.isArray(value) && value.length > 1 ? [{ path: at, signature, items: value }] : [];
  const children = Array.isArray(value)
    ? value.flatMap((item, i) => arraysOf(item, [...at, i]))
    : typeof value === "object" && value !== null
      ? Object.entries(value).flatMap(([key, entry]) => arraysOf(entry, [...at, key]))
      : [];
  return [...new Map([...own, ...children].map((entry) => [entry.signature, entry])).values()];
}

/** Authoring metadata `puzzles:verify` reads that no table stores, so a seed can never see it change. */
const unstored: Record<string, string> = {
  "knights-knaves": "claim",
  "logic-grid": "rule",
};

/** One leaf per distinct field, so every column the file holds is covered once. */
const fieldLeaves = (content: unknown) => [
  ...new Map(leavesOf(content).map((leaf) => [leaf.signature, leaf])).values(),
];

const changed = (value: Leaf["value"]) =>
  typeof value === "string" ? [`${value}x`] : typeof value === "number" ? [value + 1, value - 1] : [!value];

function withLeaf(content: unknown, at: Path, value: unknown): unknown {
  if (at.length === 0) return value;
  const [head, ...rest] = at;
  if (Array.isArray(content)) {
    return content.map((item, i) => (i === head ? withLeaf(item, rest, value) : item));
  }
  const record = content as Record<string, unknown>;
  return { ...record, [head]: withLeaf(record[head as string], rest, value) };
}

/** One hash of every content table, so a skipped file can be shown to leave the stored rows exactly as its upsert would. */
async function contentSnapshot(tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) {
  const { rows } = await tx.execute<{ name: string }>(sql`
    select table_name as name from information_schema.tables
    where table_schema = 'public' and table_type = 'BASE TABLE'
      and table_name not like '%attempt%' and table_name <> 'puzzles'`);
  const hashes = rows.map(
    ({ name }) =>
      sql`select ${name}::text as name, md5(coalesce(string_agg(t::text, '|' order by t::text), '')) as hash from ${sql.identifier(name)} t`,
  );
  const result = await tx.execute<{ name: string; hash: string }>(
    sql`${sql.join(hashes, sql` union all `)} order by name`,
  );
  return result.rows.map(({ name, hash }) => `${name}:${hash}`).join();
}

/** Whether upserting `file` would change any stored content row; the upsert is rolled back. */
async function changesStoredRows({ typeKey, meta, content }: ContentFile) {
  let changed = false;
  try {
    await db.transaction(async (tx) => {
      const before = await contentSnapshot(tx);
      await upsertPuzzle(tx, registry, { typeKey, meta, content });
      changed = (await contentSnapshot(tx)) !== before;
      tx.rollback();
    });
  } catch (error) {
    if (!(error instanceof TransactionRollbackError)) throw error;
  }
  return changed;
}

let files: ContentFile[];
const filesOf = (typeKey: string) => files.filter((file) => file.typeKey === typeKey);

/** Node caches imports by path, so an edited copy of one file needs a directory of its own. */
function directoryWith(typeKey: string, edited: ContentFile, content?: string) {
  const dir = mkdtempSync(path.join(tmpdir(), "ludwig-seed-all-"));
  dirs.push(dir);
  mkdirSync(path.join(dir, typeKey));
  for (const file of filesOf(typeKey)) {
    const source = JSON.stringify(path.resolve(file.file));
    writeFileSync(
      path.join(dir, typeKey, `${file.slug}.ts`),
      file === edited && content
        ? `export { meta } from ${source};\n${content}\n`
        : `export * from ${source};\n`,
    );
  }
  return dir;
}

beforeAll(async () => {
  ({ files } = await loadContentFiles(registry, contentDir));
}, 120_000);

afterAll(async () => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
  await db.delete(puzzles).where(eq(puzzles.typeKey, "accusation"));
  await db.delete(puzzles).where(inArray(puzzles.typeKey, typeKeys));
}, 120_000);

describe("seed of the real content", () => {
  it("skips every file of every type on an unchanged re-seed", async () => {
    const first = await seed({ db, registry, contentDir, dictionary });
    expect(first.failures).toEqual([]);
    const second = await seed({ db, registry, contentDir, dictionary });
    expect(second.failures).toEqual([]);
    const notSkipped = typeKeys.flatMap((typeKey) => {
      const { skipped } = second.types[typeKey];
      return skipped === filesOf(typeKey).length
        ? []
        : [`${typeKey}: ${skipped} of ${filesOf(typeKey).length} skipped`];
    });
    expect(notSkipped).toEqual([]);
  }, 600_000);

  it("has a file for every type", () => {
    expect(typeKeys.filter((typeKey) => filesOf(typeKey).length === 0)).toEqual([]);
  });

  describe.each(typeKeys)("%s", (typeKey) => {
    it("implements readContent", () => {
      expect(registry[typeKey].readContent).toBeTypeOf("function");
    });

    it("notices a change to any field of the file", async () => {
      const [file] = filesOf(typeKey);
      expect(await findUnchanged(db, registry, [file])).toEqual(new Set([file]));
      const undetected = [];
      for (const leaf of fieldLeaves(file.content)) {
        const edited = { ...file, content: withLeaf(file.content, leaf.path, changed(leaf.value)[0]) };
        const skipped = (await findUnchanged(db, registry, [edited])).has(edited);
        const isUnstored = leaf.signature.split(".").includes(unstored[typeKey]);
        if (skipped && (!isUnstored || (await changesStoredRows(edited)))) {
          undetected.push(leaf.signature);
        }
      }
      expect(undetected).toEqual([]);
    }, 60_000);

    it("skips a reordered file only when its stored rows would not change", async () => {
      const schema = registry[typeKey].schema.contentSchema;
      const firstWith = new Map(
        filesOf(typeKey)
          .flatMap((file) => arraysOf(file.content).map((array) => ({ file, ...array })))
          .reverse()
          .map((entry) => [entry.signature, entry]),
      );
      const undetected = [];
      for (const { file, path: at, signature, items } of firstWith.values()) {
        const reordered = withLeaf(file.content, at, [...items].reverse());
        if (!schema.safeParse(reordered).success) continue;
        const edited = { ...file, content: reordered };
        if (
          (await findUnchanged(db, registry, [edited])).has(edited) &&
          (await changesStoredRows(edited))
        ) {
          undetected.push(signature);
        }
      }
      expect(undetected).toEqual([]);
    }, 60_000);

    it("updates exactly the puzzle whose content changed", async () => {
      const files = filesOf(typeKey);
      const [file, donor] = [
        files[0],
        files.find(({ content }) => !sameContent(content, files[0].content)),
      ];
      const schema = registry[typeKey].schema.contentSchema;
      const edited = donor
        ? `export { content } from ${JSON.stringify(path.resolve(donor.file))};`
        : `export const content = ${JSON.stringify(
            fieldLeaves(file.content).flatMap((leaf) =>
              changed(leaf.value)
                .map((value) => withLeaf(file.content, leaf.path, value))
                .filter((content) => schema.safeParse(content).success),
            )[0],
          )};`;
      const only = { [typeKey]: registry[typeKey] };
      const result = await seed({ db, registry: only, contentDir: directoryWith(typeKey, file, edited), dictionary });
      expect(result.failures).toEqual([]);
      expect(result.types[typeKey]).toEqual({
        inserted: 0,
        updated: 1,
        skipped: files.length - 1,
        removed: 0,
      });
      const restored = await seed({ db, registry: only, contentDir: directoryWith(typeKey, file), dictionary });
      expect(restored.failures).toEqual([]);
      expect(restored.types[typeKey]).toEqual({
        inserted: 0,
        updated: 1,
        skipped: files.length - 1,
        removed: 0,
      });
    }, 120_000);
  });
});
