import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle, sudokuPuzzle } from "./helpers/content";
import { databaseAvailable, feedbackRows, ratingsFor } from "./helpers/db";
import { checkSolved, hydrated, openPuzzle, typeAnagram, pageReady } from "./helpers/solve";

test.skip(!databaseAvailable, "reads the local database");

/** Each test sends from its own documentation-range address, so runs don't share the hourly limit. */
test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({
    "x-forwarded-for": `203.0.${octet()}.${octet()}`,
  });
});

const note = (label: string) => `made-up ${label} ${Date.now()} ${Math.random().toString(36).slice(2, 8)}`;

/** Fills the open report form, sends it and returns the names of the fields the request carried. */
async function sendReport(page: Page, reason: string, body: string) {
  const dialog = page.getByRole("dialog", { name: "Report a problem" });
  await dialog.getByRole("radio", { name: reason }).check();
  await dialog.getByRole("textbox", { name: "Your note" }).fill(body);
  const request = page.waitForRequest(
    (candidate) => candidate.method() === "POST" && (candidate.postData() ?? "").includes(body),
  );
  await dialog.getByRole("button", { name: "Send" }).click();
  const sent = (await request).postData()!;
  await expect(dialog.getByText("Your message has been sent.")).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  return [...sent.matchAll(/; name="([^"]*)"/g)]
    .map(([, name]) => name.replace(/^_?\d+_/, ""))
    .filter((name) => !name.startsWith("$") && name !== "0")
    .sort();
}

const reportButton = (page: Page) => page.getByRole("button", { name: "Report a problem", exact: true });
const rating = (page: Page) => page.getByRole("group", { name: "Rate this puzzle" });

async function openAnagram(page: Page) {
  const anagram = await anagramPuzzle();
  await openPuzzle(page, anagram);
  const board = page.getByRole("group", { name: "Anagram", exact: true });
  await hydrated(board);
  return anagram;
}

test("a signed-out player reports a puzzle before and after solving it, without their answer", async ({ page, isMobile }) => {
  const anagram = await openAnagram(page);
  await typeAnagram(page, anagram.letters.slice(0, 2));
  const before = note("before");
  await reportButton(page).click();
  expect(await sendReport(page, "Clue or wording", before)).toEqual(["body", "puzzleId", "reason"]);
  expect(await feedbackRows(before)).toEqual([
    { reason: "puzzle-wording", puzzle: anagram.slug, type: null, signedIn: false, replyEmail: null },
  ]);

  await typeAnagram(page, anagram.letters.slice(2));
  if (isMobile) await page.getByRole("button", { name: "Check", exact: true }).scrollIntoViewIfNeeded();
  await checkSolved(page);
  await expect(rating(page)).toHaveCount(0);
  const after = note("after");
  await reportButton(page).click();
  await sendReport(page, "Display or controls", after);
  expect(await feedbackRows(after)).toEqual([
    expect.objectContaining({ reason: "puzzle-display", puzzle: anagram.slug }),
  ]);
});

test("the puzzle menu reports a problem on a phone", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the menu shows in solve mode only");
  const sudoku = await sudokuPuzzle();
  await openPuzzle(page, sudoku);
  await expect(reportButton(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Puzzle menu" }).click();
  await page.getByRole("menuitem", { name: "Report a problem with this puzzle" }).click();
  const body = note("menu");
  expect(await sendReport(page, "Wrong answer or more than one answer", body)).toEqual(["body", "puzzleId", "reason"]);
  expect(await feedbackRows(body)).toEqual([
    expect.objectContaining({ reason: "puzzle-answer", puzzle: sudoku.slug }),
  ]);
});

test("a signed-in player rates a solved puzzle, changes it and takes it back", async ({ page }) => {
  const email = uniqueEmail("rating");
  await signUp(page, email);
  const anagram = await openAnagram(page);
  await expect(rating(page)).toHaveCount(0);
  await typeAnagram(page, anagram.letters);
  await checkSolved(page);
  // Nothing opens or pops up to ask.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);

  const liked = rating(page).getByRole("button", { name: "Liked it" });
  const notForMe = rating(page).getByRole("button", { name: "Not for me" });
  await expect(liked).toHaveAttribute("aria-pressed", "false");
  await expect(notForMe).toHaveAttribute("aria-pressed", "false");

  await liked.click();
  await expect(liked).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => ratingsFor(email)).toEqual([true]);
  await notForMe.click();
  await expect(liked).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => ratingsFor(email)).toEqual([false]);
  await expect(notForMe).toBeEnabled();
  await page.reload();
  await pageReady(page);
  await expect(notForMe).toHaveAttribute("aria-pressed", "true");
  await expect(notForMe).toBeEnabled();
  await notForMe.click();
  await expect(notForMe).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => ratingsFor(email)).toEqual([]);

  const signedIn = note("signed in");
  await reportButton(page).click();
  expect(await sendReport(page, "Other", signedIn)).toEqual(["body", "puzzleId", "reason"]);
  expect(await feedbackRows(signedIn)).toEqual([
    { reason: "puzzle-other", puzzle: anagram.slug, type: null, signedIn: true, replyEmail: null },
  ]);
});

test("nothing asks for feedback after signing in or on a type page", async ({ page }) => {
  await signUp(page, uniqueEmail("quiet"));
  for (const path of ["/", "/puzzles/anagram"]) {
    await page.goto(path);
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Feedback" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
  }
});

test("the type page and the footer lead to the form, which refuses a sixth message in an hour", async ({ page }) => {
  await page.goto("/puzzles/anagram");
  await page.getByRole("link", { name: "Feedback on Anagram" }).click();
  await expect(page.getByRole("heading", { name: /About Anagram/ })).toBeVisible();

  const form = page.locator("form").filter({ has: page.getByRole("textbox", { name: "Your note" }) });
  const send = async (reason: string, body: string) => {
    await hydrated(form);
    await form.getByRole("radio", { name: reason }).check();
    await form.getByRole("textbox", { name: "Your note" }).fill(body);
    await form.getByRole("button", { name: "Send" }).click();
  };
  const sent = page.getByText("Your message has been sent.");

  const onType = note("type");
  await send("Bug", onType);
  await expect(sent).toBeVisible();
  expect(await feedbackRows(onType)).toEqual([
    { reason: "bug", puzzle: null, type: "anagram", signedIn: false, replyEmail: null },
  ]);

  await page.goto("/puzzles");
  await page.getByRole("contentinfo").getByRole("link", { name: "Feedback" }).click();
  await expect(page.getByRole("heading", { name: "About the site" })).toBeVisible();
  const onSite = note("site");
  await page.getByRole("textbox", { name: /Email/ }).fill("reader@test.local");
  await send("Idea", onSite);
  await expect(sent).toBeVisible();
  expect(await feedbackRows(onSite)).toEqual([
    { reason: "idea", puzzle: null, type: null, signedIn: false, replyEmail: "reader@test.local" },
  ]);

  for (let count = 3; count <= 5; count++) {
    await page.goto("/feedback");
    await send("Other", note(`number ${count}`));
    await expect(sent).toBeVisible();
  }
  await page.goto("/feedback");
  const sixth = note("sixth");
  await send("Other", sixth);
  await expect(page.getByText("That is five messages in an hour.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Your note" })).toHaveValue(sixth);
  expect(await feedbackRows(sixth)).toEqual([]);
});
