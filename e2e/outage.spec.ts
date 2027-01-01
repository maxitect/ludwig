import { type ChildProcess, spawn } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync } from "node:fs";
import { connect, createServer, type Server, type Socket } from "node:net";
import { type Browser, type BrowserContext, expect, type Page, test } from "@playwright/test";
import { verifyFullSsl } from "../src/utils/verify-full-ssl";
import { OUTAGE_DIGEST } from "../src/utils/outage";
import { PASSWORD, signUp, uniqueEmail } from "./helpers/auth";
import { sudokuPuzzle } from "./helpers/content";
import { sudokuAttemptCounts } from "./helpers/db";
import { hydrated, pageReady } from "./helpers/solve";

/**
 * The site with its database out of reach (T330). The run's own server has the database up, so this starts a second
 * `next start` on the same build, with `DATABASE_URL` at a TCP proxy to the local Postgres that the tests close and
 * open. Nothing is stopped that another worktree uses.
 */

const base = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
const database = process.env.DATABASE_URL;
const local = (url: string) => ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
const unavailable = !database || !local(database) || !local(base) || !existsSync(".next/BUILD_ID");

const ARTEFACTS = ".verification/T330";
const SERVER_LOG = `${ARTEFACTS}/outage-server.log`;
const NOTICE = /service disruption/i;
const STAYS_UP = ["/", "/about", "/about/how-its-made", "/ludwig-puzzles", "/privacy", "/cookies", "/offline"];
/**
 * A solve page no build or earlier request can hold: it names no puzzle, which only the database can say. A real one
 * would be cached by the server after its first good render, in this run or an earlier one.
 */
const uncachedSolve = () => `/puzzles/anagram/outage-${Math.random().toString(36).slice(2, 10)}`;

test.describe.configure({ mode: "serial" });
test.skip(unavailable, "needs a local build (.next) and a local DATABASE_URL to proxy");

function createProxy(target: URL) {
  const sockets = new Set<Socket>();
  let server: Server | undefined;
  let port = 0;
  const track = (socket: Socket) => {
    sockets.add(socket);
    socket.on("error", () => socket.destroy());
    socket.on("close", () => sockets.delete(socket));
  };
  return {
    get port() {
      return port;
    },
    async up() {
      if (server) return;
      server = createServer((client) => {
        const upstream = connect(Number(target.port || 5432), target.hostname);
        track(client);
        track(upstream);
        client.pipe(upstream).pipe(client);
      });
      await new Promise<void>((resolve) => server!.listen(port, "127.0.0.1", resolve));
      port = (server.address() as { port: number }).port;
    },
    /** A closed port: new connections are refused and open ones are cut. */
    async down() {
      const closing = server;
      server = undefined;
      if (!closing) return;
      const closed = new Promise((resolve) => closing.close(resolve));
      for (const socket of sockets) socket.destroy();
      await closed;
    },
  };
}

async function freePort() {
  const probe = createServer();
  await new Promise<void>((resolve) => probe.listen(0, resolve));
  const { port } = probe.address() as { port: number };
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

let proxy: ReturnType<typeof createProxy>;
let server: ChildProcess | undefined;
let site = "";
let session: Awaited<ReturnType<BrowserContext["storageState"]>>;
const email = uniqueEmail("outage");

/** A context on the proxied server, signed in with the account's cookies less the five-minute session cache. */
async function visitor(browser: Browser, { signedIn = false, serviceWorkers = "block" as "block" | "allow" } = {}) {
  const context = await browser.newContext({
    baseURL: site,
    serviceWorkers,
    ...(signedIn && { storageState: session }),
  });
  if (signedIn) await context.clearCookies({ name: /session_data/ });
  return context;
}

const notice = (page: Page) => page.getByRole("heading", { level: 1, name: NOTICE });

async function expectFrame(page: Page) {
  await expect(page.locator("[data-site-header]")).toBeVisible();
  await expect(page.getByText("Unofficial fan site, not affiliated with the BBC.").first()).toBeVisible();
}

async function shoot(page: Page, name: string) {
  for (const width of [1280, 390]) {
    for (const scheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme: scheme });
      // Time is what is tested: the worker writes its cache, and the app its retries, with nothing on the page to say so.
      await page.waitForTimeout(150);
      await page.screenshot({ path: `${ARTEFACTS}/${name}-${scheme === "light" ? "paper" : "ink"}-${width}.png` });
    }
  }
  await page.setViewportSize({ width: 1280, height: 844 });
}

