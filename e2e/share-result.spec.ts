import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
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

async function solveAnagram(page: Page) {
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

  test("a link to a puzzle is served with that puzzle's card, then forwards to it", async ({ page, request }) => {
    const anagram = await anagramPuzzle();
    const link = `/go/share-solve?to=${encodeURIComponent(`/puzzles/anagram/${anagram.slug}`)}`;
    const html = await (await request.get(link, { headers: { "User-Agent": "Twitterbot/1.0" } })).text();
    expect(html).toContain(`<meta property="og:title" content="${anagram.title}: play`);
    const image = /<meta property="og:image" content="([^"]*)"/.exec(html)![1];
    const card = await request.get(new URL(image).pathname);
    expect(card.status()).toBe(200);
    expect(card.headers()["content-type"]).toBe("image/png");
    await page.goto(link);
    await expect(page).toHaveURL(new RegExp(`/puzzles/anagram/${anagram.slug}$`));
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
    const anagram = await solveAnagram(page);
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
    await signUp(page, uniqueEmail("share-label"));
    const anagram = await solveAnagram(page);
    if (sheet) await stubShare(page, false);
    await page.addInitScript(() => {
      const boxes: string[] = [];
      Object.assign(window, { footerBoxes: boxes });
      const watch = new MutationObserver(() => {
        const footer = document.querySelector("[data-testid=solved-footer]");
        const button = footer?.querySelector("button");
        if (!footer || !button) return;
        watch.disconnect();
        const record = () => {
          const parts = [footer, button].map((element) => {
            const { x, y, width, height } = element.getBoundingClientRect();
            return `${x},${y},${width},${height}`;
          });
          // A streamed boundary arrives hidden, then is swapped in: only boxes on screen count.
          if (footer.getBoundingClientRect().width > 0) boxes.push(parts.join(" "));
        };
        const resize = new ResizeObserver(record);
        resize.observe(footer);
        resize.observe(button);
      });
      watch.observe(document, { childList: true, subtree: true });
    });
    // Reopened signed in, the solved footer comes with the page, so the label settles after it is on screen.
    await page.goto(`/puzzles/anagram/${anagram.slug}`);
    await expect(shareButton(page)).toHaveAccessibleName(sheet ? "Share result" : "Copy result");
    await expect(shareButton(page)).toBeEnabled();
    // Time is what is tested: nothing should prompt, move or be sent, however long the page is left.
    await page.waitForTimeout(500);
    const boxes = await page.evaluate(() => (window as unknown as { footerBoxes: string[] }).footerBoxes);
    expect(boxes.length).toBeGreaterThan(0);
    expect(new Set(boxes).size).toBe(1);
  });

  test("nothing prompts a share", async ({ page, context }) => {
    test.setTimeout(60_000);
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const shared: string[] = [];
    // Events are sent on production only, so the page is told it is production and the endpoint is answered here.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: () => false });
      document.addEventListener("DOMContentLoaded", () => {
        document.documentElement.dataset.analytics = "on";
      });
    });
    await page.route("**/api/events", async (route) => {
      if (route.request().postData()?.includes('"shared"')) shared.push(route.request().url());
      await route.fulfill({ status: 204 });
    });
    await solveAnagram(page);
    // Time is what is tested: nothing should prompt, move or be sent, however long the page is left.
    await page.waitForTimeout(10_000);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByTestId("solved-footer").getByRole("status")).toHaveText("");
    expect(shared).toEqual([]);
    await shareButton(page).click();
    await expect.poll(() => shared.length).toBe(1);
  });

  test("a cancelled share sheet shows no error", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await stubShare(page, true);
    await solveAnagram(page);
    await shareButton(page).click();
    await expect.poll(async () => (await shareCalls(page)).length).toBe(1);
    // Time is what is tested: nothing should prompt, move or be sent, however long the page is left.
    await page.waitForTimeout(300);
    await expect(page.getByTestId("solved-footer").getByRole("status")).toHaveText("");
    expect(errors).toEqual([]);
  });
});
