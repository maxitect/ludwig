import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import {
  FEEDBACK_BODY_MAX,
  FEEDBACK_SUBJECTS,
  REPLY_EMAIL_MAX,
} from "../../config/feedback";
import { user } from "../auth-schema";
import { puzzles, puzzleTypes } from "./core";

export const feedbackSubjectEnum = pgEnum("feedback_subject", FEEDBACK_SUBJECTS);

export const feedbackReasons = pgTable("feedback_reasons", {
  key: text("key").primaryKey(),
  subject: feedbackSubjectEnum("subject").notNull(),
  sort: smallint("sort").notNull(),
});

/**
 * What it is about lives in `feedback_puzzles` or `feedback_puzzle_types`; with neither it is about the site. The
 * deferred constraint triggers allow at most one link and only a reason that fits it.
 */
export const feedback = pgTable(
  "feedback",
  {
    id: uuid("id")
      .default(sql`pg_catalog.gen_random_uuid()`)
      .primaryKey(),
    userId: uuid("user_id").references(() => user.id, { onDelete: "cascade" }),
    reason: text("reason")
      .notNull()
      .references(() => feedbackReasons.key),
    body: text("body").notNull(),
    replyEmail: text("reply_email"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "feedback_body_check",
      sql`char_length(btrim(${table.body})) > 0 and char_length(${table.body}) <= ${sql.raw(String(FEEDBACK_BODY_MAX))}`,
    ),
    check(
      "feedback_reply_email_check",
      sql`${table.replyEmail} is null or (${table.userId} is null and char_length(${table.replyEmail}) <= ${sql.raw(String(REPLY_EMAIL_MAX))})`,
    ),
    index("feedback_user_id_idx").on(table.userId),
    index("feedback_created_at_idx").on(table.createdAt),
  ],
);

export const feedbackPuzzles = pgTable(
  "feedback_puzzles",
  {
    feedbackId: uuid("feedback_id")
      .primaryKey()
      .references(() => feedback.id, { onDelete: "cascade" }),
    puzzleId: uuid("puzzle_id")
      .notNull()
      .references(() => puzzles.id, { onDelete: "cascade" }),
  },
  (table) => [index("feedback_puzzles_puzzle_id_idx").on(table.puzzleId)],
);

export const feedbackPuzzleTypes = pgTable("feedback_puzzle_types", {
  feedbackId: uuid("feedback_id")
    .primaryKey()
    .references(() => feedback.id, { onDelete: "cascade" }),
  type: text("type")
    .notNull()
    .references(() => puzzleTypes.key),
});

/** One per player per puzzle, and only once they have solved it (`trg_puzzle_ratings_require_solve`). */
export const puzzleRatings = pgTable(
  "puzzle_ratings",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    puzzleId: uuid("puzzle_id")
      .notNull()
      .references(() => puzzles.id, { onDelete: "cascade" }),
    liked: boolean("liked").notNull(),
    ratedAt: timestamp("rated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.puzzleId] }),
    index("puzzle_ratings_puzzle_id_idx").on(table.puzzleId),
  ],
);
