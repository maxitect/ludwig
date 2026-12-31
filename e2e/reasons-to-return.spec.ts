import { expect, type Page, test } from "@playwright/test";
import { PASSWORD, signUp, uniqueEmail } from "./helpers/auth";
import { asSavedCopy } from "../src/utils/offline-cache";
import { analyticsOn } from "./helpers/analytics";
import { curatedAnagrams, sudokuPuzzle } from "./helpers/content";
import { attemptsFor, dailyAnagram, databaseAvailable, emailToken, query } from "./helpers/db";
import { checkSolved, hydrated, openPuzzle, typeAnagram, pageReady } from "./helpers/solve";

/** The lines of T306 (SPEC section 4.5): sign-up lines, the morning email and the streak. */

type Puzzle = { typeKey: string; slug: string; letters: string };

const DAY = 86_400_000;
const lines = (page: Page) => page.locator('[data-testid^="prompt-"], [data-testid="local-streak"]');
const line = (page: Page, id: string) => page.getByTestId(`prompt-${id}`);

test.skip(!databaseAvailable, "needs the local database");

/** Each client its own documentation-range address, so the form's and the events' limiters are never shared. */
test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `2001:db8::${crypto.randomUUID().slice(0, 4)}` });
});

/** The events sent, with beacons turned into fetches so that their bodies can be read. */
async function events(page: Page) {
  await page.addInitScript(() => {
    navigator.sendBeacon = () => false;
  });
  return analyticsOn(page);
}

/** Saved solves of other puzzles, as this browser would hold them, each `ago` days back. */
async function seedSolves(page: Page, ago: number[]) {
  await page.goto("/about");
  await page.evaluate(
    (times) => {
      for (const time of times) {
        localStorage.setItem(
          `ludwig:progress:${crypto.randomUUID()}`,
          JSON.stringify({ typeKey: "anagram", state: {}, startedAt: time, completedAt: time }),
        );
      }
    },
    ago.map((days) => Date.now() - days * DAY),
  );
}

async function type(page: Page, puzzle: Puzzle) {
  await openPuzzle(page, puzzle);
  await hydrated(page.getByRole("group", { name: "Anagram", exact: true }));
  await typeAnagram(page, puzzle.letters);
}

async function solve(page: Page, puzzle: Puzzle) {
  await type(page, puzzle);
  await checkSolved(page);
}

/** Forgets this puzzle's saved solve, so it can be solved again. */
async function forgetProgress(page: Page) {
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("ludwig:progress:")) localStorage.removeItem(key);
    }
  });
}

const curated = async () => (await curatedAnagrams(1))[0];

test("the third solve asks, not before and not during it, and a closed line stays closed", async ({ page }) => {
  const puzzle = await curated();
  await seedSolves(page, [0]);
  await solve(page, puzzle);
  await expect(lines(page)).toHaveCount(0);

  await forgetProgress(page);
  await seedSolves(page, [0, 0]);
  await type(page, puzzle);
  await expect(lines(page)).toHaveCount(0);
  await checkSolved(page);
  await expect(line(page, "solves")).toBeVisible();
  await expect(lines(page)).toHaveCount(1);
  await expect(line(page, "solves").getByRole("link")).toHaveAttribute("href", /\/sign-up\?from=solves&next=/);

  await line(page, "solves").getByRole("button", { name: "Do not show this again" }).click();
  await expect(line(page, "solves")).toHaveCount(0);
  await forgetProgress(page);
  await seedSolves(page, [0, 0]);
  await solve(page, puzzle);
  await expect(page.getByTestId("solved-footer")).toBeVisible();
  await expect(lines(page)).toHaveCount(0);
});

test("a second new line waits for another day", async ({ page }) => {
  const puzzle = await curated();
  await seedSolves(page, [0, 0]);
  await page.evaluate(() => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
    localStorage.setItem("ludwig:prompts", JSON.stringify({ seen: { daily_email: today }, closed: [] }));
  });
  await solve(page, puzzle);
  await expect(page.getByTestId("solved-footer")).toBeVisible();
  await expect(lines(page)).toHaveCount(0);
});

