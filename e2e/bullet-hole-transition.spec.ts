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

  await page.evaluate(() =>
    addEventListener("click", (event) => sessionStorage.setItem("click", `${event.clientX}px,${event.clientY}px`), {
      capture: true,
      once: true,
    }),
  );
  await cta.click({ position: { x: 12, y: 9 } });
  await page.waitForURL((url) => url.pathname === "/puzzles");

  const { x, y } = await origin(page);
  expect(`${x},${y}`).toBe(await page.evaluate(() => sessionStorage.getItem("click")));
});
