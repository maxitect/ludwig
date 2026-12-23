import { expect, test } from "@playwright/test";
import { createAccount, PASSWORD, uniqueEmail } from "./helpers/auth";

test.skip(({ isMobile }) => !isMobile, "touch phones only");

test("signs in with an existing account", async ({ page, request, baseURL }) => {
  const email = uniqueEmail("sign-in");
  await createAccount(request, baseURL!, email);

  // The default landing, the Desk, streams its whole 3D scene into the sign-in's response; Settings is light and protected.
  await page.goto("/sign-in?next=/settings");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).tap();
  await page.waitForURL((url) => url.pathname === "/settings");
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveCount(0);
});
