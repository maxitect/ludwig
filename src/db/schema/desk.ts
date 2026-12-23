import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-orm/zod";
import { puzzles, puzzleTypes } from "./core";

/** Where on the Desk a hidden puzzle or a case file is tucked away: one of the six drawers, or under the calendar pad. */
export const deskPlaceEnum = pgEnum("desk_place", [
  "left-top",
  "left-middle",
  "left-bottom",
  "right-top",
  "right-middle",
  "right-bottom",
  "under-pad",
]);

/** What holds a drawer shut: a lock, or a jam that its own drawer's puzzle frees. */
export const deskFasteningEnum = pgEnum("desk_fastening", ["lock", "jam"]);

/** A short original case kept in a drawer: a police report, and the hidden puzzles that cracked it. */
export const caseFiles = pgTable("case_files", {
  slug: text("slug").primaryKey(),
  title: text("title").notNull(),
  place: deskPlaceEnum("place").notNull(),
});

/**
 * A published puzzle that is never listed and is reached from the Desk: tucked in a place of its own, or one of a case
 * file's puzzles (which lie where the case file lies).
 */
export const hiddenPuzzles = pgTable(
  "hidden_puzzles",
  {
    puzzleId: uuid("puzzle_id")
      .primaryKey()
      .references(() => puzzles.id, { onDelete: "cascade" }),
    place: deskPlaceEnum("place"),
    caseSlug: text("case_slug").references(() => caseFiles.slug),
    casePosition: smallint("case_position"),
  },
  (table) => [
    unique("hidden_puzzles_case_slug_case_position_unique").on(
      table.caseSlug,
      table.casePosition,
    ),
    check(
      "hidden_puzzles_location_check",
      sql`(${table.place} is null) <> (${table.caseSlug} is null)`,
    ),
    check(
      "hidden_puzzles_case_position_check",
      sql`(${table.caseSlug} is null) = (${table.casePosition} is null) and ${table.casePosition} >= 1`,
    ),
  ],
);

export const caseFileParagraphs = pgTable(
  "case_file_paragraphs",
  {
    caseSlug: text("case_slug")
      .notNull()
      .references(() => caseFiles.slug, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    body: text("body").notNull(),
    /** Shown once the case's puzzle at this position is solved. Null with `closesCase` false: always shown. */
    revealPosition: smallint("reveal_position"),
    /** Shown once every puzzle in the case is solved. */
    closesCase: boolean("closes_case").notNull().default(false),
  },
  (table) => [
    primaryKey({ columns: [table.caseSlug, table.position] }),
    check("case_file_paragraphs_position_check", sql`${table.position} >= 1`),
    check(
      "case_file_paragraphs_reveal_check",
      sql`not (${table.revealPosition} is not null and ${table.closesCase})`,
    ),
    foreignKey({
      name: "case_file_paragraphs_reveal_fkey",
      columns: [table.caseSlug, table.revealPosition],
      foreignColumns: [hiddenPuzzles.caseSlug, hiddenPuzzles.casePosition],
    }).onDelete("cascade"),
  ],
);

/** A shut drawer. Only a pedestal's top drawer has a keyhole, so only it locks; any drawer jams. With no hint, the Desk says what opens it. */
export const deskLocks = pgTable(
  "desk_locks",
  {
    place: deskPlaceEnum("place").primaryKey(),
    hint: text("hint"),
    solveThreshold: smallint("solve_threshold"),
    fastening: deskFasteningEnum("fastening").notNull().default("lock"),
  },
  (table) => [
    check(
      "desk_locks_place_check",
      sql`${table.place} <> 'under-pad' and (${table.fastening} = 'jam' or ${table.place} in ('left-top', 'right-top'))`,
    ),
    check("desk_locks_solve_threshold_check", sql`${table.solveThreshold} > 0`),
  ],
);

/** Puzzles the player must have solved. */
export const deskLockPuzzles = pgTable(
  "desk_lock_puzzles",
  {
    place: deskPlaceEnum("place")
      .notNull()
      .references(() => deskLocks.place, { onDelete: "cascade" }),
    puzzleId: uuid("puzzle_id")
      .notNull()
      .references(() => puzzles.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.place, table.puzzleId] })],
);

/** Types the player must have completed: every listed, curated puzzle of the type solved. */
export const deskLockTypes = pgTable(
  "desk_lock_types",
  {
    place: deskPlaceEnum("place")
      .notNull()
      .references(() => deskLocks.place, { onDelete: "cascade" }),
    typeKey: text("type_key")
      .notNull()
      .references(() => puzzleTypes.key),
  },
  (table) => [primaryKey({ columns: [table.place, table.typeKey] })],
);

/** Keys found elsewhere on the Desk: a hidden puzzle whose solving hands the player the key. */
export const deskLockKeys = pgTable(
  "desk_lock_keys",
  {
    place: deskPlaceEnum("place")
      .notNull()
      .references(() => deskLocks.place, { onDelete: "cascade" }),
    puzzleId: uuid("puzzle_id")
      .notNull()
      .references(() => hiddenPuzzles.puzzleId, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.place, table.puzzleId] })],
);

export const hiddenPuzzleInsertSchema = createInsertSchema(hiddenPuzzles, {
  casePosition: (schema) => schema.min(1).nullish(),
});
export const caseFileInsertSchema = createInsertSchema(caseFiles);
export const caseFileParagraphInsertSchema =
  createInsertSchema(caseFileParagraphs);
export const deskLockInsertSchema = createInsertSchema(deskLocks, {
  solveThreshold: (schema) => schema.min(1).nullish(),
});