test("two days running asks on a daily, and the count stays once the ask is closed", async ({ page }) => {
  const daily = await dailyAnagram();
  await seedSolves(page, [1]);
  await solve(page, daily);
  await expect(line(page, "streak")).toContainText("2 days running.");
  await expect(lines(page)).toHaveCount(1);

  await line(page, "streak").getByRole("button", { name: "Do not show this again" }).click();
  await forgetProgress(page);
  await seedSolves(page, [1]);
  await solve(page, daily);
  await expect(page.getByTestId("local-streak")).toHaveText("2 days running.");
  await expect(lines(page)).toHaveCount(1);
});

test("a puzzle begun days ago asks once it is solved", async ({ page }) => {
  const puzzle = await curated();
  await type(page, puzzle);
  await expect(lines(page)).toHaveCount(0);
  await page.evaluate((begun) => {
    const key = Object.keys(localStorage).find((name) => name.startsWith("ludwig:progress:"))!;
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), startedAt: begun }));
  }, Date.now() - 3 * DAY);
  await checkSolved(page);
  await expect(line(page, "resume")).toBeVisible();
});

test("tomorrow's dailies: asked, confirmed and unsubscribed", async ({ page }) => {
  const posts = await events(page);
  const daily = await dailyAnagram();
  const email = uniqueEmail("morning");
  // Every run's requests count towards the form's daily total.
  await query("delete from rate_limit where key = 'daily-email:all'");
  const rows = () =>
    query<{ id: string; confirmed: boolean }>(
      "select id, confirmed_at is not null as confirmed from daily_subscribers where email = $1",
      [email],
    );

  await solve(page, await curated());
  await expect(line(page, "daily_email")).toHaveCount(0);

  await solve(page, daily);
  await line(page, "daily_email").getByRole("button", { name: /Send me tomorrow's/ }).click();
  const form = page.getByTestId("daily-email-form");
  await form.getByLabel("Your email address").fill("not-an-address");
  await form.getByRole("button", { name: "Send", exact: true }).click();
  await expect(form.getByRole("alert")).toContainText("valid email");
  await form.getByLabel("Your email address").fill(email);
  await page.context().setOffline(true);
  await form.getByRole("button", { name: "Send", exact: true }).click();
  await expect(form.getByRole("alert")).toContainText("did not send");
  await page.context().setOffline(false);
  await form.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByTestId("daily-email-sent")).toContainText("Check your email");
  expect((await rows()).map(({ confirmed }) => confirmed)).toEqual([false]);
  await expect.poll(() => posts.join()).toContain("prompt_daily_email_followed");
  expect(posts.join()).toContain("prompt_daily_email_shown");
  expect(posts.join()).not.toContain("visitorId");

  const [{ id }] = await rows();
  await page.goto(`/daily-email/confirm?token=${emailToken("daily-confirm", id)}`);
  expect((await rows())[0].confirmed).toBe(false);
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("Confirmed.")).toBeVisible();
  expect((await rows())[0].confirmed).toBe(true);

  await page.goto(`/unsubscribe?token=${emailToken("unsubscribe", `${id}.daily`)}`);
  await page.getByRole("button", { name: "Unsubscribe" }).click();
  await expect(page).toHaveURL(/\/unsubscribed$/);
  expect(await rows()).toEqual([]);
});

test("signed out, the Casebook's sign-in page says what an account is for", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await expect(lines(page)).toHaveCount(0);

  await page.goto("/casebook");
  await expect(line(page, "casebook")).toBeVisible();
  await line(page, "casebook").getByRole("button", { name: "Do not show this again" }).click();
  await page.reload();
  await pageReady(page);
  // Time is what is tested: a line that should not come back would be drawn just after hydration.
  await page.waitForTimeout(500);
  await expect(lines(page)).toHaveCount(0);
});

