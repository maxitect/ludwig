import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import {
  type Browser,
  type BrowserContext,
  chromium,
  type Page,
  webkit,
} from "@playwright/test";
import pg from "pg";

/**
 * Site health sweep (T173): a headless Playwright run over every route against a production build.
 * `pnpm build && pnpm start --port 3173`, then `pnpm tsx scripts/dev/audit-site-health.mts [--base http://localhost:3173]`.
 * Each row is one route x auth state x viewport x theme. It visits the route once by full load and once by client
 * navigation from another page, and records layout shifts (with selectors), failed, aborted, 4xx/5xx and
 * still-pending requests (with their initiator), console errors and warnings, page errors, hydration warnings, and
 * the time to `load` and to the last response. It never waits on `networkidle`: a request still pending after 5 s is a finding.
 * An extra offline pass checks the service-worker fallback.
 *
 * Options: `--only <names>` (comma list of route names, or `offline`), `--out .verification/T173`,
 * `--engine chromium|webkit` (default chromium; WebKit has no layout-shift API, so CLS is blank there),
 * `--workers 4`, `--signed-out` (implied for a base that is not localhost: no account is created and no solved pages run).
 * Signed-in and solved rows sign up one throwaway `@e2e.test` account, verify it in the database in `DATABASE_URL`, and delete it at the end.
 * Against production use the bypass secret from `.env.local` (sent only to this project's own origins) and run read-only.
 */
const args = process.argv.slice(2);
const flag = (name: string, fallback: string) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : fallback;
};
const base = flag("--base", "http://localhost:3173").replace(/\/$/, "");
const out = flag("--out", ".verification/T173");
const engine = flag("--engine", "chromium") as "chromium" | "webkit";
const workers = Number(flag("--workers", "4"));
const only = flag("--only", "").split(",").filter(Boolean);
const local = ["localhost", "127.0.0.1"].includes(new URL(base).hostname);
const signedOutOnly = args.includes("--signed-out") || !local;
mkdirSync(out, { recursive: true });
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const bypass = /^(ludwigpuzzles\.com|ludwig-orcin\.vercel\.app|ludwig-[a-z0-9-]+-maxitects-projects\.vercel\.app)$/.test(
  new URL(base).hostname,
)
  ? process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  : undefined;

const PENDING_CAP_MS = 5000;
const SETTLE_MS = 800;

const viewports = [
  { name: "desktop-1440x800", width: 1440, height: 800, touch: false },
  { name: "desktop-1280x650", width: 1280, height: 650, touch: false },
  { name: "phone-390x844", width: 390, height: 844, touch: true },
  { name: "tablet-1024x1366", width: 1024, height: 1366, touch: true },
] as const;
const themes = ["paper", "ink"] as const;
type Auth = "out" | "in";

type Route = { name: string; path: string; auth: Auth[] };

type Targets = {
  types: { typeKey: string; slug: string; id: string; key: string }[];
  solvedPages: { name: string; typeKey: string; slug: string; id: string }[];
};

async function loadTargets(): Promise<Targets> {
  const cache = `${out}/targets.json`;
  try {
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    const registry = readFileSync("src/puzzles/registry.ts", "utf8");
    const typeKeys = [...registry.matchAll(/^ {2}"?([a-z0-9-]+)"?: \w+Module,$/gm)].map((m) => m[1]);
    const { rows } = await pool.query<{ id: string; type_key: string; slug: string }>(
      `select p.id, p.type_key, p.slug
       from puzzles p left join volumes v on v.id = p.volume_id
       where p.published_at <= now()
       order by p.type_key, v.sort nulls last, p.volume_position nulls last, p.slug`,
    );
    await pool.end();
    const modeOf = (slug: string) =>
      /mode: "([a-z_]+)"/.exec(readFileSync(`content/reverse-chess/${slug}.ts`, "utf8"))?.[1];
    const types: Targets["types"] = [];
    for (const typeKey of typeKeys) {
      const mine = rows.filter((row) => row.type_key === typeKey);
      if (typeKey === "reverse-chess") {
        for (const mode of ["last_move", "unwind"]) {
          const first = mine.find((row) => modeOf(row.slug) === mode);
          if (first) types.push({ typeKey, slug: first.slug, id: first.id, key: `reverse-chess:${mode}` });
        }
      } else if (mine[0]) types.push({ typeKey, slug: mine[0].slug, id: mine[0].id, key: typeKey });
    }
    const pick = (typeKey: string) => types.find((t) => t.typeKey === typeKey)!;
    const solvedPages = [
      { name: "panel", ...pick("caesar") },
      { name: "board-only", ...pick("anagram") },
      { name: "excluded", ...pick("spot-difference") },
    ].map(({ name, typeKey, slug, id }) => ({ name, typeKey, slug, id }));
    const targets = { types, solvedPages };
    writeFileSync(cache, JSON.stringify(targets, null, 1));
    return targets;
  } catch (error) {
    if (!existsSync(cache)) throw error;
    return JSON.parse(readFileSync(cache, "utf8")) as Targets;
  }
}

