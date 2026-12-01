import { expect, test, type Page } from "@playwright/test";
import { content } from "../content/rota/the-building-site";
import { signUp, uniqueEmail } from "./helpers/auth";
import { clickCheck, hydrated, openPuzzle } from "./helpers/solve";

const SHOTS = ".verification/T195";
const SUMMING_UP = "Josiah Marrable";
const accusation = { typeKey: "accusation", slug: "the-accusation" };
const rota = { typeKey: "rota", slug: "the-building-site" };
const visible = (page: Page) =>
  page.getByTestId("epilogue").filter({ visible: true });

async function skipUnlessReleased(page: Page) {
  test.skip(
    (await page.request.get("/puzzles/accusation/the-accusation")).status() ===
      404,
    "the trail is not released here (seed with TRAIL_AIR_DATE in the past)",
  );
}

async function accuse(page: Page) {
  await openPuzzle(page, accusation);
  await hydrated(page.getByRole("button", { name: "Accuse" }));
  for (const name of [
    "Dr Nell Maddox",
    "By the old service lift",
    "Between eleven and midnight",
  ]) {
    const radio = page.getByRole("radio", { name });
    await expect(async () => {
      await page.locator("label").filter({ has: radio }).click();
      await expect(radio).toBeChecked({ timeout: 1000 });
    }).toPass({ timeout: 15_000 });
  }
  await page.getByRole("button", { name: "Accuse" }).click();
  await expect(page.getByText(/Solved in/).filter({ visible: true })).toBeVisible();
  await expect(visible(page)).toContainText(SUMMING_UP);
}

async function shoot(page: Page, name: string, project: string) {
  for (const theme of ["paper", "ink"]) {
    await page.evaluate(
      (value) => document.documentElement.setAttribute("data-theme", value),
      theme,
    );
    await page.screenshot({ path: `${SHOTS}/${project}-${name}-${theme}.png` });
  }
  await page.evaluate(() =>
    document.documentElement.setAttribute("data-theme", "paper"),
  );
}

test("signed in: the solved accusation shows its summing-up again, and an unsolved one shows none", async ({
  page,
}, { project }) => {
  await skipUnlessReleased(page);
  await signUp(page, uniqueEmail("epilogue-revisit"));
  await openPuzzle(page, accusation);
  const url = page.url();
  const html = await (await page.request.get(url)).text();
  expect(html).not.toContain(SUMMING_UP);
  const rsc = await page.request.get(url, { headers: { RSC: "1" } });
  expect(await rsc.text()).not.toContain(SUMMING_UP);

  await accuse(page);
  await page.reload();
  await expect(visible(page)).toContainText(SUMMING_UP);
  await page.waitForTimeout(800);
  expect(await visible(page).evaluate((list) => list.scrollTop)).toBe(0);
  await shoot(page, "accusation-signed-in", project.name);
});

test("signed out: the solved accusation shows its summing-up again, a tampered answer none", async ({
  page,
}, { project }) => {
  await skipUnlessReleased(page);
  await accuse(page);
  await page.reload();
  await expect(visible(page)).toContainText(SUMMING_UP);
  await page.waitForTimeout(800);
  await shoot(page, "accusation-signed-out", project.name);

  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) =>
      name.startsWith("ludwig:progress:"),
    );
    if (!key) throw new Error("no stored progress");
    const entry = JSON.parse(localStorage.getItem(key) ?? "{}");
    entry.state.choices[0].optionId = entry.state.choices[1].optionId;
    localStorage.setItem(key, JSON.stringify(entry));
  });
  await page.reload();
  await expect(page.getByText(/Solved in/).filter({ visible: true })).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.getByTestId("epilogue")).toHaveCount(0);
});

async function solveRota(page: Page) {
  await openPuzzle(page, rota);
  for (const { a, b } of [...content.solution.swaps].reverse()) {
    await page.getByTestId(`token-${a}`).filter({ visible: true }).click();
    await page.getByTestId(`token-${b}`).filter({ visible: true }).click();
  }
  await page
    .getByRole("group", { name: "Who insisted on the first swap?" })
    .filter({ visible: true })
    .getByLabel(content.solution.instigatorName)
    .check();
  await clickCheck(page);
  await expect(page.getByText(/Solved in/).filter({ visible: true })).toBeVisible();
}

for (const signedIn of [true, false]) {
  test(`${signedIn ? "signed in" : "signed out"}: a solved rota shows its timeline again`, async ({
    page,
  }) => {
    if (signedIn) await signUp(page, uniqueEmail("epilogue-rota"));
    await solveRota(page);
    await page.reload();
    const timeline = visible(page).locator("li");
    await expect(timeline).toHaveCount(content.solution.swaps.length + 1);
    await expect(timeline.last()).toContainText(
      `${content.solution.instigatorName} insisted on the first swap`,
    );
  });
}
