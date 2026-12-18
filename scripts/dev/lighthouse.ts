import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";

/**
 * Lighthouse (mobile form factor, default throttling, 390x844 touch) over a fixed URL list against a
 * production server, writing one JSON report per page to .verification/$TICKET/ (T069 unless TICKET is set). A page below its target is
 * re-run twice more and judged on the median run, since a single simulated run varies by a few points.
 * Run `pnpm build && pnpm start --port 3069`, then `pnpm perf:lighthouse`. Set BASE to another origin, SHARE to a Vercel share token
 * for a protected preview, VERCEL_AUTOMATION_BYPASS_SECRET (read from `.env.local`, sent only to this project's Vercel origins) to pass Vercel's bot challenge on production, DESK_COOKIE (a full `Cookie` header from a signed-in account) to add the signed-in Desk, THREE_RUNS to always take the median of three, and RUNS=<n> to take exactly n runs. Each page's per-run CLS goes to cls-runs.json. Exits non-zero if a target is missed.
 */
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const base = process.env.BASE ?? "http://localhost:3069";
const bypass = /^(ludwigpuzzles\.com|ludwig-orcin\.vercel\.app|ludwig-[a-z0-9-]+-maxitects-projects\.vercel\.app)$/.test(
  new URL(base).hostname,
)
  ? process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  : undefined;
const out = path.join(
  process.cwd(),
  ".verification",
  process.env.TICKET ?? "T069",
);
const contentDir = path.join(process.cwd(), "content");

const clsRuns: Record<string, number[]> = {};
const performanceTarget = 0.9;
const accessibilityTarget = 0.95;
const seoTarget = 1;
const retries = 2;

const solveTypes = readdirSync(contentDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== "book-texts")
  .map((entry) => entry.name)
  .sort();

/** The solve paths the server's sitemap lists, so an unpublished daily, trail step or hidden puzzle is never measured. */
async function listedPaths() {
  const response = await fetch(`${base}/sitemap.xml`, {
    headers: { ...(bypass && { "x-vercel-protection-bypass": bypass }) },
  });
  if (!response.ok) {
    console.warn(`sitemap.xml answered ${response.status}: measuring each type's first content file, listed or not`);
    return null;
  }
  const xml = await response.text();
  return new Set([...xml.matchAll(/<loc>[^<]*?(\/puzzles\/[^<]+)<\/loc>/g)].map(([, loc]) => loc));
}

const listed = await listedPaths();

const firstSlug = (type: string) =>
  readdirSync(path.join(contentDir, type))
    .filter((file) => file.endsWith(".ts") && file !== "index.ts")
    .sort()
    .map((file) => file.replace(/\.ts$/, ""))
    .find((slug) => !listed || listed.has(`/puzzles/${type}/${slug}`));

const deskCookie = process.env.DESK_COOKIE;
const only = process.env.ONLY?.split(",");

const allPages = [
  { name: "landing", path: "/" },
  { name: "puzzles", path: "/puzzles" },
  { name: "hub-reverse-chess", path: "/reverse-chess" },
  { name: "hub-gears", path: "/gears" },
  { name: "how-its-made", path: "/about/how-its-made" },
  { name: "print", path: "/print" },
  ...(deskCookie ? [{ name: "desk-signed-in", path: "/" }] : []),
  ...solveTypes.flatMap((type) => {
    const slug = firstSlug(type);
    return slug
      ? [{ name: `solve-${type}`, path: `/puzzles/${type}/${slug}` }]
      : [];
  }),
];

const pages = only ? allPages.filter((page) => only.includes(page.name)) : allPages;

const settings = {
  formFactor: "mobile",
  screenEmulation: {
    mobile: true,
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    disabled: false,
  },
} as const;

type Run = { performance: number; accessibility: number; seo: number; cls: number; report: string };

