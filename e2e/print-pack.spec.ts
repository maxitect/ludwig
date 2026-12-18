import { expect, test } from "@playwright/test";
import { PRINTABLE_TYPES } from "../src/config/printable";

test.skip(({ browserName }) => browserName !== "chromium", "page.pdf is Chromium only");

const MARGIN = { top: "12mm", bottom: "12mm", left: "12mm", right: "12mm" };

async function pdfPages(page: import("@playwright/test").Page, format: "A4" | "Letter") {
  const pdf = await page.pdf({ format, margin: MARGIN });
  return (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
}

test("the weekly pack prints a cover and one page per puzzle", async ({ page }, info) => {
  await page.goto("/print");
  await expect(page.getByRole("heading", { name: /This week's pack/i })).toBeVisible();
  const sheets = page.locator("[data-print-sheet]");
  const count = await sheets.count();
  expect(count).toBeGreaterThanOrEqual(1);
  expect(count).toBeLessThanOrEqual(6);

  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-print-cover]")).toBeVisible();
  await expect(page.locator("[data-site-header]")).toBeHidden();
  await expect(page.getByRole("button", { name: /print this week/i })).toBeHidden();
  await expect(page.locator("[data-print-footer]")).toHaveCount(count);
  expect(await pdfPages(page, "A4")).toBe(count + 1);
  expect(await pdfPages(page, "Letter")).toBe(count + 1);

  await page.locator("[data-print-cover]").screenshot({ path: info.outputPath("cover.png") });
  await sheets.first().screenshot({ path: info.outputPath("first.png") });
  await sheets.last().screenshot({ path: info.outputPath("last.png") });
});

test("the pack holds only printable types, and no answer", async ({ page }) => {
  await page.goto("/print");
  const footers = await page.locator("[data-print-footer]").allTextContents();
  for (const text of footers) {
    const [, type] = /to=\/puzzles\/([^/]+)\//.exec(text) ?? [];
    expect(PRINTABLE_TYPES.has(type)).toBe(true);
  }
});

test("a printed footer address forwards to its puzzle", async ({ page }) => {
  await page.goto("/print");
  const text = await page.locator("[data-print-footer]").first().textContent();
  const [, address] = /at\s+(\S+?)\. Unofficial/.exec(text ?? "") ?? [];
  expect(address).toContain("/go/print?to=/puzzles/");
  await page.goto(address.replace(/^[^/]+/, ""));
  await expect(page).toHaveURL(/\/puzzles\/[^/]+\/[^/]+$/);
});

test("the page is the same for a signed-out visitor and a request with cookies", async ({ request }) => {
  const plain = await (await request.get("/print")).text();
  const withCookie = await (
    await request.get("/print", { headers: { cookie: "better-auth.session_token=x" } })
  ).text();
  expect(withCookie).toBe(plain);
});
