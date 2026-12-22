import { expect, test } from "@playwright/test";
import { stepReleaseDate } from "../src/config/trail";
import { londonDate } from "../src/utils/london-time";
import { signUp, uniqueEmail } from "./helpers/auth";
import {
  databaseAvailable,
  trailConfirmToken,
  trailReminderRows,
} from "./helpers/db";

test.skip(
  () => londonDate(new Date()) >= stepReleaseDate(1),
  "the reminder form closes when the first clue opens",
);

/** Each test posts from its own client address, so the form's per-client limit is not shared across projects and reruns. */
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 250) + 1;
  await context.setExtraHTTPHeaders({
    "x-forwarded-for": `198.51.${octet()}.${octet()}`,
  });
});

const reply = /If that address can receive email, a link is on its way/;

test("the reminder form gives one reply for a new, a repeated and a registered address", async ({
  page,
  browser,
}) => {
  const registered = uniqueEmail("trail-account");
  const account = await browser.newPage();
  await signUp(account, registered);
  await account.close();

  const fresh = uniqueEmail("trail-new");
  const replies: string[] = [];
  for (const email of [fresh, fresh, registered]) {
    await page.goto("/snowed-in");
    await page.getByLabel("Email me when it starts").fill(email);
    await page.getByRole("button", { name: "Remind me" }).click();
    const status = page.getByText(reply);
    await expect(status).toBeVisible();
    replies.push((await status.textContent()) ?? "");
  }
  expect(new Set(replies).size).toBe(1);
  if (databaseAvailable) {
    for (const email of [fresh, registered]) {
      const rows = await trailReminderRows(email);
      expect(rows).toHaveLength(1);
      expect(rows[0].confirmed).toBe(false);
    }
  }
});

test("an address is confirmed only by the button, and a tampered link is refused", async ({
  page,
}) => {
  test.skip(!databaseAvailable, "needs the local database");
  const email = uniqueEmail("trail-confirm");
  await page.goto("/snowed-in");
  await page.getByLabel("Email me when it starts").fill(email);
  await page.getByRole("button", { name: "Remind me" }).click();
  await expect(page.getByText(reply)).toBeVisible();
  const [row] = await trailReminderRows(email);
  const token = trailConfirmToken(row.id);

  await page.goto(`/snowed-in/confirm?token=${token}x`);
  await expect(page.getByText("This link is not valid.")).toBeVisible();

  await page.goto(`/snowed-in/confirm?token=${token}`);
  await expect(page.getByRole("button", { name: "Confirm" })).toBeVisible();
  expect((await trailReminderRows(email))[0].confirmed).toBe(false);

  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText(/^Confirmed\./)).toBeVisible();
  expect((await trailReminderRows(email))[0].confirmed).toBe(true);
});
