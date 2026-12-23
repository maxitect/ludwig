import "server-only";
import {
  getCompletedBy,
  getDailies,
  markDigestSent,
  markStreakNudgeSent,
  selectDailyDigests,
  selectStreakNudges,
} from "@/lib/data/notifications";
import { dailySlug } from "@/lib/data/daily-puzzles";
import {
  getPickCatalogue,
  getRecommendationsFor,
} from "@/lib/data/recommendations";
import { dailyDigest } from "@/lib/email/templates/daily-digest";
import { streakNudge } from "@/lib/email/templates/streak-nudge";
import { sendEmail } from "@/lib/email/send";
import { oneClickUrl, unsubscribeUrl } from "@/lib/email/unsubscribe";
import { reportJobError } from "@/lib/sentry/report";
import type { Candidate } from "@/lib/recommend";
import { londonDate } from "@/utils/london-time";

export type DispatchSummary = {
  eligible: number;
  sent: number;
  failed: number;
};

const puzzleUrl = (baseUrl: string, typeKey: string, slug: string) =>
  `${baseUrl}/puzzles/${typeKey}/${slug}`;

export const DIGEST_PICKS = 3;

/** Sends each due user one digest, then records the run so a repeat call the same London day selects nobody. A failed send is left unrecorded and retried by the next call. */
export async function runDailyDigest(
  baseUrl: string,
  now = new Date(),
): Promise<DispatchSummary> {
  const due = await selectDailyDigests(now);
  const summary = { eligible: due.length, sent: 0, failed: 0 };
  if (due.length === 0) return summary;
  const today = londonDate(now);
  const dailies = await getDailies(today);
  if (dailies.length === 0) {
    console.error(`[email] daily digest: no dailies for ${today}`);
    reportJobError("daily-digest", new Error(`no dailies for ${today}`));
  }
  const completed = await getCompletedBy(
    due.map(({ userId }) => userId),
    dailies.map(({ id }) => id),
  );
  const catalogue = getPickCatalogue();
  const toPuzzle = (
    puzzle: Pick<Candidate, "typeKey" | "typeName" | "slug" | "title">,
  ) => ({
    title: puzzle.title,
    typeName: puzzle.typeName,
    url: puzzleUrl(baseUrl, puzzle.typeKey, puzzle.slug),
  });
  for (const user of due) {
    try {
      const recommended = await getRecommendationsFor(user.userId, catalogue, now);
      const picks = recommended.picks.slice(0, DIGEST_PICKS);
      if (dailies.length > 0 || picks.length > 0 || user.milestoneDays !== null) {
        await sendEmail({
          to: user.email,
          ...dailyDigest({
            name: user.name,
            milestoneDays: user.milestoneDays,
            dailies: dailies.map((puzzle) => ({
              ...toPuzzle(puzzle),
              done: completed.get(user.userId)?.has(puzzle.id) ?? false,
            })),
            picks: picks.map((puzzle) => ({
              ...toPuzzle(puzzle),
              reason: puzzle.reason,
            })),
            url: `${baseUrl}/puzzles`,
            unsubscribeUrl: unsubscribeUrl(baseUrl, user.userId, "digest"),
          }),
          oneClickUrl: oneClickUrl(baseUrl, user.userId, "digest"),
        });
        summary.sent += 1;
      }
      await markDigestSent(user.userId, now);
    } catch (error) {
      console.error("[email] daily digest failed", error);
      reportJobError("daily-digest", error);
      summary.failed += 1;
    }
  }
  return summary;
}

export async function runStreakNudge(
  baseUrl: string,
  now = new Date(),
): Promise<DispatchSummary> {
  const due = await selectStreakNudges(now);
  const summary = { eligible: due.length, sent: 0, failed: 0 };
  const daily = dailySlug("troix", londonDate(now));
  for (const user of due) {
    try {
      await sendEmail({
        to: user.email,
        ...streakNudge({
          name: user.name,
          streak: user.streak,
          url: puzzleUrl(baseUrl, "troix", daily),
          unsubscribeUrl: unsubscribeUrl(baseUrl, user.userId, "streak"),
        }),
      });
      await markStreakNudgeSent(user.userId, now);
      summary.sent += 1;
    } catch (error) {
      console.error("[email] streak nudge failed", error);
      reportJobError("streak-nudge", error);
      summary.failed += 1;
    }
  }
  return summary;
}
