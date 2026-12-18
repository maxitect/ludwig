import type { JourneyPlay } from "@/config/admin";
import { visitSource } from "@/utils/journey";

/** One derived visit, as the read returns it. */
export type VisitRow = {
  visitor: string;
  startedAt: string;
  tag: string | null;
  referrerHost: string | null;
  paths: string[];
  started: string[];
  solved: string[];
};
export type Visit = VisitRow & { source: string };

export type SourceSummary = {
  source: string;
  visits: number;
  started: number;
  solved: number;
};

export const withSource = (row: VisitRow): Visit => ({
  ...row,
  source: visitSource(row.tag, row.referrerHost),
});

/** A visit played when it started or solved a puzzle (a solve whose start came before the range counts too). */
export const played = (visit: Pick<Visit, "started" | "solved">) =>
  visit.started.length > 0 || visit.solved.length > 0;

/** Per source: visits, and how many started and how many solved a puzzle. Busiest source first. */
export function summariseSources(visits: Visit[]): SourceSummary[] {
  const bySource = new Map<string, SourceSummary>();
  for (const visit of visits) {
    const row = bySource.get(visit.source) ?? { source: visit.source, visits: 0, started: 0, solved: 0 };
    row.visits += 1;
    if (played(visit)) row.started += 1;
    if (visit.solved.length > 0) row.solved += 1;
    bySource.set(visit.source, row);
  }
  return [...bySource.values()].sort(
    (a, b) => b.visits - a.visits || a.source.localeCompare(b.source),
  );
}

export function filterVisits(visits: Visit[], source?: string, play?: JourneyPlay) {
  return visits.filter(
    (visit) =>
      (!source || visit.source === source) &&
      (!play || (play === "started") === played(visit)),
  );
}

/** A visitor id cut to its first eight characters: enough to tell two apart, not enough to name one. */
export const shortVisitor = (id: string) => id.slice(0, 8);
