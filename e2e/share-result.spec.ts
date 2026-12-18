import { expect, test, type Page } from "@playwright/test";
import { anagramPuzzle } from "./helpers/content";
import { checkSolved, openPuzzle, typeAnagram } from "./helpers/solve";

const shareButton = (page: Page) =>
  page.getByTestId("solved-footer").getByRole("button", { name: /^(Share|Copy) result$/ });

/** Records every `navigator.share` call; `reject` makes it fail as a cancelled share sheet does. */
async function stubShare(page: Page, reject: boolean) {
  await page.addInitScript((cancel) => {
    const calls: ShareData[] = [];
    Object.assign(window, { shareCalls: calls });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: (data: ShareData) => {
        calls.push(data);
        return cancel
          ? Promise.reject(new DOMException("Share cancelled", "AbortError"))
          : Promise.resolve();
      },
    });
  }, reject);
}

const shareCalls = (page: Page) =>
  page.evaluate(() => (window as unknown as { shareCalls: ShareData[] }).shareCalls);

async function solveSignedOut(page: Page) {
  const anagram = await anagramPuzzle();
  await openPuzzle(page, anagram);
  await typeAnagram(page, anagram.letters);
  await checkSolved(page);
  await expect(shareButton(page)).toBeEnabled();
  return anagram;
}

test.describe("tagged /go links", () => {
  test("an unknown tag is a 404", async ({ page }) => {
    const response = await page.goto("/go/nope");
    expect(response?.status()).toBe(404);
  });

  test("a tag lands on its same-origin target", async ({ page }) => {
    await page.goto("/go/share-solve?to=/puzzles");
    await expect(page).toHaveURL(/\/puzzles$/);
  });

  test("the closed case's tag forwards to the landing", async ({ page }) => {
    await page.goto("/go/share-trail?to=%2Fsnowed-in");
    await expect(page).toHaveURL(/\/snowed-in$/);
  });

  for (const to of ["https://example.com", "//example.com"]) {
    test(`an off-site target (${to}) lands on /`, async ({ page }) => {
      await page.goto(`/go/share-solve?to=${encodeURIComponent(to)}`);
      await expect(page).toHaveURL((url) => url.origin !== "https://example.com" && url.pathname === "/");
    });
  }
});

test.describe("Share on the solved footer", () => {
  test("shares a spoiler-free result signed out", async ({ page, context }, info) => {
    const sheet = info.project.name === "mobile";
    if (sheet) await stubShare(page, false);
    else await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const anagram = await solveSignedOut(page);
    const slip = (await page.getByTestId("share-slip").innerText()).trim();
    await shareButton(page).click();
    const link = `/go/share-solve?to=${encodeURIComponent(`/puzzles/anagram/${anagram.slug}`)}`;
    let shared: string;
    if (sheet) {
      const [call] = await shareCalls(page);
      expect(call.url).toBe(new URL(link, page.url()).href);
      shared = `${call.text}\n${call.url}`;
    } else {
      await expect(page.getByText("Copied to the clipboard.")).toBeVisible();
      shared = await page.evaluate(() => navigator.clipboard.readText());
    }
    const lines = shared.split("\n");
    expect(lines.slice(0, -1).join("\n")).toBe(slip);
    expect(lines[0]).toBe(anagram.title);
    expect(lines[1]).toMatch(/^Solved in \d\d:\d\d$/);
    expect(lines[2]).toBe("No hints");
    expect(lines.some((line) => line.startsWith("Streak"))).toBe(false);
    expect(lines.at(-1)).toBe(new URL(link, page.url()).href);
    expect(shared.toLowerCase()).not.toContain(anagram.letters);
  });

  test("the label says what will happen and the footer does not move when it settles", async ({
    page,
  }, info) => {
    const sheet = info.project.name === "mobile";
    if (sheet) await stubShare(page, false);
    await solveSignedOut(page);
    await expect(shareButton(page)).toHaveAccessibleName(sheet ? "Share result" : "Copy result");
    const footer = page.getByTestId("solved-footer");
    const before = await footer.boundingBox();
    await page.waitForTimeout(500);
    expect(await footer.boundingBox()).toEqual(before);
  });

  test("nothing prompts a share", async ({ page }) => {
    const events: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/api/events") && request.postData()?.includes("shared")) {
        events.push(request.url());
      }
    });
    await solveSignedOut(page);
    await page.waitForTimeout(3000);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByTestId("solved-footer").getByRole("status")).toHaveText("");
    expect(events).toEqual([]);
  });

  test("a cancelled share sheet shows no error", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await stubShare(page, true);
    await solveSignedOut(page);
    await shareButton(page).click();
    await expect.poll(async () => (await shareCalls(page)).length).toBe(1);
    await page.waitForTimeout(300);
    await expect(page.getByTestId("solved-footer").getByRole("status")).toHaveText("");
    expect(errors).toEqual([]);
  });
});
