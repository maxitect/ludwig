import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { databaseAvailable, puzzleIdFor } from "./helpers/db";

const STEPS = [
  { typeKey: "acrostic", slug: "the-guest-register", state: { answer: "x" } },
  { typeKey: "caesar", slug: "the-note-under-the-door", state: { answer: "x" } },
  { typeKey: "spot-difference", slug: "room-12", state: { found: [] } },
  { typeKey: "gear-train", slug: "the-hall-clock", state: { cogs: [] } },
  { typeKey: "reverse-chess", slug: "the-lounge-game", state: { plies: [] } },
  {
    typeKey: "rota",
    slug: "the-night-rota",
    state: { swaps: [], instigatorWorkerId: null },
  },
] as const;

const SHOTS = ".verification/T185";

test.skip(!databaseAvailable, "needs the local database for the puzzle ids");

/** Records `count` steps as solved in this browser, the way a finished solve leaves them. */
async function solveLocally(page: Page, upTo: number) {
  const entries = await Promise.all(
    STEPS.slice(0, upTo).map(async (step) => ({
      id: await puzzleIdFor(step.typeKey, step.slug),
      step,
    })),
  );
  await page.evaluate((list) => {
    for (const { id, step } of list) {
      localStorage.setItem(
        `ludwig:progress:${id}`,
        JSON.stringify({
          typeKey: step.typeKey,
          state: step.state,
          startedAt: Date.now() - 60_000,
          completedAt: Date.now(),
          durationMs: 60_000,
        }),
      );
    }
  }, entries);
  await page.reload();
}

async function shoot(page: Page, name: string, project: string) {
  for (const theme of ["paper", "ink"]) {
    await page.evaluate(
      (value) => document.documentElement.setAttribute("data-theme", value),
      theme,
    );
    await page.screenshot({
      path: `${SHOTS}/${project}-${name}-${theme}.png`,
      fullPage: true,
    });
  }
  await page.evaluate(() =>
    document.documentElement.setAttribute("data-theme", "paper"),
  );
}

const caseFile = (page: Page) => page.getByTestId("case-file");
const facts = (page: Page) => page.locator("[data-fact]");

async function isReleased(page: Page) {
  const response = await page.request.get("/puzzles/accusation/the-accusation");
  return response.status() !== 404;
}

test("the trail is played from the first step to a closed case, signed out", async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  test.skip(
    !(await isReleased(page)),
    "the trail is not released here (seed with TRAIL_AIR_DATE in the past)",
  );
  const project = info.project.name;

  await page.goto("/snowed-in");
  await expect(page.getByRole("heading", { name: "The Snowed-In Case" })).toBeVisible();
  await expect(caseFile(page)).toHaveCount(0);
  await shoot(page, "0-start", project);

  await solveLocally(page, 3);
  await expect(facts(page)).toHaveCount(3);
  await expect(facts(page).first()).toContainText("Ines Bell went on leave");
  await expect(page.getByText("The window was frozen shut")).toBeVisible();
  await expect(page.getByText("The lift runs off the hall clock")).toHaveCount(0);
  await shoot(page, "3-three-steps", project);

  await solveLocally(page, 6);
  await expect(facts(page)).toHaveCount(6);
  await expect(page.getByTestId("case-closed")).toHaveCount(0);
  await shoot(page, "6-six-steps", project);

  await page.getByRole("link", { name: "The Accusation" }).click();
  await page.waitForURL("**/puzzles/accusation/the-accusation");
  const accuse = page.getByRole("button", { name: "Accuse" });
  await expect(accuse).toBeVisible();
  await page.waitForLoadState("networkidle");

  await page.getByRole("radio", { name: "Ines Bell" }).check({ force: true });
  await page
    .getByRole("radio", { name: "With the pass key, through the corridor door" })
    .check({ force: true });
  await page.getByRole("radio", { name: "Between ten and eleven" }).check({ force: true });
  await accuse.click();
  await expect(page.getByText("Not quite. Keep going.")).toBeVisible();
  await expect(page.getByText(/Solved in/)).toHaveCount(0);

  await page.getByRole("radio", { name: "Dr Nell Maddox" }).check({ force: true });
  await page.getByRole("radio", { name: "By the old service lift" }).check({ force: true });
  await page
    .getByRole("radio", { name: "Between eleven and midnight" })
    .check({ force: true });
  await accuse.click();
  await expect(page.getByText(/Solved in/)).toBeVisible();
  await expect(page.getByTestId("trail-fact")).toHaveCount(0);

  await page.getByRole("link", { name: "The case file" }).click();
  await page.waitForURL("**/snowed-in");
  await expect(page.getByTestId("case-closed")).toBeVisible();
  await expect(page.getByTestId("case-stamp")).toHaveText("Solved.");
  await expect(facts(page)).toHaveCount(6);
  await expect(page.getByRole("button", { name: /share/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /share/i })).toHaveCount(0);
  await page.waitForTimeout(800);
  await shoot(page, "7-closed", project);
});

test("a step's solved footer carries its fact and a way back to the case", async ({
  page,
}, info) => {
  test.skip(
    !(await isReleased(page)),
    "the trail is not released here (seed with TRAIL_AIR_DATE in the past)",
  );
  await page.goto("/snowed-in");
  await solveLocally(page, 5);
  if (!info.project.name.includes("mobile")) {
    await page.setViewportSize({ width: 1280, height: 650 });
  }
  await page.goto("/puzzles/reverse-chess/the-lounge-game");
  await expect(page.getByTestId("solved-footer")).toBeVisible();
  await expect(page.getByTestId("trail-fact")).toContainText(
    "For the case file: Thorne and the Colonel gave the same last move",
  );
  await page.waitForTimeout(800);
  await page.screenshot({
    path: `${SHOTS}/${info.project.name}-footer-fact.png`,
  });
  await page.getByRole("link", { name: "The case file" }).click();
  await page.waitForURL("**/snowed-in");
});

test("progress made signed out is still there after signing up", async ({
  page,
}) => {
  test.setTimeout(90_000);
  test.skip(
    !(await isReleased(page)),
    "the trail is not released here (seed with TRAIL_AIR_DATE in the past)",
  );
  await page.goto("/snowed-in");
  await solveLocally(page, 3);
  await expect(facts(page)).toHaveCount(3);

  await signUp(page, uniqueEmail("trail-finale"));
  await page.goto("/snowed-in");
  await expect(page.locator("li[data-state=solved]")).toHaveCount(3);
  await expect(facts(page)).toHaveCount(3);
});
