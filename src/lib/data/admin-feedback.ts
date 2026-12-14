import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import { FEEDBACK_LIST_LIMIT } from "@/config/admin";
import type {
  FeedbackFilterSubject,
  FeedbackReason,
} from "@/config/feedback";
import { db } from "@/db";
import { feedback, feedbackPuzzles, feedbackPuzzleTypes } from "@/db/schema";
import { requireAdmin } from "@/lib/data/user";

/** Which join table holds the row's link; a site report has neither. */
function ofSubject(table: typeof feedback, subject: FeedbackFilterSubject) {
  const puzzle = sql`exists (select 1 from ${feedbackPuzzles} where ${feedbackPuzzles.feedbackId} = ${table.id})`;
  const type = sql`exists (select 1 from ${feedbackPuzzleTypes} where ${feedbackPuzzleTypes.feedbackId} = ${table.id})`;
  if (subject === "puzzle") return puzzle;
  return subject === "type" ? type : sql`not ${puzzle} and not ${type}`;
}

/** Reports, open ones first and newest first within them. */
export async function getAdminFeedback({
  subject,
  reason,
}: { subject?: FeedbackFilterSubject; reason?: FeedbackReason } = {}) {
  await requireAdmin();
  return db.query.feedback.findMany({
    where: {
      ...(reason && { reason }),
      ...(subject && {
        RAW: (table: typeof feedback) => ofSubject(table, subject),
      }),
    },
    // Postgres puts nulls first in descending order, so unresolved rows lead.
    orderBy: { resolvedAt: "desc", createdAt: "desc" },
    limit: FEEDBACK_LIST_LIMIT,
    columns: {
      id: true,
      userId: true,
      reason: true,
      body: true,
      replyEmail: true,
      createdAt: true,
      resolvedAt: true,
    },
    with: {
      account: { columns: { name: true } },
      puzzleLink: {
        columns: {},
        with: {
          puzzle: { columns: { title: true, slug: true, typeKey: true } },
        },
      },
      typeLink: {
        columns: {},
        with: { puzzleType: { columns: { key: true, name: true } } },
      },
    },
  });
}

export async function resolveFeedbackReport(id: string) {
  await requireAdmin();
  await db
    .update(feedback)
    .set({ resolvedAt: new Date() })
    .where(and(eq(feedback.id, id), isNull(feedback.resolvedAt)));
}

/** All-time ratings of each rated puzzle of a type, most rated first. */
export async function getAdminTypeRatings(typeKey: string) {
  await requireAdmin();
  const { rows } = await db.execute<{
    slug: string;
    title: string;
    liked: number;
    notForMe: number;
  }>(sql`
    select p.slug, p.title,
           count(*) filter (where r.liked)::integer as "liked",
           count(*) filter (where not r.liked)::integer as "notForMe"
      from puzzle_ratings r join puzzles p on p.id = r.puzzle_id
     where p.type_key = ${typeKey}
     group by p.id
     order by count(*) desc, p.title
  `);
  return rows;
}

export async function getAdminPuzzleRatings(puzzleId: string) {
  await requireAdmin();
  const { rows } = await db.execute<{ liked: number; notForMe: number }>(sql`
    select count(*) filter (where liked)::integer as "liked",
           count(*) filter (where not liked)::integer as "notForMe"
      from puzzle_ratings where puzzle_id = ${puzzleId}
  `);
  return rows[0];
}
