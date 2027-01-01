import { expect, test, type Page } from "@playwright/test";
import { Pool } from "pg";
import { verifyFullSsl } from "../src/utils/verify-full-ssl";
import { signUp, uniqueEmail } from "./helpers/auth";
import { databaseAvailable } from "./helpers/db";
import { pageReady } from "./helpers/solve";

const STEP_1 = "/puzzles/acrostic/the-guest-register";
const STEP_3 = "/puzzles/scene-difference/room-12-3d";
const LAST_STEP = "/puzzles/accusation/the-accusation";

const skipUnlessReleased = async (page: Page, path: string) =>
  test.skip(
    (await page.request.get(path)).status() === 404,
    `${path} is not released here (seed with TRAIL_AIR_DATE in the past)`,
  );

const action = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).filter({ visible: true });

/** Marks the first `steps` of the trail solved for the account, straight in the local database. */
async function solveSteps(email: string, steps: number) {
  const pool = new Pool({ connectionString: verifyFullSsl(process.env.DATABASE_URL!) });
  try {
    await pool.query(
      `insert into attempts (user_id, puzzle_id, type_key, started_at, completed_at, duration_ms)
       select u.id, p.id, p.type_key, now(), now(), 1000
         from "user" u, puzzles p join volumes v on v.id = p.volume_id
        where u.email = $1 and v.slug = 'the-snowed-in-case' and p.volume_position <= $2`,
      [email, steps],
    );
  } finally {
    await pool.end();
  }
}

test.describe("on a phone, with the cookie notice showing", () => {
  test.use({ storageState: { cookies: [], origins: [] }, hasTouch: true, isMobile: true });

  for (const [width, height] of [[360, 640], [390, 700], [390, 844]]) {
    test(`the line and the action are on the first screen at ${width}x${height}`, async ({ page }) => {
      await skipUnlessReleased(page, STEP_1);
      await page.setViewportSize({ width, height });
      await page.goto("/snowed-in");
      const notice = page.getByTestId("consent-banner");
      await expect(notice).toBeVisible();
      const noticeTop = (await notice.boundingBox())!.y;
      for (const target of [
        page.getByText("A seven-clue Christmas mystery to solve, one clue a day."),
        action(page, "Play the first clue"),
      ]) {
        // The placeholder action is swapped for the streamed one, and has no box at that instant.
        let box = await target.boundingBox();
        await expect.poll(async () => (box ??= await target.boundingBox())).not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width);
        expect(box!.y).toBeGreaterThanOrEqual(0);
        expect(box!.y + box!.height).toBeLessThanOrEqual(noticeTop);
      }
      await action(page, "Play the first clue").tap();
      await page.waitForURL(`**${STEP_1}`);
    });
  }
});

for (const [width, height] of [[1280, 800], [1440, 900]]) {
  test(`the action and the folder's invitation share the first screen at ${width}x${height}`, async ({ page }) => {
    await skipUnlessReleased(page, STEP_1);
    await page.setViewportSize({ width, height });
    await page.goto("/snowed-in");
    await expect(action(page, "Play the first clue")).toBeInViewport({ ratio: 1 });
    await expect(page.getByText("Press the file to untie it")).toBeInViewport({ ratio: 1 });
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the action still goes to clue 1", async ({ page }) => {
    await skipUnlessReleased(page, STEP_1);
    await page.goto("/snowed-in");
    await expect(action(page, "Play the first clue")).toHaveAttribute("href", STEP_1);
  });
});

test("local progress on clue 1 keeps the action on the first clue", async ({ page }) => {
  await skipUnlessReleased(page, STEP_1);
  await page.goto(STEP_1);
  await pageReady(page);
  await page.getByRole("textbox", { name: "The hidden message" }).click();
  await page.keyboard.type("bell");
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).some((key) => key.startsWith("ludwig:progress:")))).toBe(true);
  await page.goto("/snowed-in");
  // The note goes once the progress is read.
  await expect(page.getByText("The first clue takes a few minutes. No account needed.").filter({ visible: true })).toHaveCount(0);
  await action(page, "Play the first clue").click();
  await page.waitForURL(`**${STEP_1}`);
});

const signUpWithSteps = async (page: Page, steps: number) => {
  const email = uniqueEmail("trail-landing");
  await signUp(page, email);
  await solveSteps(email, steps);
  await page.goto("/snowed-in");
};

test.describe("signed in", () => {
  test.skip(!databaseAvailable, "needs the local database");

  test("two steps solved, the action plays the third clue", async ({ page }) => {
    await skipUnlessReleased(page, STEP_3);
    await signUpWithSteps(page, 2);
    await action(page, "Play the third clue").click();
    await page.waitForURL(`**${STEP_3}`);
  });

  test("six steps solved, the longest label stays on one line at 360px", async ({ page }) => {
    await skipUnlessReleased(page, LAST_STEP);
    await page.setViewportSize({ width: 360, height: 640 });
    await signUpWithSteps(page, 6);
    const button = action(page, "Play the seventh clue");
    await expect(button).toBeInViewport({ ratio: 1 });
    expect((await button.boundingBox())!.height).toBe(48);
    expect(await button.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });

  for (const [when, early] of [
    [
      "before its script has loaded",
      (page: Page) =>
        page.route("**/_next/static/**/*.js*", async (route) => {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          await route.continue().catch(() => {});
        }),
    ],
    [
      "before the solved steps are shown",
      (page: Page) =>
        page.route("**/snowed-in", async (route) => {
          const response = await route.fetch();
          const html = await response.text();
          // React spaces the reveals of streamed parts 300ms apart, so the button (shown at once here) can be pressed
          // before the step list, the last part, replaces its placeholder. This widens that gap to 1.5s.
          const reveal = html.match(/\$RC\("B:[^)]*\)/g)!.at(-1)!;
          await route.fulfill({ response, body: html.replace(reveal, () => `$RV($RB);$RB=[];$RT=performance.now()+1200;${reveal}`) });
        }),
    ],
  ] as const) {
    test(`the closed case's end comes into view when the action is pressed ${when}`, async ({ page }) => {
      await skipUnlessReleased(page, LAST_STEP);
      const email = uniqueEmail("trail-landing");
      await signUp(page, email);
      await solveSteps(email, 7);
      await early(page);
      await page.goto("/snowed-in", { waitUntil: "commit" });
      await action(page, "Read your closed case").click();
      await expect(page.locator("[data-fact]").filter({ visible: true })).toHaveCount(6);
      await expect.poll(() => page.evaluate(() => document.documentElement.hasAttribute("data-case-open"))).toBe(true);
      // Time is what is tested: the page must not scroll away again.
      await page.waitForTimeout(1000);
      await expect(page.locator("#case-file-end").filter({ visible: true })).toBeInViewport();
    });
  }

  test("all seven solved, the action goes to the case file's end", async ({ page }) => {
    await skipUnlessReleased(page, LAST_STEP);
    await signUpWithSteps(page, 7);
    await action(page, "Read your closed case").click();
    await expect(page.locator("#case-file-end").filter({ visible: true })).toBeInViewport();
  });
});
