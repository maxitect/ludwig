import { expect, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle } from "./helpers/content";
import {
  checkSolved,
  hydrated,
  openPuzzle,
  typeAnagram,
} from "./helpers/solve";

/** These check the Desk's shelves, which the 3D hero replaces from `sm` up when motion is allowed. */
test.use({ reducedMotion: "reduce" });

test("the Desk lists an unfinished puzzle until it is solved", async ({
  page,
}) => {
  const anagram = await anagramPuzzle();
  await page.goto("/");
  await expect(page.locator(".title-sequence")).toBeVisible();

  await signUp(page, uniqueEmail("desk"));
  await page.goto("/");
  await expect(page.locator(".title-sequence")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Continue", level: 2 }),
  ).toBeVisible();
  await expect(page.getByRole("region", { name: "Continue" }).getByText("Nothing in progress")).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Continue" })
      .getByRole("link", { name: "Play anything" }),
  ).toBeVisible();

  await openPuzzle(page, anagram);
  const saved = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" && response.status() === 200,
  );
  await typeAnagram(page, anagram.letters.slice(0, 2));
  await saved;

  await page.goto("/");
  const continuing = page.getByRole("region", { name: "Continue" });
  await expect(
    continuing.getByRole("link", { name: anagram.title }),
  ).toBeVisible();
  await expect(continuing.locator(".paper-sheet svg")).toBeVisible();
  await expect(
    continuing
      .locator("div:has(> h2)")
      .getByRole("link", { name: "Play anything" }),
  ).toBeVisible();

  await page.goto(`/puzzles/${anagram.typeKey}/${anagram.slug}`);
  await hydrated(page.getByRole("group", { name: "Anagram", exact: true }));
  await typeAnagram(page, anagram.letters.slice(2));
  await checkSolved(page);

  await page.goto("/");
  await expect(
    continuing.getByRole("link", { name: anagram.title }),
  ).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Continue" }).getByText("Nothing in progress")).toBeVisible();
  await expect(page.getByRole("region", { name: "Your stats" })).toHaveCount(0);

  await page.goto("/casebook");
  const stats = page.getByRole("article", { name: /Streaks and totals/ });
  await expect(stats.locator("dd").first()).toHaveText("1");
});

test("a stale session cookie gets the landing, not a broken Desk", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { name: "better-auth.session_token", value: "stale.token", url: baseURL },
  ]);
  await page.goto("/");
  await expect(page.locator(".title-sequence")).toBeVisible();
  await expect(page.locator("main")).toHaveCount(1);
});
