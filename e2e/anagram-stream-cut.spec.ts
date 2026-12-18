import { expect, test } from "@playwright/test";
import { firstPublishedSlug } from "./helpers/content";

test("a solve page whose stream is cut mid-response leaves a way forward", async ({ page }) => {
  const slug = await firstPublishedSlug("anagram");
  await page.goto("/puzzles/anagram");
  const link = page.locator(`a[href="/puzzles/anagram/${slug}"]`).first();
  await expect(link).toBeVisible();

  await page.route(
    (url) => url.pathname === `/puzzles/anagram/${slug}`,
    async (route) => {
      if (route.request().headers().rsc !== "1") return route.continue();
      const response = await route.fetch();
      const body = await response.body();
      await route.fulfill({ response, body: body.subarray(0, Math.floor(body.length / 2)) });
    },
  );

  await link.click();
  await expect(page.getByRole("heading", { name: "Something broke" })).toBeVisible();
  await page.screenshot({ path: ".verification/T281/ac3-cut.png" });

  await page.unroute(() => true);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Something broke" })).toBeHidden();
  await page.screenshot({ path: ".verification/T281/ac3-retry.png" });
});
