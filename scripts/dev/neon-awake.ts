/**
 * What kept the production compute awake: Neon's start and suspend operations against saved request logs (T331).
 *
 * pnpm tsx scripts/dev/neon-awake.ts <logs dir> [--from <ISO>] [--to <ISO>] [--without <ISO>,<ISO>]...
 *
 * The directory holds `vercel logs --environment production --json` captures. Hobby keeps logs for an hour, and one
 * call returns about 50 rows at most, so capture often. `--without` leaves out a time, such as your own queries.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { neon, NEON_PROJECT } from "./neon-api";
import { causeOf, overlap, rank, type Request, type Span } from "./neon-budget";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    from: { type: "string" },
    to: { type: "string" },
    without: { type: "string", multiple: true, default: [] },
  },
});
const directory = positionals[0];
if (!directory) throw new Error("Give the directory of log captures.");

const requests = new Map<string, Request & { timestamp: number }>();
for (const file of readdirSync(directory).filter((name) => name.endsWith(".jsonl"))) {
  for (const line of readFileSync(path.join(directory, file), "utf8").split("\n")) {
    if (!line.startsWith("{")) continue;
    const row = JSON.parse(line) as Request & { id: string; timestamp: number };
    requests.set(row.id, row);
  }
}
if (requests.size === 0) throw new Error(`No log rows in ${directory}.`);

const times = [...requests.values()].map(({ timestamp }) => timestamp);
const from = values.from ? Date.parse(values.from) : times.reduce((a, b) => Math.min(a, b));
const to = values.to ? Date.parse(values.to) : times.reduce((a, b) => Math.max(a, b));

type Endpoints = { endpoints: { id: string; branch_id: string }[] };
type Branches = { branches: { id: string; default: boolean }[] };
type Operations = {
  operations: { action: string; endpoint_id?: string; created_at: string }[];
  pagination?: { cursor?: string };
};

const main = neon<Branches>(`/projects/${NEON_PROJECT}/branches`).branches.find((branch) => branch.default)!;
const endpoint = neon<Endpoints>(`/projects/${NEON_PROJECT}/endpoints`).endpoints.find((e) => e.branch_id === main.id)!;

const operations: Operations["operations"] = [];
let cursor: string | undefined;
do {
  const page = neon<Operations>(`/projects/${NEON_PROJECT}/operations`, { limit: "100", ...(cursor && { cursor }) });
  operations.push(...page.operations);
  cursor = page.operations.length ? page.pagination?.cursor : undefined;
  // Newest first; a day more than asked, to find the start of a run already under way.
} while (cursor && Date.parse(operations.at(-1)!.created_at) > from - 86_400_000);

const runs: Span[] = [];
let started: number | null = null;
for (const { action, endpoint_id, created_at } of operations.toReversed()) {
  if (endpoint_id !== endpoint.id) continue;
  if (action === "start_compute") started ??= Date.parse(created_at);
  if (action === "suspend_compute" && started !== null) {
    runs.push([started, Date.parse(created_at)]);
    started = null;
  }
}
if (started !== null) runs.push([started, Date.now()]);

let window: Span[] = [[from, to]];
for (const gap of values.without) {
  const [start, end] = gap.split(",").map((at) => Date.parse(at));
  window = window.flatMap(([s, e]): Span[] => [[s, Math.min(e, start)], [Math.max(s, end), e]]).filter(([s, e]) => e > s);
}
const awake = window.flatMap(([s, e]) =>
  runs.map(([p, q]): Span => [Math.max(s, p), Math.min(e, q)]).filter(([a, b]) => b > a),
);

const touches = new Map<string, number[]>();
for (const request of requests.values()) {
  const cause = causeOf(request);
  if (!cause) continue;
  if (!touches.has(cause)) touches.set(cause, []);
  touches.get(cause)!.push(request.timestamp);
}

const measured = overlap(awake, window);
const { total, causes } = rank(touches, awake);
const inHours = (ms: number) => (ms / 3_600_000).toFixed(2);
console.log(`${new Date(from).toISOString()} to ${new Date(to).toISOString()}`);
console.log(`Awake ${inHours(measured)} h of ${inHours(overlap(window, window))} h; requests explain ${inHours(total)} h (${Math.round((100 * total) / measured)}%)`);
console.table(
  causes.map(({ cause, alone, cover, requests }) => ({ cause, "gone if removed alone (h)": inHours(alone), "covers (h)": inHours(cover), requests })),
);
