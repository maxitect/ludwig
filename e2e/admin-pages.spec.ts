import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { databaseAvailable, grantAdmin } from "./helpers/db";

const PAGE = "/admin/pages";
const FIGURES = ["Seen but not clicked", "Sort pages by", "The three sources count different days"];

/** The response and the rendered page both, so neither the HTML nor the RSC payload carries the figures. */
async function expectNotFound(page: Page) {
  const response = await page.goto(PAGE);
  const body = (await response?.text()) ?? "";
  for (const text of FIGURES) expect(body).not.toContain(text);
  await expect(page).toHaveTitle(/Not found/);
  for (const text of FIGURES) await expect(page.getByText(text)).toHaveCount(0);
}

test("a signed-out visitor gets the not-found page at /admin/pages", async ({ page }) => {
  await expectNotFound(page);
});

test("a signed-in non-admin gets the not-found page at /admin/pages", async ({ page }) => {
  await signUp(page, uniqueEmail("admin-pages"));
  await expectNotFound(page);
});

test("an admin sees the page funnel", async ({ page }) => {
  test.skip(!databaseAvailable, "grants the admin row in the local database");
  const email = uniqueEmail("admin-pages-owner");
  await signUp(page, email);
  await grantAdmin(email);
  await page.goto(PAGE);
  await expect(page.getByRole("navigation", { name: "Sort pages by" })).toBeVisible();
  await expect(page.getByText("The three sources count different days")).toBeVisible();
});