test.beforeAll(async ({ browser }, testInfo) => {
  if (testInfo.project.name !== "desktop" || unavailable) return;
  test.setTimeout(120_000);
  mkdirSync(ARTEFACTS, { recursive: true });

  // The account is made on the run's own server, so this one starts with nothing read and the database already gone.
  const context = await browser.newContext({ baseURL: base });
  await signUp(await context.newPage(), email);
  session = await context.storageState();
  await context.close();

  const target = new URL(database!);
  proxy = createProxy(target);
  await proxy.up();
  await proxy.down();
  const port = await freePort();
  site = `http://localhost:${port}`;
  const proxied = new URL(database!);
  proxied.hostname = "127.0.0.1";
  proxied.port = String(proxy.port);
  const log = openSync(SERVER_LOG, "w");
  server = spawn("node_modules/.bin/next", ["start", "--port", String(port)], {
    detached: true,
    stdio: ["ignore", log, log],
    env: {
      ...process.env,
      DATABASE_URL: verifyFullSsl(proxied.toString()),
      DATABASE_URL_UNPOOLED: proxied.toString(),
      BETTER_AUTH_URL: site,
      RESEND_API_KEY: "",
      VERCEL_ENV: "preview",
    },
  });
  closeSync(log);
  await expect
    .poll(() => fetch(`${site}/about`).then(({ status }) => status, () => 0), { timeout: 60_000 })
    .toBe(200);
});

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "one server is enough: the widths are set in the tests");
});

test.afterAll(async () => {
  if (server?.pid) process.kill(-server.pid, "SIGTERM");
  await proxy?.down();
});

test("pages that need no data show in full, with and without a session", async ({ browser }) => {
  test.setTimeout(120_000);
  await proxy.down();
  for (const signedIn of [false, true]) {
    const context = await visitor(browser, { signedIn });
    const page = await context.newPage();
    // A signed-in player's `/` is the Desk, which shows the notice.
    for (const path of signedIn ? STAYS_UP.slice(1) : STAYS_UP) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }).first(), path).toBeVisible();
      if (path !== "/offline") await expectFrame(page);
      await pageReady(page);
      await expect(notice(page), path).toHaveCount(0);
      await expect(page.getByRole("heading", { name: "Something broke" }), path).toHaveCount(0);
      if (signedIn && path !== "/offline") {
        const header = page.locator("[data-site-header]");
        await expect(header.locator("[data-guest-menu]"), path).toHaveCount(0);
        await expect(header.getByRole("link", { name: "Sign in" }), path).toHaveCount(0);
      }
      if (path === "/" || path === "/about") await shoot(page, `ac1${path === "/" ? "-home" : "-about"}${signedIn ? "-signed-in" : ""}`);
    }
    await context.close();
  }
});

test("pages that need data apologise inside the header and footer", async ({ browser }) => {
  test.setTimeout(120_000);
  await proxy.down();
  const solve = `/puzzles/sudoku/${(await sudokuPuzzle()).slug}`;
  const cases = [
    { signedIn: false, paths: [uncachedSolve(), "/this-week"] },
    { signedIn: true, paths: ["/puzzles", solve, "/this-week", "/", "/casebook", "/settings"] },
  ];
  for (const { signedIn, paths } of cases) {
    const context = await visitor(browser, { signedIn });
    const page = await context.newPage();
    for (const path of paths) {
      const status = (await page.goto(path))!.status();
      console.log(`outage: ${signedIn ? "signed in" : "signed out"} ${path} -> ${status}`);
      await expect(notice(page), path).toBeVisible();
      await expectFrame(page);
      await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
      await expect(page.getByRole("link", { name: "About this site" })).toHaveAttribute("href", "/about");
      // Never a 404. Next adds its own `noindex` to a 5xx, which a crawler reads as "try later" and nothing else.
      expect(status === 200 || status >= 500, `${path}: ${status}`).toBe(true);
      // The account's own pages are out of the index already.
      if (status === 200 && ["/puzzles", "/this-week"].includes(path)) await expect(page.locator('meta[name="robots"][content*="noindex"]'), path).toHaveCount(0);
      if (path === solve) await shoot(page, "ac2-solve");
      if (path === "/") await shoot(page, "ac2-desk");
    }
    await context.close();
  }
});

