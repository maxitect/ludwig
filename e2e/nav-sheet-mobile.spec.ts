import { expect, test } from "@playwright/test";
import { BLUESKY_URL } from "../src/config/about";
import { pageReady } from "./helpers/solve";

test("the menu fits a phone on its side, and links the Bluesky account", async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto("/puzzles");
  await pageReady(page);
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
  await expect(menu.getByRole("link", { name: "Collection" })).toBeInViewport({ ratio: 1 });

  const bluesky = menu.getByRole("link", { name: "Bluesky" });
  await bluesky.scrollIntoViewIfNeeded();
  await expect(bluesky).toBeInViewport({ ratio: 1 });
  await expect(bluesky).toHaveAttribute("href", BLUESKY_URL);
  await expect(bluesky).toHaveAttribute("target", "_blank");
  await expect(bluesky).toHaveAttribute("rel", "me noopener");
});