/** Sends one browser-level DevTools command to the Chrome on `port`. */
async function devtools(port: number, method: string, params: Record<string, unknown>) {
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const socket = new WebSocket(String(version.webSocketDebuggerUrl));
  await new Promise<void>((resolve, reject) => {
    socket.onopen = () => socket.send(JSON.stringify({ id: 1, method, params }));
    socket.onmessage = (event) => {
      const reply = JSON.parse(String(event.data));
      if (reply.id !== 1) return;
      if (reply.error) reject(new Error(`${method}: ${reply.error.message}`));
      else resolve();
    };
    socket.onerror = () => reject(new Error(`${method}: no DevTools connection`));
  });
  socket.close();
}

/**
 * Signs the browser in or out. Chrome drops a `Cookie` passed as an extra header, so the session goes into its
 * cookie store, and comes out again before the next page so the public pages stay signed out.
 */
async function setSession(port: number, cookieHeader: string | null) {
  await devtools(port, "Storage.clearCookies", {});
  if (!cookieHeader) return;
  const cookies = cookieHeader
    .split(";")
    .map((pair) => pair.trim())
    .filter(Boolean)
    .map((pair) => {
      const at = pair.indexOf("=");
      return { name: pair.slice(0, at), value: pair.slice(at + 1), url: base };
    });
  await devtools(port, "Storage.setCookies", { cookies });
}

async function measure(port: number, url: string): Promise<Run> {
  const result = await lighthouse(
    url,
    { port, output: "json", onlyCategories: ["performance", "accessibility", "seo"] },
    {
      extends: "lighthouse:default",
      settings: {
        ...settings,
        extraHeaders: { ...(bypass && { "x-vercel-protection-bypass": bypass }) },
      },
    },
  );
  if (!result) throw new Error(`no Lighthouse result for ${url}`);
  return {
    performance: result.lhr.categories.performance?.score ?? 0,
    accessibility: result.lhr.categories.accessibility?.score ?? 0,
    seo: result.lhr.categories.seo?.score ?? 0,
    cls: result.lhr.audits["cumulative-layout-shift"]?.numericValue ?? 0,
    report: String(result.report),
  };
}

const meets = (run: Run) =>
  run.performance >= performanceTarget &&
  run.accessibility >= accessibilityTarget &&
  run.seo >= seoTarget;

async function main() {
  mkdirSync(out, { recursive: true });
  const chrome = await launch({
    chromeFlags: ["--headless=new", "--no-sandbox"],
  });
  const failures: string[] = [];

  try {
    if (process.env.SHARE) {
      await measure(chrome.port, `${base}/?_vercel_share=${process.env.SHARE}`);
    }
    for (const page of pages) {
      const url = `${base}${page.path}`;
      const signedIn = page.name === "desk-signed-in";
      if (deskCookie) await setSession(chrome.port, signedIn ? deskCookie : null);
      const runs = [await measure(chrome.port, url)];
      while (
        process.env.RUNS
          ? runs.length < Number(process.env.RUNS)
          : (process.env.THREE_RUNS || !meets(runs[0])) && runs.length <= retries
      ) {
        runs.push(await measure(chrome.port, url));
      }
      clsRuns[page.name] = runs.map((run) => run.cls);
      const ranked = [...runs].sort((a, b) => a.performance - b.performance);
      const median = ranked[Math.floor(ranked.length / 2)];
      writeFileSync(path.join(out, `${page.name}.json`), median.report);
      console.log(
        `${page.name.padEnd(28)} perf ${Math.round(median.performance * 100)} a11y ${Math.round(median.accessibility * 100)} seo ${Math.round(median.seo * 100)}${runs.length > 1 ? ` (median of ${runs.length})` : ""}`,
      );
      if (median.performance < performanceTarget)
        failures.push(`${page.path} performance ${median.performance}`);
      if (median.accessibility < accessibilityTarget)
        failures.push(`${page.path} accessibility ${median.accessibility}`);
      if (median.seo < seoTarget) failures.push(`${page.path} seo ${median.seo}`);
    }
  } finally {
    await chrome.kill();
    writeFileSync(path.join(out, "cls-runs.json"), JSON.stringify(clsRuns, null, 1));
  }

  if (failures.length > 0) {
    console.error(`Missed targets:\n${failures.join("\n")}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
