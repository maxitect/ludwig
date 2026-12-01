import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  pgEnum,
  pgTable,
  type PgTableExtraConfigValue,
  primaryKey,
  smallint,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { puzzles } from "../../db/schema/core";
import { attempts } from "../../db/schema/progress";

export const accusationKindEnum = pgEnum("accusation_kind", [
  "who",
  "how",
  "when",
]);

export const accusationPuzzles = pgTable(
  "accusation_puzzles",
  {
    puzzleId: uuid("puzzle_id").primaryKey(),
    typeKey: text("type_key")
      .notNull()
      .generatedAlwaysAs(sql`'accusation'`),
    brief: text("brief").notNull(),
    summingUp: text("summing_up"),
  },
  (table): PgTableExtraConfigValue[] => [
    foreignKey({
      name: "accusation_puzzles_puzzle_id_type_key_fk",
      columns: [table.puzzleId, table.typeKey],
      foreignColumns: [puzzles.id, puzzles.typeKey],
    }).onDelete("cascade"),
    check(
      "accusation_puzzles_brief_check",
      sql`char_length(${table.brief}) between 1 and 280`,
    ),
    check(
      "accusation_puzzles_summing_up_check",
      sql`char_length(${table.summingUp}) between 1 and 2000`,
    ),
  ],
);

export const accusationOptions = pgTable(
  "accusation_options",
  {
    id: uuid("id")
      .default(sql`pg_catalog.gen_random_uuid()`)
      .primaryKey(),
    puzzleId: uuid("puzzle_id").notNull(),
    kind: accusationKindEnum("kind").notNull(),
    position: smallint("position").notNull(),
    label: text("label").notNull(),
  },
  (table) => [
    foreignKey({
      name: "accusation_options_puzzle_id_fk",
      columns: [table.puzzleId],
      foreignColumns: [accusationPuzzles.puzzleId],
    }).onDelete("cascade"),
    unique("accusation_options_puzzle_id_id_unique").on(
      table.puzzleId,
      table.id,
    ),
    unique("accusation_options_puzzle_id_id_kind_unique").on(
      table.puzzleId,
      table.id,
      table.kind,
    ),
    unique("accusation_options_puzzle_id_kind_position_unique").on(
      table.puzzleId,
      table.kind,
      table.position,
    ),
    unique("accusation_options_puzzle_id_label_unique").on(
      table.puzzleId,
      table.label,
    ),
    check("accusation_options_position_check", sql`${table.position} >= 0`),
    check(
      "accusation_options_label_check",
      sql`char_length(${table.label}) between 1 and 80`,
    ),
  ],
);

export const accusationFacts = pgTable(
  "accusation_facts",
  {
    id: uuid("id")
      .default(sql`pg_catalog.gen_random_uuid()`)
      .primaryKey(),
    puzzleId: uuid("puzzle_id").notNull(),
    position: smallint("position").notNull(),
    sentence: text("sentence").notNull(),
    sourcePuzzleId: uuid("source_puzzle_id")
      .notNull()
      .references(() => puzzles.id),
  },
  (table) => [
    foreignKey({
      name: "accusation_facts_puzzle_id_fk",
      columns: [table.puzzleId],
      foreignColumns: [accusationPuzzles.puzzleId],
    }).onDelete("cascade"),
    unique("accusation_facts_puzzle_id_id_unique").on(table.puzzleId, table.id),
    unique("accusation_facts_puzzle_id_position_unique").on(
      table.puzzleId,
      table.position,
    ),
    check("accusation_facts_position_check", sql`${table.position} >= 0`),
    check(
      "accusation_facts_sentence_check",
      sql`char_length(${table.sentence}) between 1 and 280`,
    ),
  ],
);

export const accusationFactEliminations = pgTable(
  "accusation_fact_eliminations",
  {
    puzzleId: uuid("puzzle_id")
      .notNull()
      .default(sql`NULL`),
    factId: uuid("fact_id").notNull(),
    optionId: uuid("option_id").notNull(),
  },
  (table) => [
    primaryKey({
      name: "accusation_fact_eliminations_pkey",
      columns: [table.factId, table.optionId],
    }),
    foreignKey({
      name: "accusation_fact_eliminations_fact_fk",
      columns: [table.puzzleId, table.factId],
      foreignColumns: [accusationFacts.puzzleId, accusationFacts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "accusation_fact_eliminations_option_fk",
      columns: [table.puzzleId, table.optionId],
      foreignColumns: [accusationOptions.puzzleId, accusationOptions.id],
    }).onDelete("cascade"),
  ],
);

export const accusationAttempts = pgTable(
  "accusation_attempts",
  {
    attemptId: uuid("attempt_id").primaryKey(),
    typeKey: text("type_key")
      .notNull()
      .generatedAlwaysAs(sql`'accusation'`),
    puzzleId: uuid("puzzle_id")
      .notNull()
      .default(sql`NULL`),
  },
  (table) => [
    foreignKey({
      name: "accusation_attempts_attempt_id_puzzle_id_type_key_fk",
      columns: [table.attemptId, table.puzzleId, table.typeKey],
      foreignColumns: [attempts.id, attempts.puzzleId, attempts.typeKey],
    }).onDelete("cascade"),
    unique("accusation_attempts_attempt_id_puzzle_id_unique").on(
      table.attemptId,
      table.puzzleId,
    ),
  ],
);

export const accusationAttemptChoices = pgTable(
  "accusation_attempt_choices",
  {
    attemptId: uuid("attempt_id").notNull(),
    puzzleId: uuid("puzzle_id")
      .notNull()
      .default(sql`NULL`),
    kind: accusationKindEnum("kind").notNull(),
    optionId: uuid("option_id").notNull(),
  },
  (table) => [
    primaryKey({
      name: "accusation_attempt_choices_pkey",
      columns: [table.attemptId, table.kind],
    }),
    foreignKey({
      name: "accusation_attempt_choices_attempt_id_puzzle_id_fk",
      columns: [table.attemptId, table.puzzleId],
      foreignColumns: [
        accusationAttempts.attemptId,
        accusationAttempts.puzzleId,
      ],
    }).onDelete("cascade"),
    foreignKey({
      name: "accusation_attempt_choices_option_fk",
      columns: [table.puzzleId, table.optionId, table.kind],
      foreignColumns: [
        accusationOptions.puzzleId,
        accusationOptions.id,
        accusationOptions.kind,
      ],
    }),
  ],
);