test("sign-in, sign-up and feedback answer in the form and keep what was typed", async ({ browser }) => {
  await proxy.down();
  const context = await visitor(browser);
  const page = await context.newPage();
  const refused = page.getByText("Ludwig cannot reach its records");

  await page.goto("/sign-in");
  await hydrated(page.getByRole("button", { name: "Sign in" }));
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(refused).toBeVisible();
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(email);
  await expect(page.getByText("Invalid email or password.")).toHaveCount(0);
  await page.screenshot({ path: `${ARTEFACTS}/ac6-sign-in.png` });

  await page.goto("/sign-up");
  await hydrated(page.getByRole("button", { name: "Create account" }));
  await page.getByLabel("Name").fill("Outage Tester");
  await page.getByLabel("Email", { exact: true }).fill("outage-never-made@e2e.test");
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(refused).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Outage Tester");
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue("outage-never-made@e2e.test");
  await page.screenshot({ path: `${ARTEFACTS}/ac6-sign-up.png` });

  await page.goto("/forgot-password");
  await hydrated(page.getByRole("button").last());
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: /send|reset/i }).click();
  await expect(refused).toBeVisible();
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(email);

  await page.goto("/feedback");
  const note = page.getByRole("textbox", { name: "Your note" });
  await expect(page.getByRole("button", { name: "Send" })).toBeEnabled();
  await page.getByRole("radio").first().check();
  await note.fill("A note written while the database was down.");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(refused).toBeVisible();
  await expect(note).toHaveValue("A note written while the database was down.");
  await expect(page.getByRole("radio").first()).toBeChecked();
  await page.screenshot({ path: `${ARTEFACTS}/ac6-feedback.png`, fullPage: true });
  await context.close();
});

test("the quiet endpoints answer 503", async ({ request }) => {
  await proxy.down();
  const headers = {
    origin: site,
    "content-type": "application/json",
    "user-agent": "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/130.0 Safari/537.36",
  };
  const visitorId = "6f1d1b64-4a7c-4a53-9c0e-0d0b6a5a1f10";
  const logged = readFileSync(SERVER_LOG, "utf8").length;
  const answers = [
    await request.post(`${site}/api/events`, { headers, data: { kind: "puzzle_solved", puzzleId: visitorId } }),
    await request.post(`${site}/api/consent`, { headers, data: { action: "grant", visitorId, noticeVersion: 1 } }),
    await request.get(`${site}/api/week-set`, { headers }),
  ];
  expect(answers.map((answer) => answer.status())).toEqual([503, 503, 503]);
  const output = readFileSync(SERVER_LOG, "utf8").slice(logged);
  expect(output).toContain("Database unavailable");
  expect(output).not.toMatch(/⨯|unhandled|uncaughtException/i);
});

test("Try again shows the page once the database is back, without a reload", async ({ browser }) => {
  await proxy.down();
  const context = await visitor(browser, { signedIn: true });
  const page = await context.newPage();
  await page.goto(`/puzzles/sudoku/${(await sudokuPuzzle()).slug}`);
  await expect(notice(page)).toBeVisible();
  const account = page.locator("[data-site-header]").getByRole("button", { name: "E2E" });
  await expect(account).toHaveCount(0);
  await page.evaluate(() => Object.assign(window, { sameDocument: true }));
  await proxy.up();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByTestId("solver")).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
  await expect(account).toBeVisible();
  expect(await page.evaluate(() => "sameDocument" in window)).toBe(true);
  await context.close();
});

