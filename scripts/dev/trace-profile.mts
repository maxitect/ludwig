import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { SourceMap } from "node:module";

/**
 * T291: reads a Chrome trace from `scene-load.mts --session --trace` and prints, for the page's main thread, where the
 * time went between two marks (default: navigation start to `t291:first-frame`): the main thread's split (script, GC,
 * style and layout, paint, GPU and idle), the long tasks, and the functions with the most self and total time from the
 * CPU profile, mapped to source through `<build>/static/chunks/*.js.map` when the build has browser source maps.
 * `pnpm tsx scripts/dev/trace-profile.mts <trace.json> [--from <mark>] [--to <mark>] [--offset <ms> --span <ms>] [--build .next] [--top 30]`.
 */
const args = process.argv.slice(2);
const flag = (name: string, fallback: string) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : fallback;
};
const file = args[0];
const from = flag("--from", "navigationStart");
const to = flag("--to", "t291:first-frame");
const build = flag("--build", ".next");
const top = Number(flag("--top", "30"));

type Event = { name: string; cat: string; ph: string; ts: number; dur?: number; pid: number; tid: number; id?: string; args?: Record<string, unknown> };
const raw = JSON.parse(readFileSync(file, "utf8")) as { traceEvents?: Event[] } | Event[];
const events = Array.isArray(raw) ? raw : (raw.traceEvents ?? []);

const marks = events.filter((event) => event.cat.includes("user_timing") || event.name === "navigationStart");
const markOf = (name: string) => marks.find((event) => event.name === name && (name !== "navigationStart" || (event.args?.data as { isLoadingMainFrame?: boolean } | undefined)?.isLoadingMainFrame));
const end = markOf(to);
if (!end) throw new Error(`no mark ${to}; marks: ${[...new Set(marks.map((event) => event.name))].join(", ")}`);
const startMark = from === "navigationStart" ? marks.filter((event) => event.name === "navigationStart" && event.pid === end.pid && event.ts <= end.ts && (event.args?.data as { documentLoaderURL?: string } | undefined)?.documentLoaderURL).at(-1) : markOf(from);
if (!startMark) throw new Error(`no mark ${from}`);
/** `--offset <ms>` and `--span <ms>` narrow the window to `span` ms starting `offset` ms after `--from` (one task). */
const offset = Number(flag("--offset", "0")) * 1000;
const span = flag("--span", "");
const [t0, t1] = [startMark.ts + offset, span ? startMark.ts + offset + Number(span) * 1000 : end.ts];
const pid = end.pid;
const tid = events.find((event) => event.name === "thread_name" && event.pid === pid && (event.args?.name as string) === "CrRendererMain")?.tid;
const main = events.filter((event) => event.pid === pid && event.tid === tid && event.ph === "X" && event.ts + (event.dur ?? 0) > t0 && event.ts < t1);

const clip = (event: Event) => Math.max(0, Math.min(t1, event.ts + (event.dur ?? 0)) - Math.max(t0, event.ts)) / 1000;
const tasks = main.filter((event) => event.name === "RunTask");
const busy = tasks.reduce((sum, event) => sum + clip(event), 0);
const by = (names: string[]) => main.filter((event) => names.includes(event.name)).reduce((sum, event) => sum + clip(event), 0);
const ms = (value: number) => Math.round(value);
console.log(`window ${from} → ${to}: ${ms((t1 - t0) / 1000)} ms; main thread busy ${ms(busy)} ms`);
console.log(
  `  script ${ms(by(["FunctionCall", "EvaluateScript", "v8.evaluateModule", "TimerFire", "FireAnimationFrame", "EventDispatch", "RunMicrotasks"]))} (nested may overlap)`,
  `· compile ${ms(by(["v8.compile", "v8.compileModule", "CacheScript", "v8.produceCache"]))}`,
  `· parse HTML ${ms(by(["ParseHTML"]))}`,
  `· GC ${ms(by(["MinorGC", "MajorGC", "V8.GC_SCAVENGER", "V8.GCScavenger", "BlinkGC.AtomicPhase", "V8.GCFinalizeMC"]))}`,
  `· style ${ms(by(["UpdateLayoutTree", "RecalculateStyles"]))} · layout ${ms(by(["Layout"]))}`,
  `· paint ${ms(by(["Paint", "PrePaint", "Layerize", "Commit"]))} · image decode ${ms(by(["Decode Image", "ImageDecodeTask"]))}`,
);
const long = tasks.filter((event) => (event.dur ?? 0) > 50_000).map((event) => `${ms((event.ts - t0) / 1000)}+${ms((event.dur ?? 0) / 1000)}`);
console.log(`  long tasks (start+ms): ${long.join(" ") || "none"}`);