const targets = await loadTargets();

const signedOut: Auth[] = ["out"];
const both: Auth[] = signedOutOnly ? ["out"] : ["out", "in"];
const routes: Route[] = [
  { name: "landing", path: "/", auth: both },
  { name: "desk", path: "/desk", auth: both },
  { name: "puzzles", path: "/puzzles", auth: both },
  ...[...new Set(targets.types.map((t) => t.typeKey))].map((typeKey) => ({
    name: `type-${typeKey}`,
    path: `/puzzles/${typeKey}`,
    auth: both,
  })),
  ...targets.types.map((t) => ({ name: `solve-${t.key}`, path: `/puzzles/${t.typeKey}/${t.slug}`, auth: both })),
  { name: "hub-reverse-chess", path: "/reverse-chess", auth: both },
  { name: "hub-gears", path: "/gears", auth: both },
  { name: "gears-today", path: "@gears-today", auth: both },
  { name: "this-week", path: "/this-week", auth: both },
  { name: "casebook", path: "/casebook", auth: both },
  { name: "settings", path: "/settings", auth: both },
  { name: "about", path: "/about", auth: signedOut },
  { name: "sign-in", path: "/sign-in", auth: signedOut },
  { name: "sign-up", path: "/sign-up", auth: signedOut },
  { name: "not-found", path: "/this-page-does-not-exist", auth: signedOut },
  ...(signedOutOnly
    ? []
    : targets.solvedPages.map((s) => ({
        name: `solved-${s.name}`,
        path: `/puzzles/${s.typeKey}/${s.slug}`,
        auth: ["in"] as Auth[],
      }))),
].filter((route) => only.length === 0 || only.includes(route.name));

type Visit = {
  mode: "load" | "client-nav";
  finalUrl: string;
  status: number | null;
  cls: number | null;
  shifts: { value: number; at: number; elements: string[] }[];
  failed: { url: string; method: string; type: string; error: string; initiator: string }[];
  http: { url: string; status: number; type: string }[];
  pending: { url: string; method: string; type: string; ageMs: number; initiator: string }[];
  console: { type: string; text: string; hydration: boolean }[];
  pageErrors: string[];
  loadMs: number | null;
  lastResponseMs: number | null;
};
type Row = {
  route: string;
  path: string;
  auth: Auth | "offline";
  viewport: string;
  theme: string;
  engine: string;
  visits: Visit[];
  note?: string;
};

const installObservers = () => {
  const w = window as unknown as { __shifts: unknown[] };
  w.__shifts = [];
  const describe = (node: Node | null | undefined) => {
    if (!(node instanceof Element)) return "?";
    const parts: string[] = [];
    for (let el: Element | null = node; el && parts.length < 4 && el !== document.documentElement; el = el.parentElement) {
      const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).slice(0, 3).join(".") : "";
      parts.unshift(el.tagName.toLowerCase() + (el.id ? `#${el.id}` : "") + (cls ? `.${cls}` : ""));
    }
    return parts.join(" > ");
  };
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as {
        hadRecentInput: boolean;
        value: number;
        startTime: number;
        sources?: { node: Node | null }[];
      }[]) {
        if (!entry.hadRecentInput)
          w.__shifts.push({
            value: entry.value,
            at: Math.round(entry.startTime),
            elements: (entry.sources ?? []).map((s) => describe(s.node)),
          });
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch {
    (w as unknown as { __noCls: boolean }).__noCls = true;
  }
};

