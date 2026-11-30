import { chromium } from "@playwright/test";
import pg from "pg";

/**
 * T190: what happens to the type page's `visitType` Server Action POST.
 * `pnpm build && VERCEL_ENV=preview pnpm start --port 3190`, then `pnpm tsx scripts/dev/t190-probe.mts [--base http://localhost:3190] [--type caesar]`.
 * Signs up one `@e2e.test` account, then for each case opens the type page in a fresh context and prints the POST's
 * network events (CDP), whether the main frame navigated, and the `user_type_visits` row count in `DATABASE_URL`.
 * Cases: stay on the page, stay with a second reader draining the response body, leave when the POST starts, and
 * leave 2 s, 500 ms and 100 ms after `load`.
 */
const args = process.argv.slice(2);
const flag = (name: string, fallback: string) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : fallback;
};
const base = flag("--base", "http://localhost:3190");
const type = flag("--type", "caesar");
process.loadEnvFile(".env.local");

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const browser = await chromium.launch();

const email = `t190-${Date.now().toString(36)}@e2e.test`;
const password = "correct-horse-battery";
const account = await browser.newContext();
await account.request.post(`${base}/api/auth/sign-up/email`, { data: { email, password, name: "Probe" }, headers: { origin: base } });
const signIn = await account.request.post(`${base}/api/auth/sign-in/email`, { data: { email, password }, headers: { origin: base } });
if (!signIn.ok()) throw new Error(`sign-in answered ${signIn.status()}`);
const storageState = await account.storageState();
await account.close();
const {
  rows: [{ id: userId }],
} = await db.query<{ id: string }>(`select id from "user" where email = $1`, [email]);

const drainBody = () => {
  const original = window.fetch;
  window.fetch = async (input, init) => {
    const response = await original(input, init);
    if (init?.method === "POST") void response.clone().arrayBuffer();
    return response;
  };
};

type Leave = { afterLoadMs: number } | "at-post-start" | "never";

async function visit(leave: Leave, drain = false) {
  await db.query(`delete from user_type_visits where user_id = $1`, [userId]);
  const context = await browser.newContext({ storageState });
  if (drain) await context.addInitScript(drainBody);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  const t0 = Date.now();
  const at = () => `+${Date.now() - t0}`;
  const events: string[] = [];
  let post: string | null = null;
  let sent = 0;
  let bytes = 0;
  cdp.on("Network.requestWillBeSent", (event) => {
    if (event.request.method !== "POST" || !event.request.headers["next-action"]) return;
    post = event.requestId;
    sent = Date.now();
    events.push(`sent ${at()}`);
    if (leave === "at-post-start") void page.goto(`${base}/about`, { waitUntil: "commit" }).then(() => events.push(`left ${at()}`));
  });
  cdp.on("Network.responseReceived", (event) => {
    if (event.requestId === post) events.push(`${event.response.status} after ${Date.now() - sent}ms`);
  });
  cdp.on("Network.dataReceived", (event) => {
    if (event.requestId === post) bytes += event.dataLength;
  });
  cdp.on("Network.loadingFinished", (event) => {
    if (event.requestId === post) events.push(`finished ${at()} (${bytes} bytes)`);
  });
  cdp.on("Network.loadingFailed", (event) => {
    if (event.requestId === post) events.push(`${event.errorText} ${at()} (${bytes} bytes, canceled=${event.canceled})`);
  });
  await page.goto(`${base}/puzzles/${type}`, { waitUntil: "load" });
  if (typeof leave === "object") {
    await page.waitForTimeout(leave.afterLoadMs);
    events.push(`left ${at()}`);
    await page.goto(`${base}/about`, { waitUntil: "commit" });
  }
  await page.waitForTimeout(2000);
  const { rowCount } = await db.query(`select 1 from user_type_visits where user_id = $1 and type_key = $2`, [userId, type]);
  await context.close();
  const aborted = events.some((event) => event.includes("ERR_ABORTED"));
  if (!aborted && !events.some((event) => event.startsWith("finished"))) events.push("no end event (the document was replaced)");
  return { aborted, row: rowCount ?? 0, line: `row=${rowCount} ${events.join(", ")}` };
}

async function repeat(label: string, runs: number, leave: Leave, drain = false) {
  let aborted = 0;
  let rows = 0;
  for (let run = 0; run < runs; run++) {
    const result = await visit(leave, drain);
    aborted += Number(result.aborted);
    rows += result.row;
    console.log(`${label} ${run}: ${result.line}`);
  }
  console.log(`${label}: aborted ${aborted}/${runs}, visit recorded ${rows}/${runs}`);
}

await repeat("stay", 12, "never");
await repeat("stay, body drained", 12, "never", true);
await repeat("leave at POST start", 12, "at-post-start");
for (const afterLoadMs of [2000, 500, 100]) await repeat(`leave ${afterLoadMs} ms after load`, 1, { afterLoadMs });

await browser.close();
await db.end();
