import { expect, test, type Page } from "@playwright/test";
import { BROWSER_STORAGE } from "../src/config/browser-storage";
import { PASSWORD, signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle } from "./helpers/content";
import { databaseAvailable, attemptsFor } from "./helpers/db";
import { openPuzzle, typeAnagram } from "./helpers/solve";

const listed = (store: "cookie" | "local storage" | "session storage") =>
  BROWSER_STORAGE.filter((item) => item.store === store).map(({ name }) =>
    name.replace("__Secure-", ""),
  );

const matchesList = (name: string, names: string[]) =>
  names.some((entry) => {
    const [head] = entry.split(/[<…,]/);
    return name === entry || name.startsWith(head.trim());
  });

async function openSettings(page: Page) {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { level: 1, name: /Settings/ })).toBeVisible();
}

test.describe("privacy and cookies pages", () => {
  test("both read in a column wider than a text line and are linked from the footer and the old anchor", async ({ page }) => {
    for (const [path, heading] of [
      ["/privacy", "Privacy"],
      ["/cookies", "Cookies"],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: new RegExp(heading) })).toBeVisible();
      const width = await page.locator("main").evaluate((el) => el.getBoundingClientRect().width);
      expect(width).toBeLessThanOrEqual(768);
      if (page.viewportSize()!.width >= 1024) expect(width).toBeGreaterThan(640);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
    await page.goto("/about");
    await expect(page.locator("footer").getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    await expect(page.locator("footer").getByRole("link", { name: "Cookies" })).toHaveAttribute("href", "/cookies");
    await page.goto("/about#privacy");
    await expect(page).toHaveURL(/\/privacy$/);
  });

  test("the privacy notice carries every item the ICO asks for", async ({ page }) => {
    await page.goto("/privacy");
    for (const name of [
      "Who is responsible",
      "What is kept, and why",
      "How long it is kept",
      "Who else handles it",
      "Your rights",
      "If you are unhappy",
      "Do you have to give any of this?",
      "Automated decisions",
      "Children",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: "ico.org.uk/make-a-complaint" })).toHaveAttribute(
      "href",
      "https://ico.org.uk/make-a-complaint/",
    );
    await expect(page.getByText("Last updated:")).toBeVisible();
  });
});

test.describe("what the browser really holds is on the cookies page", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("signed out, after Accept and after Reject", async ({ page }) => {
    await page.goto("/puzzles");
    await page.waitForLoadState("networkidle");
    const names = async () => (await page.context().cookies()).map(({ name }) => name);
    expect(await names()).toEqual([]);
    await page.getByRole("button", { name: "Accept" }).click();
    expect((await names()).sort()).toEqual(["ludwig_consent", "ludwig_vid"]);
    await page.getByRole("button", { name: "Cookie settings" }).click();
    await page.getByRole("button", { name: "Reject" }).click();
    expect(await names()).toEqual(["ludwig_consent"]);
    for (const name of await names()) expect(listed("cookie")).toContain(name);
    const storage = await page.evaluate(() => [
      ...Object.keys(localStorage),
      ...Object.keys(sessionStorage),
    ]);
    for (const key of storage) expect(matchesList(key, [...listed("local storage"), ...listed("session storage")]), key).toBe(true);
  });

  test("signed in", async ({ page }) => {
    await signUp(page, uniqueEmail("cookies"));
    await page.goto("/puzzles");
    await page.waitForLoadState("networkidle");
    const cookies = (await page.context().cookies()).map(({ name }) => name.replace("__Secure-", ""));
    expect(cookies).toEqual(expect.arrayContaining(["better-auth.session_token"]));
    for (const name of cookies) expect(listed("cookie"), name).toContain(name);
  });
});

test.describe("settings: your data", () => {
  test("downloads a JSON export of the account, and refuses a signed-out request", async ({ page, request }) => {
    const email = uniqueEmail("export");
    await signUp(page, email, "Export Tester");
    await openSettings(page);
    const plain = page.getByRole("radiogroup", { name: "Plain pages instead of the 3D Desk and Casebook" }).getByRole("radio", { name: "On" });
    await plain.click();
    await expect(plain).toBeChecked();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    const response = await page.request.get("/api/account/export");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toBe("no-store");
    expect(response.headers()["content-disposition"]).toContain("attachment");
    const data = await response.json();
    expect(data.account.email).toBe(email);
    expect(Object.keys(data).sort()).toEqual(
      [
        "account",
        "attempts",
        "deskUnlocked",
        "emailPreferences",
        "exportedAt",
        "favouriteTypes",
        "feedback",
        "ratings",
        "settings",
        "streaks",
        "typeVisits",
      ].sort(),
    );
    expect(data.settings.flatDesk).toBe(true);
    expect((await request.get("/api/account/export")).status()).toBe(401);
  });

  test("deleting the account needs the password, then removes it and lands on the confirmation", async ({ page }) => {
    const email = uniqueEmail("delete");
    await signUp(page, email, "Delete Tester");
    await openSettings(page);
    await page.getByRole("button", { name: "Delete my account" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText(email);
    await dialog.getByRole("button", { name: "Delete for good" }).click();
    await expect(dialog.getByRole("alert")).toBeVisible();
    await dialog.getByLabel("Password").fill("not-the-password");
    await dialog.getByRole("button", { name: "Delete for good" }).click();
    await expect(dialog.getByRole("alert")).toContainText("isn't your password");
    await openSettings(page);
    await expect(page.getByRole("button", { name: "Delete my account" })).toBeVisible();

    await page.getByRole("button", { name: "Delete my account" }).click();
    await page.getByRole("alertdialog").getByLabel("Password").fill(PASSWORD);
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete for good" }).click();
    await expect(page).toHaveURL(/\/account-deleted$/);
    await expect(page.getByRole("heading", { level: 1, name: /Account deleted/ })).toBeVisible();
    if (databaseAvailable) expect(await attemptsFor(email)).toEqual([]);
    await openSettings(page);
    await expect(page.getByRole("button", { name: "Delete my account" })).toHaveCount(0);
    await page.goto("/sign-in");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/sign-in/);
  });
});

test.describe("settings: signed-out progress", () => {
  test("Clear progress on this device empties the stored progress", async ({ page }) => {
    const anagram = await anagramPuzzle();
    await openPuzzle(page, anagram);
    await typeAnagram(page, anagram.letters.slice(0, 2));
    const keys = () => page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("ludwig:progress:")));
    await expect.poll(keys).not.toEqual([]);
    await openSettings(page);
    await page.getByRole("button", { name: "Clear progress on this device" }).click();
    await expect(page.getByRole("status")).toContainText("Cleared");
    expect(await keys()).toEqual([]);
  });
});