const normalise = (url: string) => {
  try {
    const parsed = new URL(url);
    parsed.searchParams.forEach((_, key) => {
      if (key === "_rsc") parsed.searchParams.set(key, "x");
    });
    return parsed.pathname + parsed.search;
  } catch {
    return url;
  }
};

/** Collects the requests of one page and answers per visit. */
function watch(page: Page, cdpInitiators: Map<string, string>) {
  let t0 = Date.now();
  let navStartShiftCount = 0;
  const inflight = new Map<string, { method: string; type: string; at: number }>();
  let state: Visit = blank("load");
  function blank(mode: Visit["mode"]): Visit {
    return {
      mode, finalUrl: "", status: null, cls: null, shifts: [], failed: [], http: [], pending: [],
      console: [], pageErrors: [], loadMs: null, lastResponseMs: null,
    };
  }
  const initiatorOf = (url: string) => cdpInitiators.get(url) ?? "";
  page.on("request", (request) => inflight.set(request.url(), { method: request.method(), type: request.resourceType(), at: Date.now() }));
  page.on("requestfinished", (request) => {
    inflight.delete(request.url());
    state.lastResponseMs = Date.now() - t0;
  });
  page.on("requestfailed", (request) => {
    inflight.delete(request.url());
    state.failed.push({
      url: normalise(request.url()), method: request.method(), type: request.resourceType(),
      error: request.failure()?.errorText ?? "",
      initiator: `${initiatorOf(request.url())}${request.headers()["next-action"] ? ` action=${request.headers()["next-action"].slice(0, 12)}` : ""}`,
    });
  });
  page.on("response", (response) => {
    if (response.status() >= 400)
      state.http.push({ url: normalise(response.url()), status: response.status(), type: response.request().resourceType() });
  });
  page.on("console", (message) => {
    if (message.type() !== "error" && message.type() !== "warning") return;
    const text = message.text();
    if (/Service Worker registration blocked by Playwright/.test(text)) return;
    state.console.push({
      type: message.type(),
      text: text.slice(0, 300),
      hydration: /hydrat|did not match|Minified React error #(418|423|425)/i.test(text),
    });
  });
  page.on("pageerror", (error) => state.pageErrors.push(String(error.message).slice(0, 300)));

  return {
    resetShifts(count: number) {
      navStartShiftCount = count;
    },
    start(mode: Visit["mode"]) {
      state = blank(mode);
      inflight.clear();
      cdpInitiators.clear();
      t0 = Date.now();
    },
    async finish(): Promise<Visit> {
      const deadline = Date.now() + PENDING_CAP_MS;
      while (inflight.size > 0 && Date.now() < deadline) await page.waitForTimeout(100);
      await page.waitForTimeout(SETTLE_MS);
      state.pending = [...inflight.entries()].map(([url, info]) => ({
        url: normalise(url), method: info.method, type: info.type,
        ageMs: Date.now() - info.at, initiator: initiatorOf(url),
      }));
      state.finalUrl = normalise(page.url());
      const data = await page
        .evaluate(() => {
          const w = window as unknown as { __shifts: { value: number; at: number; elements: string[] }[]; __noCls?: boolean };
          const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
          return { shifts: w.__shifts ?? [], noCls: w.__noCls === true, load: nav && nav.loadEventEnd > 0 ? Math.round(nav.loadEventEnd) : null };
        })
        .catch(() => null);
      if (data) {
        const since = state.mode === "client-nav" ? navStartShiftCount : 0;
        const mine = data.shifts.slice(since);
        state.shifts = mine;
        state.cls = data.noCls ? null : Math.round(mine.reduce((sum, s) => sum + s.value, 0) * 10000) / 10000;
        if (state.mode === "load") state.loadMs = data.load;
        navStartShiftCount = data.shifts.length;
      }
      return state;
    },
  };
}
async function setup(browser: Browser, viewport: (typeof viewports)[number], theme: string, auth: Auth, storage: string | undefined, serviceWorkers: "block" | "allow" = "block") {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    hasTouch: viewport.touch,
    isMobile: viewport.touch,
    serviceWorkers,
    storageState: auth === "in" ? storage : undefined,
    extraHTTPHeaders: bypass ? { "x-vercel-protection-bypass": bypass, "x-vercel-set-bypass-cookie": "true", "x-vercel-skip-toolbar": "1" } : undefined,
  });
  await context.addCookies([{ name: "theme", value: theme, url: base }]);
  await context.addInitScript(`try{localStorage.setItem("theme","${theme}")}catch(e){}`);
  await context.addInitScript("window.__name = (f) => f");
  if (engine === "chromium") await context.addInitScript(installObservers);
  return context;
}

