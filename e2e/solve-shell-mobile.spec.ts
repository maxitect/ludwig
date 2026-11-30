import { expect, test } from "@playwright/test";
import { firstPublishedSlug } from "./helpers/content";

test.skip(({ isMobile }) => !isMobile, "touch phones only");

test("the header and footer come back after leaving a solve page", async ({
  page,
}) => {
  const slug = await firstPublishedSlug("caesar");
  const header = page
    .getByRole("banner")
    .filter({ has: page.getByRole("link", { name: "Ludwig, home" }) });
  const footer = page.getByText(
    "Unofficial fan site, not affiliated with the BBC.",
  );

  await page.goto(`/puzzles/caesar/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(header).toBeHidden();
  await expect(footer).toBeHidden();

  await page.getByRole("link", { name: /^Back to / }).click();
  await expect(page).toHaveURL(/\/puzzles\/caesar$/);
  await expect(header).toBeVisible();
  await expect(footer).toBeVisible();

  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(header).toBeHidden();
  await expect(footer).toBeHidden();
});
