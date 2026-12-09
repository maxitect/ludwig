import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { puzzles } from "../../db/schema/core";
import { attempts } from "../../db/schema/progress";

export const sceneDifferencePuzzles = pgTable(
  "scene_difference_puzzles",
  {
    puzzleId: uuid("puzzle_id").primaryKey(),
    typeKey: text("type_key")
      .notNull()
      .generatedAlwaysAs(sql`'scene-difference'`),
    sceneKey: text("scene_key").notNull(),
  },
  (table) => [
    foreignKey({
      name: "scene_difference_puzzles_puzzle_id_type_key_fk",
      columns: [table.puzzleId, table.typeKey],
      foreignColumns: [puzzles.id, puzzles.typeKey],
    }).onDelete("cascade"),
    check(
      "scene_difference_puzzles_scene_key_check",
      sql`${table.sceneKey} <> ''`,
    ),
  ],
);

/** A difference's region, a box in scene millimetres, and the note that explains it: both (S). */
export const sceneDifferenceDifferences = pgTable(
  "scene_difference_differences",
  {
    puzzleId: uuid("puzzle_id").notNull(),
    differenceIndex: smallint("difference_index").notNull(),
    minX: integer("min_x").notNull(),
    minY: integer("min_y").notNull(),
    minZ: integer("min_z").notNull(),
    maxX: integer("max_x").notNull(),
    maxY: integer("max_y").notNull(),
    maxZ: integer("max_z").notNull(),
    note: text("note").notNull(),
  },
  (table) => [
    primaryKey({
      name: "scene_difference_differences_pkey",
      columns: [table.puzzleId, table.differenceIndex],
    }),
    foreignKey({
      name: "scene_difference_differences_puzzle_id_fk",
      columns: [table.puzzleId],
      foreignColumns: [sceneDifferencePuzzles.puzzleId],
    }).onDelete("cascade"),
    check(
      "scene_difference_differences_difference_index_check",
      sql`${table.differenceIndex} between 0 and 14`,
    ),
    check(
      "scene_difference_differences_x_check",
      sql`${table.minX} < ${table.maxX}`,
    ),
    check(
      "scene_difference_differences_y_check",
      sql`${table.minY} < ${table.maxY}`,
    ),
    check(
      "scene_difference_differences_z_check",
      sql`${table.minZ} < ${table.maxZ}`,
    ),
    check(
      "scene_difference_differences_note_check",
      sql`${table.note} <> ''`,
    ),
  ],
);

export const sceneDifferenceAttempts = pgTable(
  "scene_difference_attempts",
  {
    attemptId: uuid("attempt_id").primaryKey(),
    typeKey: text("type_key")
      .notNull()
      .generatedAlwaysAs(sql`'scene-difference'`),
    puzzleId: uuid("puzzle_id")
      .notNull()
      .default(sql`NULL`),
  },
  (table) => [
    foreignKey({
      name: "scene_difference_attempts_attempt_id_puzzle_id_type_key_fk",
      columns: [table.attemptId, table.puzzleId, table.typeKey],
      foreignColumns: [attempts.id, attempts.puzzleId, attempts.typeKey],
    }).onDelete("cascade"),
    unique("scene_difference_attempts_attempt_id_puzzle_id_unique").on(
      table.attemptId,
      table.puzzleId,
    ),
  ],
);

export const sceneDifferenceAttemptFound = pgTable(
  "scene_difference_attempt_found",
  {
    attemptId: uuid("attempt_id").notNull(),
    puzzleId: uuid("puzzle_id")
      .notNull()
      .default(sql`NULL`),
    differenceIndex: smallint("difference_index").notNull(),
  },
  (table) => [
    primaryKey({
      name: "scene_difference_attempt_found_pkey",
      columns: [table.attemptId, table.differenceIndex],
    }),
    foreignKey({
      name: "scene_difference_attempt_found_attempt_id_puzzle_id_fk",
      columns: [table.attemptId, table.puzzleId],
      foreignColumns: [
        sceneDifferenceAttempts.attemptId,
        sceneDifferenceAttempts.puzzleId,
      ],
    }).onDelete("cascade"),
    foreignKey({
      name: "scene_difference_attempt_found_difference_fk",
      columns: [table.puzzleId, table.differenceIndex],
      foreignColumns: [
        sceneDifferenceDifferences.puzzleId,
        sceneDifferenceDifferences.differenceIndex,
      ],
    }),
  ],
);