async function openPage(context: BrowserContext) {
  const page = await context.newPage();
  const initiators = new Map<string, string>();
  if (engine === "chromium") {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    cdp.on("Network.requestWillBeSent", (event) => {
      const stack = event.initiator.stack?.callFrames?.[0];
      initiators.set(
        event.request.url,
        `${event.initiator.type}${stack ? ` ${stack.functionName || "(anonymous)"} ${normalise(stack.url)}:${stack.lineNumber}` : event.initiator.url ? ` ${normalise(event.initiator.url)}` : ""}`,
      );
    });
  }
  return { page, initiators };
}

async function resolvePath(page: Page, route: Route): Promise<string | null> {
  if (route.path !== "@gears-today") return route.path;
  await page.goto(`${base}/gears`);
  const href = await page.locator("#today ~ * a[href^='/puzzles/gears/'], #today + * a[href^='/puzzles/gears/']").first().getAttribute("href", { timeout: 5000 }).catch(() => null);
  return href;
}

async function visitRoute(page: Page, route: Route, path: string, watcher: ReturnType<typeof watch>): Promise<Visit[]> {
  const visits: Visit[] = [];
  watcher.resetShifts(0);
  watcher.start("load");
  const response = await page.goto(`${base}${path}`, { waitUntil: "load", timeout: 30_000 }).catch(() => null);
  const first = await watcher.finish();
  first.status = response?.status() ?? null;
  visits.push(first);

  const from = path === "/about" ? "/puzzles" : "/about";
  watcher.start("load");
  await page.goto(`${base}${from}`, { waitUntil: "load", timeout: 30_000 }).catch(() => null);
  await watcher.finish();
  watcher.resetShifts(await page.evaluate(() => (window as unknown as { __shifts?: unknown[] }).__shifts?.length ?? 0).catch(() => 0));
  await page.keyboard.press("Shift");
  watcher.start("client-nav");
  const pushed = await page
    .evaluate((target) => {
      const router = (window as unknown as { next?: { router?: { push: (href: string) => void } } }).next?.router;
      if (!router) return false;
      router.push(target);
      return true;
    }, path)
    .catch(() => false);
  if (!pushed) {
    const fallback = await watcher.finish();
    fallback.status = null;
    fallback.pageErrors.push("client navigation unavailable: window.next.router missing");
    visits.push(fallback);
    return visits;
  }
  await page.waitForURL((url) => url.pathname !== from, { timeout: 15_000 }).catch(() => {});
  visits.push(await watcher.finish());
  return visits;
}

