import Link from "next/link";
import {
  Read,
  adminLink,
  formatStamp,
  settle,
} from "@/components/admin/admin-parts";
import { Button } from "@/components/ui/button";
import { FEEDBACK_LIST_LIMIT } from "@/config/admin";
import {
  FEEDBACK_FILTER_SUBJECTS,
  FEEDBACK_REASONS,
  reasonLabel,
  reasonsFor,
  type FeedbackFilterSubject,
  type FeedbackReason,
} from "@/config/feedback";
import { resolveFeedback } from "@/lib/actions/feedback";
import { getAdminFeedback } from "@/lib/data/admin-feedback";

type Report = Awaited<ReturnType<typeof getAdminFeedback>>[number];
type Filter = { subject?: FeedbackFilterSubject; reason?: FeedbackReason };

const subjectLabels: Record<FeedbackFilterSubject, string> = {
  puzzle: "Puzzles",
  type: "Types",
  site: "Site",
};

const href = ({ subject, reason }: Filter) => {
  const query = new URLSearchParams({
    ...(subject && { subject }),
    ...(reason && { reason }),
  }).toString();
  return query ? `/admin/feedback?${query}` : "/admin/feedback";
};

function FilterNav({
  label,
  options,
}: {
  label: string;
  options: { label: string; href: string; current: boolean }[];
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Link
          key={option.href}
          href={option.href}
          prefetch={false}
          aria-current={option.current ? "page" : undefined}
          className="border-2 border-border px-3 py-1 font-display text-sm font-bold tracking-[0.04em] uppercase hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}

function About({ report }: { report: Report }) {
  const puzzle = report.puzzleLink?.puzzle;
  if (puzzle) {
    return (
      <Link
        href={`/admin/puzzles/${puzzle.typeKey}/${puzzle.slug}`}
        prefetch={false}
        className={adminLink}
      >
        {puzzle.title}
      </Link>
    );
  }
  return <>{report.typeLink?.puzzleType.name ?? "The site"}</>;
}

/** What a player wrote is plain text: nothing in it becomes a link. */
function ReportCard({ report }: { report: Report }) {
  return (
    <li className="flex flex-col gap-2 border-2 border-border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
          <About report={report} />
        </h3>
        <p className="text-sm font-semibold">
          {reasonLabel(report.reason)} · {formatStamp(report.createdAt.toISOString())}
        </p>
      </div>
      <p className="break-words whitespace-pre-wrap">{report.body}</p>
      <p className="text-sm break-words">
        From{" "}
        {report.account ? (
          <Link href={`/admin/accounts/${report.userId}`} prefetch={false} className={adminLink}>
            {report.account.name}
          </Link>
        ) : (
          (report.replyEmail ?? "a signed-out player, no address left")
        )}
      </p>
      {report.resolvedAt ? (
        <p className="text-sm font-semibold">
          Resolved {formatStamp(report.resolvedAt.toISOString())}
        </p>
      ) : (
        <form action={resolveFeedback}>
          <input type="hidden" name="id" value={report.id} />
          <Button type="submit" variant="secondary" size="sm">
            Mark resolved
          </Button>
        </form>
      )}
    </li>
  );
}

export async function FeedbackReports({
  subject: rawSubject,
  reason: rawReason,
}: {
  subject?: string | string[];
  reason?: string | string[];
}) {
  const subject = FEEDBACK_FILTER_SUBJECTS.find((value) => value === rawSubject);
  const reason = FEEDBACK_REASONS.find(({ key }) => key === rawReason)?.key;
  const reports = await settle("Feedback", getAdminFeedback({ subject, reason }));
  const reasons = subject
    ? reasonsFor(subject === "puzzle" ? "puzzle" : "general")
    : FEEDBACK_REASONS;

  return (
    <div className="flex flex-col gap-6">
      <h2 className="sr-only">Reports, open ones first</h2>
      <FilterNav
        label="Subject"
        options={[undefined, ...FEEDBACK_FILTER_SUBJECTS].map((value) => ({
          label: value ? subjectLabels[value] : "Everything",
          href: href({ subject: value }),
          current: value === subject,
        }))}
      />
      <FilterNav
        label="Reason"
        options={[undefined, ...reasons.map(({ key }) => key)].map((value) => ({
          // "Other" is a reason of both kinds, so the puzzle one says which it is.
          label: !value
            ? "Any reason"
            : !subject && value === "puzzle-other"
              ? "Other, puzzle"
              : reasonLabel(value),
          href: href({ subject, reason: value }),
          current: value === reason,
        }))}
      />
      <Read read={reports}>
        {(rows) =>
          rows.length === 0 ? (
            <p className="font-semibold">No feedback here.</p>
          ) : (
            <>
              {rows.length === FEEDBACK_LIST_LIMIT && (
                <p className="text-sm font-semibold">
                  The first {FEEDBACK_LIST_LIMIT} are shown.
                </p>
              )}
              <ul className="flex flex-col gap-4">
                {rows.map((report) => (
                  <ReportCard key={report.id} report={report} />
                ))}
              </ul>
            </>
          )
        }
      </Read>
    </div>
  );
}
