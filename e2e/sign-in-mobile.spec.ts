import { expect, test } from "@playwright/test";
import { createAccount, PASSWORD, uniqueEmail } from "./helpers/auth";

test.skip(({ isMobile }) => !isMobile, "touch phones only");

test("signs in with an existing account", async ({ page, request }) => {
  const email = uniqueEmail("sign-in");
  await createAccount(request, email);

  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).tap();
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-in"));
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveCount(0);
});
