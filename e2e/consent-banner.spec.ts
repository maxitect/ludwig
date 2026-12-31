import { expect, test } from "@playwright/test";
import { quickCrosswordPuzzle } from "./helpers/content";
import { openPuzzle, pageReady } from "./helpers/solve";

test.use({ storageState: { cookies: [], origins: [] } });

const cookieNames = async (page: import("@playwright/test").Page) =>
  (await page.context().cookies()).map((cookie) => cookie.name);

test.describe("cookie notice", () => {
  test("asks on a first visit without covering the page or moving it", async ({ page }) => {
    await page.goto("/about");
    const banner = page.getByTestId("consent-banner");
    await expect(banner).toBeVisible();
    await expect(banner).toHaveCSS("position", "fixed");
    const accept = await banner.getByRole("button", { name: "Accept" }).boundingBox();
    const reject = await banner.getByRole("button", { name: "Reject" }).boundingBox();
    expect(accept?.width).toBe(reject?.width);
    expect(accept?.height).toBe(reject?.height);
    await expect(banner.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    await expect(banner.getByRole("link", { name: "Cookies" })).toHaveAttribute("href", "/cookies");
    expect(await cookieNames(page)).not.toContain("ludwig_vid");

    const layout = () =>
      page.evaluate(() => ({
        footer: document.querySelector("footer")!.getBoundingClientRect().top + window.scrollY,
        height: document.documentElement.scrollHeight,
      }));
    const asked = await layout();
    const notice = await banner.evaluate((element: HTMLElement) => element.offsetHeight);
    await rejectNotice(page);
    // The room the notice takes is under the page, and goes with it.
    expect(await layout()).toEqual({ footer: asked.footer, height: asked.height - notice });
  });

  test("Reject is remembered and sets no visitor cookie", async ({ page }) => {
    await page.goto("/about");
    await rejectNotice(page);
    expect(await cookieNames(page)).toEqual(["ludwig_consent"]);
    await page.reload();
    await expect(page.getByTestId("consent-banner")).toHaveCount(0);
    expect(await cookieNames(page)).not.toContain("ludwig_vid");
  });

  test("Accept sets the visitor cookie, and Cookie settings can withdraw it or forget it", async ({ page }) => {
    await page.goto("/about");
    await page.getByRole("button", { name: "Accept" }).click();
    await expect(page.getByTestId("consent-banner")).toHaveCount(0);
    const vid = (await page.context().cookies()).find((cookie) => cookie.name === "ludwig_vid");
    expect(vid?.value).toMatch(/^[0-9a-f-]{36}$/);
    expect(vid?.sameSite).toBe("Lax");
    const thirteenMonths = (vid?.expires ?? 0) - Date.now() / 1000;
    expect(thirteenMonths).toBeGreaterThan(395 * 86_400 - 3600);

    await page.reload();
    await pageReady(page);
    await expect(page.getByTestId("consent-banner")).toHaveCount(0);
    await page.getByRole("button", { name: "Cookie settings" }).click();
    await page.getByRole("button", { name: "Reject" }).click();
    expect(await cookieNames(page)).not.toContain("ludwig_vid");

    await page.getByRole("button", { name: "Cookie settings" }).click();
    await page.getByRole("button", { name: "Accept" }).click();
    expect(await cookieNames(page)).toContain("ludwig_vid");
    await page.getByRole("button", { name: "Cookie settings" }).click();
    await page.getByRole("button", { name: "Forget me" }).click();
    expect(await cookieNames(page)).not.toContain("ludwig_vid");
  });

  test("on a solve page the notice can be answered, and then leaves Check uncovered", async ({ page }) => {
    const crossword = await quickCrosswordPuzzle();
    await openPuzzle(page, crossword);
    await expect(page.getByTestId("consent-banner")).toBeVisible();
    await rejectNotice(page);
    const check = page.getByRole("button", { name: "Check", exact: true }).filter({ visible: true });
    await expect(check).toBeEnabled();
    await check.click({ trial: true });
  });
});

async function rejectNotice(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "Reject" }).click();
  await expect(page.getByTestId("consent-banner")).toHaveCount(0);
}