const rows: Row[] = [];
const log = (message: string) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${message}`);

const pool = signedOutOnly ? null : new pg.Pool({ connectionString: process.env.DATABASE_URL });
let userId: string | null = null;
let storagePath: string | undefined;

async function createAccount(browser: Browser) {
  const email = `e2e-t173-${Date.now().toString(36)}@e2e.test`;
  const context = await browser.newContext({ viewport: { width: 1440, height: 800 } });
  const page = await context.newPage();
  await page.goto(`${base}/sign-up`);
  await page.getByLabel("Name").fill("Audit");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-up"), { timeout: 15_000 }).catch(() => {});
  if (page.url().includes("/sign-up")) {
    await page.getByText("Check your inbox").waitFor();
    await pool!.query(`update "user" set email_verified = true where email = $1`, [email]);
    await page.goto(`${base}/sign-in`);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("correct-horse-battery");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/sign-in"), { timeout: 15_000 });
  }
  const {
    rows: [account],
  } = await pool!.query<{ id: string }>(`select id from "user" where email = $1`, [email]);
  userId = account.id;
  storagePath = `${out}/storage-state.json`;
  await context.storageState({ path: storagePath });
  await context.close();
  for (const solved of targets.solvedPages) {
    await pool!.query(
      `insert into attempts (user_id, puzzle_id, type_key, completed_at, duration_ms)
       select $1, $2, $3, now(), 187000 where not exists (select 1 from attempts where user_id = $1 and puzzle_id = $2)`,
      [userId, solved.id, solved.typeKey],
    );
  }
}

type Job = { viewport: (typeof viewports)[number]; theme: string; auth: Auth };

async function runJob(browser: Browser, job: Job) {
  const context = await setup(browser, job.viewport, job.theme, job.auth, storagePath);
  const { page, initiators } = await openPage(context);
  const watcher = watch(page, initiators);
  for (const route of routes.filter((r) => r.auth.includes(job.auth))) {
    const path = await resolvePath(page, route);
    if (!path) {
      rows.push({ route: route.name, path: route.path, auth: job.auth, viewport: job.viewport.name, theme: job.theme, engine, visits: [], note: "no path (nothing to open)" });
      continue;
    }
    const visits = await visitRoute(page, route, path, watcher);
    rows.push({ route: route.name, path, auth: job.auth, viewport: job.viewport.name, theme: job.theme, engine, visits });
  }
  await context.close();
  log(`done ${job.auth} ${job.viewport.name} ${job.theme}`);
}

/** Visits a few pages online with the worker in control, then goes offline and visits them and an unvisited one. */
async function runOffline(browser: Browser) {
  const context = await setup(browser, viewports[0], "paper", "out", undefined, "allow");
  const { page, initiators } = await openPage(context);
  const watcher = watch(page, initiators);
  await page.goto(base + "/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15_000 }).catch(() => {});
  const visited = ["/", "/puzzles", "/about"];
  for (const path of visited) {
    await page.goto(base + path);
    await page.waitForTimeout(800);
  }
  const unvisited = `/puzzles/${targets.types[0].typeKey}/${targets.types[0].slug}`;
  await context.setOffline(true);
  for (const path of [...visited, unvisited]) {
    watcher.start("load");
    const response = await page.goto(base + path, { waitUntil: "load", timeout: 15_000 }).catch(() => null);
    const visit = await watcher.finish();
    visit.status = response?.status() ?? null;
    const heading = await page.locator("h1").first().innerText().catch(() => "");
    rows.push({
      route: `offline:${visited.includes(path) ? "visited" : "unvisited"}`, path, auth: "offline", viewport: viewports[0].name,
      theme: "paper", engine, visits: [visit], note: `h1="${heading.replace(/\s+/g, " ").slice(0, 60)}"`,
    });
  }
  await context.close();
  log("done offline");
}

const launcher = engine === "webkit" ? webkit : chromium;
const browser = await launcher.launch();
const started = Date.now();

if (!signedOutOnly && routes.some((r) => r.auth.includes("in"))) {
  log("creating the signed-in account");
  await createAccount(browser);
}

const jobs: Job[] = [];
for (const viewport of viewports)
  for (const theme of themes)
    for (const auth of ["out", "in"] as const)
      if (routes.some((route) => route.auth.includes(auth))) jobs.push({ viewport, theme, auth });

const queue = [...jobs];
await Promise.all(
  Array.from({ length: workers }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await runJob(browser, job);
  }),
);
if (only.length === 0 || only.includes("offline")) await runOffline(browser);
await browser.close();

if (userId && pool) {
  await pool.query(`delete from "user" where id = $1`, [userId]);
}
await pool?.end();

const expected =
  jobs.reduce((sum, job) => sum + routes.filter((route) => route.auth.includes(job.auth)).length, 0) +
  (only.length === 0 || only.includes("offline") ? 4 : 0);

rows.sort((a, b) => a.route.localeCompare(b.route) || a.auth.localeCompare(b.auth) || a.viewport.localeCompare(b.viewport) || a.theme.localeCompare(b.theme));
writeFileSync(`${out}/site-health-${engine}${local ? "" : "-production"}.json`, JSON.stringify(rows, null, 1));

const bad = (visit: Visit) =>
  visit.failed.length + visit.http.length + visit.pending.length + visit.console.length + visit.pageErrors.length;
const cell = (value: number | null) => (value === null ? "" : String(value));
const table = [
  "| Route | Auth | Viewport | Theme | Engine | CLS load | CLS nav | Failed | 4xx/5xx | Pending | Console | Hydration | Page errors | Load ms | Last response ms |",
  "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|",
  ...rows.map((row) => {
    const [load, nav] = row.visits;
    const all = row.visits;
    const sum = (pick: (v: Visit) => number) => all.reduce((n, v) => n + pick(v), 0);
    return `| ${row.route} | ${row.auth} | ${row.viewport} | ${row.theme} | ${row.engine} | ${cell(load?.cls ?? null)} | ${cell(nav?.cls ?? null)} | ${sum((v) => v.failed.length)} | ${sum((v) => v.http.length)} | ${sum((v) => v.pending.length)} | ${sum((v) => v.console.length)} | ${sum((v) => v.console.filter((c) => c.hydration).length)} | ${sum((v) => v.pageErrors.length)} | ${cell(load?.loadMs ?? null)} | ${cell(Math.max(...all.map((v) => v.lastResponseMs ?? 0)))} |`;
  }),
].join("\n");
writeFileSync(`${out}/site-health-${engine}${local ? "" : "-production"}.md`, `${table}\n`);

type Signature = { kind: string; signature: string; rows: Set<string>; example: unknown };
const findings = new Map<string, Signature>();
const note = (kind: string, signature: string, row: Row, visit: Visit, example: unknown) => {
  const key = `${kind}|${signature}`;
  const entry = findings.get(key) ?? { kind, signature, rows: new Set<string>(), example };
  entry.rows.add(`${row.route}/${row.auth}/${row.viewport}/${row.theme}/${visit.mode}`);
  findings.set(key, entry);
};
for (const row of rows)
  for (const visit of row.visits) {
    for (const shift of visit.shifts) note("layout-shift", shift.elements.join(" | ") || "?", row, visit, shift);
    for (const f of visit.failed) note("request-failed", `${f.method} ${f.url.replace(/\/[^/?]+\?/, "/*?")} ${f.error}`, row, visit, f);
    for (const h of visit.http) note("http-error", `${h.status} ${h.url}`, row, visit, h);
    for (const p of visit.pending) note("request-pending", `${p.method} ${p.url} (${p.initiator})`, row, visit, p);
    for (const c of visit.console) note(c.hydration ? "hydration" : `console-${c.type}`, c.text.slice(0, 160), row, visit, c);
    for (const e of visit.pageErrors) note("page-error", e.slice(0, 160), row, visit, e);
  }
const summary = [...findings.values()]
  .map((f) => ({ kind: f.kind, signature: f.signature, count: f.rows.size, routes: [...new Set([...f.rows].map((r) => r.split("/")[0]))].slice(0, 8), example: f.example }))
  .sort((a, b) => b.count - a.count);
writeFileSync(`${out}/site-health-${engine}${local ? "" : "-production"}-findings.json`, JSON.stringify(summary, null, 1));

const withProblems = rows.filter((row) => row.visits.some((v) => bad(v) > 0 || (v.cls ?? 0) > 0)).length;
console.log(`rows ${rows.length} (expected ${expected}: ${jobs.length} jobs of route sets, plus offline), rows with a finding ${withProblems}, distinct findings ${summary.length}, ${Math.round((Date.now() - started) / 1000)}s`);
for (const f of summary.slice(0, 40)) console.log(`${String(f.count).padStart(4)}  ${f.kind.padEnd(15)} ${f.signature.slice(0, 150)}  [${f.routes.slice(0, 3).join(",")}]`);