type Node = { id: number; parent?: number; callFrame: { functionName: string; url: string; lineNumber: number; columnNumber: number } };
const nodes = new Map<number, Node>();
const samples: { node: number; ts: number }[] = [];
const profileIds = events.filter((event) => event.name === "Profile" && event.pid === pid && event.tid === tid).map((event) => event.id);
const start = new Map<string, number>();
for (const event of events.filter((candidate) => candidate.name === "Profile" && candidate.pid === pid)) {
  start.set(event.id!, (event.args?.data as { startTime: number }).startTime);
}
for (const event of events.filter((candidate) => candidate.name === "ProfileChunk" && candidate.pid === pid && profileIds.includes(candidate.id))) {
  const data = event.args?.data as { cpuProfile?: { nodes?: Node[]; samples?: number[] }; timeDeltas?: number[] };
  for (const node of data.cpuProfile?.nodes ?? []) nodes.set(node.id, node);
  let ts = start.get(event.id!) ?? 0;
  const deltas = data.timeDeltas ?? [];
  (data.cpuProfile?.samples ?? []).forEach((node, index) => {
    ts += deltas[index] ?? 0;
    start.set(event.id!, ts);
    samples.push({ node, ts });
  });
}
samples.sort((a, b) => a.ts - b.ts);
const maps = new Map<string, SourceMap | null>();
const mapOf = (url: string) => {
  if (maps.has(url)) return maps.get(url)!;
  const name = url.split("/_next/")[1];
  const script = name ? path.join(build, name.split("?")[0]) : "";
  const pointer = script && existsSync(script) ? /sourceMappingURL=(\S+)\s*$/.exec(readFileSync(script, "utf8"))?.[1] : undefined;
  const local = pointer ? path.join(path.dirname(script), pointer) : "";
  const consumer = local && existsSync(local) ? new SourceMap(JSON.parse(readFileSync(local, "utf8"))) : null;
  maps.set(url, consumer);
  return consumer;
};
const label = (frame: Node["callFrame"]) => {
  if (!frame.url) return frame.functionName || "(program)";
  const consumer = mapOf(frame.url);
  if (consumer) {
    const at = consumer.findEntry(frame.lineNumber, frame.columnNumber) as { originalSource?: string; originalLine?: number; name?: string };
    if (at.originalSource) return `${at.name ?? frame.functionName ?? "?"} ${at.originalSource.replace(/^.*\.pnpm\/[^/]+\/node_modules\//, "").replace(/^.*?\/(src|node_modules)\//, "$1/")}:${(at.originalLine ?? 0) + 1}`;
  }
  return `${frame.functionName || "(anon)"} ${frame.url.split("/").pop()}:${frame.lineNumber}`;
};
const self = new Map<string, number>();
const total = new Map<string, number>();
const inWindow = samples.filter((sample) => sample.ts >= t0 && sample.ts <= t1);
for (let index = 0; index < inWindow.length; index++) {
  const sample = inWindow[index];
  const next = inWindow[index + 1]?.ts ?? sample.ts;
  const weight = Math.min(next - sample.ts, 10_000) / 1000;
  let node = nodes.get(sample.node);
  if (!node) continue;
  const name = label(node.callFrame);
  if (name === "(idle)" || name === "(program)") continue;
  self.set(name, (self.get(name) ?? 0) + weight);
  const seen = new Set<string>();
  while (node) {
    const key = label(node.callFrame);
    if (!seen.has(key)) total.set(key, (total.get(key) ?? 0) + weight);
    seen.add(key);
    node = node.parent ? nodes.get(node.parent) : undefined;
  }
}
const print = (title: string, table: Map<string, number>, filter: (key: string) => boolean = () => true) => {
  console.log(`\n${title}`);
  for (const [key, value] of [...table].filter(([key]) => filter(key)).sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(`  ${value.toFixed(1).padStart(7)} ms  ${key}`);
};
print("self time", self);
print("total time, src/ only", total, (key) => key.includes("src/"));

if (args.includes("--timeline")) {
  console.log("\ntimeline (100 ms buckets: busy ms, top self time; then requests)");
  const step = 100_000;
  for (let at = t0; at < t1; at += step) {
    const bucket = inWindow.filter((sample) => sample.ts >= at && sample.ts < at + step);
    const counts = new Map<string, number>();
    let busyMs = 0;
    for (let index = 0; index < bucket.length; index++) {
      const node = nodes.get(bucket[index].node);
      if (!node) continue;
      const name = label(node.callFrame);
      if (name === "(idle)" || name === "(program)") continue;
      const weight = Math.min((bucket[index + 1]?.ts ?? at + step) - bucket[index].ts, 10_000) / 1000;
      busyMs += weight;
      let walk: Node | undefined = node;
      let ours = name;
      while (walk) {
        const key = label(walk.callFrame);
        if (key.includes("src/")) {
          ours = key;
          break;
        }
        walk = walk.parent ? nodes.get(walk.parent) : undefined;
      }
      counts.set(ours, (counts.get(ours) ?? 0) + weight);
    }
    const topped = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([key, value]) => `${key.slice(0, 70)} ${value.toFixed(0)}`);
    console.log(`  ${String(Math.round((at - t0) / 1000)).padStart(5)} busy ${busyMs.toFixed(0).padStart(3)}  ${topped.join(" | ")}`);
  }
  const sends = events.filter((event) => event.name === "ResourceSendRequest" && event.ts >= t0 && event.ts <= t1);
  const finishes = new Map(events.filter((event) => event.name === "ResourceFinish").map((event) => [(event.args?.data as { requestId: string }).requestId, event.ts]));
  for (const send of sends) {
    const data = send.args?.data as { url: string; requestId: string };
    if (!/\.(js|webp|png|jpg|woff2)(\?|$)/.test(data.url)) continue;
    const done = finishes.get(data.requestId);
    console.log(`  req ${String(Math.round((send.ts - t0) / 1000)).padStart(5)} → ${done ? String(Math.round((done - t0) / 1000)).padStart(5) : "  ?  "} ${data.url.split("/").slice(-1)[0].slice(0, 60)}`);
  }
}
