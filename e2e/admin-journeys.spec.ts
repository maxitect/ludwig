import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { databaseAvailable, grantAdmin } from "./helpers/db";

const PAGE = "/admin/journeys";
const FIGURES = ["Where visits came from", "Only visitors who accepted the cookie"];

async function expectNotFound(page: Page) {
  const response = await page.goto(PAGE);
  const body = (await response?.text()) ?? "";
  for (const text of FIGURES) expect(body).not.toContain(text);
  await expect(page).toHaveTitle(/Not found/);
}

test("a signed-out visitor gets the not-found page at /admin/journeys", async ({ page }) => {
  await expectNotFound(page);
});

test("a signed-in non-admin gets the not-found page at /admin/journeys", async ({ page }) => {
  await signUp(page, uniqueEmail("admin-journeys"));
  await expectNotFound(page);
});

test("an admin sees the visits and their source summary", async ({ page }) => {
  test.skip(!databaseAvailable, "grants the admin row in the local database");
  const email = uniqueEmail("admin-journeys-owner");
  await signUp(page, email);
  await grantAdmin(email);
  await page.goto(PAGE);
  await expect(page.getByText("Only visitors who accepted the cookie")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Play" })).toBeVisible();
});