test("moves made during an outage reach the account afterwards", async ({ browser }) => {
  test.setTimeout(120_000);
  await proxy.up();
  const sudoku = await sudokuPuzzle();
  const empty = sudoku.solution.filter(
    ({ row, col }) => !sudoku.givens.some((given) => given.row === row && given.col === col),
  );
  const context = await visitor(browser, { signedIn: true });
  const page = await context.newPage();
  const cell = ({ row, col }: { row: number; col: number }) =>
    page.locator(`[role="gridcell"][aria-label^="Row ${row + 1}, column ${col + 1},"]`);
  const enter = async (at: (typeof empty)[number]) =>
    expect(async () => {
      await cell(at).click();
      await page.keyboard.type(String(at.digit));
      await expect(cell(at)).toHaveAttribute("aria-label", new RegExp(`, ${at.digit}\\b`), { timeout: 1000 });
    }).toPass();
  const saved = async () => (await sudokuAttemptCounts(email))?.cells ?? 0;

  await page.goto(`/puzzles/sudoku/${sudoku.slug}`);
  await hydrated(page.getByTestId("solver").locator("> *").first());
  const answer = page.waitForResponse((response) => response.request().method() === "POST" && response.url().includes(sudoku.slug));
  await enter(empty[0]);
  await expect.poll(saved).toBe(1);
  // The row is there before the save's answer is: a database lost while the page is rendered with that answer puts the
  // notice in the board's place, and the moves wait on the device all the same.
  await (await answer).finished();

  await proxy.down();
  await enter(empty[1]);
  await expect(page.getByText("Your progress is kept on this device")).toBeVisible({ timeout: 15_000 });
  await enter(empty[2]);
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByText("Finish the puzzle before checking it.")).toBeVisible();
  await page.screenshot({ path: `${ARTEFACTS}/ac5-during.png` });
  expect(await saved()).toBe(1);

  await proxy.up();
  await page.reload();
  await expect(page.getByTestId("solver")).toBeVisible();
  for (const at of empty.slice(0, 3)) {
    await expect(cell(at)).toHaveAttribute("aria-label", new RegExp(`, ${at.digit}\\b`));
  }
  await expect.poll(saved, { timeout: 15_000 }).toBe(3);
  await page.screenshot({ path: `${ARTEFACTS}/ac5-after.png` });
  // Again, so nothing older replaces them once the device has let its copy go.
  await page.reload();
  for (const at of empty.slice(0, 3)) {
    await expect(cell(at)).toHaveAttribute("aria-label", new RegExp(`, ${at.digit}\\b`));
  }
  expect(await saved()).toBe(3);

  // And with no reload: the board tries again by itself.
  await hydrated(page.getByTestId("solver").locator("> *").first());
  await proxy.down();
  await enter(empty[3]);
  await expect(page.getByText("Your progress is kept on this device")).toBeVisible({ timeout: 15_000 });
  await proxy.up();
  await expect.poll(saved, { timeout: 45_000 }).toBe(4);
  await expect(page.getByText("Your progress is kept on this device")).toHaveCount(0);
  await context.close();
});

test("a Check that the server cannot answer says so and leaves the board", async ({ browser }) => {
  await proxy.up();
  const sudoku = await sudokuPuzzle();
  const context = await visitor(browser);
  const page = await context.newPage();
  await page.goto(`/puzzles/sudoku/${sudoku.slug}`);
  await hydrated(page.getByTestId("solver").locator("> *").first());
  const cells = sudoku.solution.filter(
    ({ row, col }) => !sudoku.givens.some((given) => given.row === row && given.col === col),
  );
  for (const { row, col, digit } of cells) {
    await page.locator(`[role="gridcell"][aria-label^="Row ${row + 1}, column ${col + 1},"]`).click();
    await page.keyboard.type(String(digit));
  }
  await proxy.down();
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByText("your answer is not checked")).toBeVisible();
  await expect(page.getByTestId("solver")).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
  await context.close();
});

test("the service worker stores no page rendered during an outage", async ({ browser }) => {
  test.setTimeout(120_000);
  await proxy.up();
  const context = await visitor(browser, { serviceWorkers: "allow" });
  const page = await context.newPage();
  await page.goto("/about");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

  await proxy.down();
  // `/this-week` shows the notice to a guest with a 200 and the guest marker, which is what would be stored.
  const unread = uncachedSolve();
  for (const path of ["/puzzles", "/this-week", unread]) {
    await page.goto(path);
    await pageReady(page);
  }
  // Time is what is tested: the worker writes its cache, and the app its retries, with nothing on the page to say so.
  await page.waitForTimeout(3000);
  const stored = await page.evaluate(async () => {
    const found: { cache: string; path: string; body: string }[] = [];
    for (const cache of ["pages", "puzzles"]) {
      const held = await caches.open(cache);
      for (const request of await held.keys()) {
        const body = await (await held.match(request))!.text();
        found.push({ cache, path: new URL(request.url).pathname, body });
      }
    }
    return found;
  });
  console.log("cached:", stored.map(({ cache, path }) => `${cache}:${path}`).join(" "));
  for (const { path, body } of stored) {
    expect(body, path).not.toContain(OUTAGE_DIGEST);
    expect(body, path).not.toMatch(NOTICE);
  }
  const paths = stored.map(({ path }) => path);
  expect(paths).not.toContain("/this-week");
  expect(paths).not.toContain(unread);
  await context.close();
});
