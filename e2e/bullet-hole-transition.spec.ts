import { expect, type Page, test } from "@playwright/test";
import { hydrated } from "./helpers/solve";

const origin = (page: Page) =>
  page.evaluate(() => {
    const style = document.documentElement.style;
    return { x: style.getPropertyValue("--vt-x"), y: style.getPropertyValue("--vt-y") };
  });

test("the tear into the Collection starts at the clicked point, and other clicks are not measured", async ({ page }) => {
  await page.goto("/");
  const cta = page.getByRole("link", { name: "Enter the Collection" });
  await hydrated(cta);

  await page.locator(".seq-hero p").click();
  expect(await origin(page)).toEqual({ x: "", y: "" });

  await cta.scrollIntoViewIfNeeded();
  const box = (await cta.boundingBox())!;
  const offset = { x: Math.round(box.width / 4), y: Math.round(box.height / 3) };
  await cta.click({ position: offset });
  await page.waitForURL((url) => url.pathname === "/puzzles");

  const clicked = await origin(page);
  expect(parseFloat(clicked.x)).toBeCloseTo(box.x + offset.x, 0);
  expect(parseFloat(clicked.y)).toBeCloseTo(box.y + offset.y, 0);
});
