import { expect, test } from "@playwright/test";
import { analyticsOn } from "./helpers/analytics";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle } from "./helpers/content";
import { attemptsFor, databaseAvailable, eventRowsFor, grantAdmin } from "./helpers/db";
import { checkSolved, openPuzzle, typeAnagram, pageReady } from "./helpers/solve";

// The shared state has already answered the cookie notice. Accepting here shows the journey is not sent either.
test.use({ storageState: { cookies: [], origins: [] } });
test.skip(!databaseAvailable, "grants the admin row and reads the rows from the local database");

test("a browser switched off sends nothing that is counted, and the solve is still saved", async ({ page }) => {
  const posts = await analyticsOn(page);
  const insights: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/_vercel/insights")) insights.push(request.url());
  });
  const email = uniqueEmail("admin-own-visits");
  await signUp(page, email);
  await grantAdmin(email);

  await page.goto("/admin");
  await page.getByRole("button", { name: "Accept" }).click();
  const off = page.getByRole("checkbox", { name: "Don't count this browser" });
  await expect(page.getByText("This browser is counted.")).toBeVisible();
  await off.check();
  await expect(page.getByText("This browser is not counted")).toBeVisible();
  await page.reload();
  await expect(off).toBeChecked();
  posts.length = 0;

  const anagram = await anagramPuzzle();
  await openPuzzle(page, anagram);
  await typeAnagram(page, anagram.letters);
  await checkSolved(page);
  await expect
    .poll(async () => (await attemptsFor(email)).some((attempt) => attempt.completed))
    .toBe(true);
  await page.goto("/about");
  // Time is what is tested: an event that should not be sent has this long to be sent.
  await page.waitForTimeout(1000);
  expect(posts).toEqual([]);
  expect(insights).toEqual([]);
  // Accepted, so anything this browser had sent would carry its ID.
  const visitorId = (await page.context().cookies()).find((cookie) => cookie.name === "ludwig_vid")!.value;
  expect(await eventRowsFor(visitorId)).toEqual([]);

  // The same browser, switched back on, is counted again: the silence above was the switch.
  await page.goto("/admin");
  await off.uncheck();
  await page.goto("/about");
  await pageReady(page);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(() => posts.length).toBeGreaterThan(0);
});