test("signed in, no sign-up line shows, only the morning email while it is off", async ({ page }) => {
  // A sign-up, a solve and the Desk with its scene.
  test.slow();
  const daily = await dailyAnagram();
  await seedSolves(page, [1, 1]);
  await signUp(page, uniqueEmail("signed-in-lines"));
  await solve(page, daily);
  await expect(line(page, "account_email")).toBeVisible();
  await expect(lines(page)).toHaveCount(1);
  await expect(line(page, "account_email").getByRole("link")).toHaveAttribute("href", "/settings");

  await page.goto("/");
  await expect(line(page, "account_email")).toBeVisible();
  await line(page, "account_email").getByRole("button", { name: "Do not show this again" }).click();
  await page.reload();
  await pageReady(page);
  // Time is what is tested: a line that should not come back would be drawn just after hydration.
  await page.waitForTimeout(500);
  await expect(lines(page)).toHaveCount(0);
});

const digestChoice = async (email: string) => {
  const [row] = await query<{ notify: boolean | null }>(
    `select s.notify_digest as notify from "user" u
       left join user_settings s on s.user_id = u.id where u.email = $1`,
    [email],
  );
  return row.notify ?? false;
};

for (const ticked of [true, false]) {
  test(`the sign-up form's morning email, ${ticked ? "ticked" : "left empty"}`, async ({ page }) => {
    const email = uniqueEmail(`box-${ticked}`);
    await page.goto("/sign-up");
    const box = page.getByRole("checkbox", { name: /Email me the day's puzzles/ });
    await expect(box).not.toBeChecked();
    await page.getByLabel("Name").fill("Box Tester");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    if (ticked) await box.check();
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/sign-up"));
    expect(await digestChoice(email)).toBe(ticked);
    expect(await query("select 1 from daily_subscribers where email = $1", [email])).toEqual([]);
  });
}

test("from the morning email the box starts ticked, until the email is stopped, and emptying it stops it", async ({ page }) => {
  const email = uniqueEmail("from-email");
  const [{ id }] = await query<{ id: string }>(
    "insert into daily_subscribers (email, confirmed_at) values ($1, now()) returning id",
    [email],
  );
  const link = `/sign-up?from=daily_email&token=${emailToken("daily-confirm", id)}`;
  const box = page.getByRole("checkbox", { name: /Email me the day's puzzles/ });
  await page.goto("/sign-up?from=daily_email");
  await expect(box).not.toBeChecked();
  await page.goto(link);
  await expect(box).toBeChecked();
  await page.getByLabel("Name").fill("Box Emptier");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await box.uncheck();
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-up"));
  expect(await digestChoice(email)).toBe(false);
  expect(await query("select 1 from daily_subscribers where email = $1", [email])).toEqual([]);

  await page.context().clearCookies();
  await page.goto(link);
  await expect(box).not.toBeChecked();
});

test("offline the line is not offered, and it comes back once with the connection", async ({ page }) => {
  const posts = await events(page);
  await solve(page, await dailyAnagram());
  await expect(line(page, "daily_email")).toBeVisible();
  const footer = page.getByTestId("solved-footer");
  // Time is what is tested: a second line, or a shift, would have come by now.
  await page.waitForTimeout(1000);
  const before = await footer.boundingBox();
  await page.context().setOffline(true);
  await expect(lines(page)).toHaveCount(0);
  expect(await footer.boundingBox()).toEqual(before);
  await page.context().setOffline(false);
  await expect(line(page, "daily_email")).toBeVisible();
  expect(posts.filter((post) => post.includes("prompt_daily_email_shown"))).toHaveLength(1);
});

test("a saved copy asks nothing, as its player may be signed in", async ({ page }) => {
  const daily = await dailyAnagram();
  await seedSolves(page, [1, 1]);
  // The worker marks the guest page it keeps the same way.
  await page.route(`**/puzzles/anagram/${daily.slug}`, async (route) => {
    if (route.request().resourceType() !== "document") return route.continue();
    const response = await route.fetch();
    await route.fulfill({ response, body: asSavedCopy(await response.text()) });
  });
  await solve(page, daily);
  await expect(page.getByTestId("solved-footer")).toBeVisible();
  await expect(lines(page)).toHaveCount(0);
});

test("with storage that cannot be written, nothing is asked", async ({ page }) => {
  await page.addInitScript(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === "ludwig:prompts" || key === "ludwig:install-line") throw new DOMException("full", "QuotaExceededError");
      write.call(this, key, value);
    };
  });
  await solve(page, await dailyAnagram());
  await expect(page.getByTestId("solved-footer")).toBeVisible();
  await expect(lines(page)).toHaveCount(0);
});

test("signing up from the third solve keeps the three and takes over the emailed address", async ({ page }) => {
  const posts = await events(page);
  const email = uniqueEmail("from-prompt");
  await query("insert into daily_subscribers (email, confirmed_at) values ($1, now())", [email]);
  const puzzles = await curatedAnagrams(3);
  for (const puzzle of puzzles) await solve(page, puzzle);
  await line(page, "solves").getByRole("link").click();
  await expect(page).toHaveURL(/\/sign-up\?from=solves/);
  await expect.poll(() => posts.join()).toContain("prompt_solves_followed");

  await page.getByLabel("Name").fill("From Prompt");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  const signedUp = () => query("select 1 from events where kind_key = 'prompt_solves_signed_up'");
  const before = (await signedUp()).length;
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-up"));

  await expect.poll(async () => (await attemptsFor(email)).filter(({ completed }) => completed).length).toBe(3);
  expect(await query("select 1 from daily_subscribers where email = $1", [email])).toEqual([]);
  expect(await digestChoice(email)).toBe(true);
  expect((await signedUp()).length).toBeGreaterThan(before);
  await page.goto("/casebook");
  await expect(page.getByRole("heading", { name: /Casebook/ })).toBeVisible();
});

/** The footer and the board with the line, against the same page once it is closed. */
async function expectNoRoomTaken(page: Page, id: string) {
  const footer = page.getByTestId("solved-footer");
  const board = page.getByTestId("solver").locator("> *").first();
  await expect(line(page, id)).toBeVisible();
  // Time is what is tested: a second line, or a shift, would have come by now.
  await page.waitForTimeout(1000);
  const [withLine, boardWithLine] = [await footer.boundingBox(), await board.boundingBox()];
  await line(page, id).getByRole("button", { name: "Do not show this again" }).click();
  await expect(line(page, id)).toHaveCount(0);
  expect(withLine!.height).toBeLessThanOrEqual((await footer.boundingBox())!.height + 1);
  expect(await board.boundingBox()).toEqual(boardWithLine);
}

test("the line takes no room of its own in the solved footer", async ({ page }) => {
  await solve(page, await dailyAnagram());
  await expectNoRoomTaken(page, "daily_email");
});

test("nor in the panel layout", async ({ page }) => {
  // A whole sudoku is typed in.
  test.slow();
  const sudoku = await sudokuPuzzle();
  await seedSolves(page, [0, 0]);
  await openPuzzle(page, sudoku);
  await hydrated(page.getByRole("grid", { name: "Sudoku" }));
  for (const { row, col, digit } of sudoku.solution) {
    if (sudoku.givens.some((given) => given.row === row && given.col === col)) continue;
    await page.locator(`[role="gridcell"][aria-label^="Row ${row + 1}, column ${col + 1},"]`).click();
    await page.keyboard.press(String(digit));
  }
  await expectNoRoomTaken(page, "solves");
});

test.describe("a visitor who accepted the cookie", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("never has their ID on a line's events", async ({ page }) => {
    const posts = await events(page);
    const sent = () => posts.map((post) => JSON.parse(post) as { kind: string; visitorId?: string });
    await page.goto("/about");
    await page.getByRole("button", { name: "Accept" }).click();
    await solve(page, await dailyAnagram());
    await line(page, "daily_email").getByRole("button", { name: /Send me tomorrow's/ }).click();
    await expect.poll(() => sent().filter(({ kind }) => kind.startsWith("prompt_")).length).toBeGreaterThan(1);
    expect(sent().find(({ kind }) => kind === "puzzle_started")?.visitorId).toBeTruthy();
    expect(sent().filter(({ kind, visitorId }) => kind.startsWith("prompt_") && visitorId)).toEqual([]);
  });
});
