import { expect, test, type Page } from "@playwright/test";
import { openCaseFile } from "./helpers/case-file";
import { currentAirDate, isCardWindowOver } from "../src/config/trail";
import { londonDate } from "../src/utils/london-time";
import { openPuzzle } from "./helpers/solve";

const solved = (page: Page) =>
  expect(page.getByText(/Solved in/).filter({ visible: true })).toBeVisible();
const facts = (page: Page) =>
  page.locator("[data-fact]").filter({ visible: true });
const steps = (page: Page, state: string) =>
  page.locator(`li[data-state=${state}]`).filter({ visible: true });

test("the landing, the soft lock, the case file and the accusation, signed out", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "the solvers are driven with a mouse and keyboard");
  test.skip(
    (await page.request.get("/puzzles/accusation/the-accusation")).status() ===
      404,
    "the trail is not released here (seed with TRAIL_AIR_DATE in the past)",
  );
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 900 });

  await page.goto("/snowed-in");
  await expect(page.getByLabel("Email me when it starts")).toHaveCount(0);
  await expect(steps(page, "open")).toHaveCount(1);
  await expect(steps(page, "locked")).toHaveCount(6);
  await expect(facts(page)).toHaveCount(0);

  await openCaseFile(page);
  await page.getByRole("link", { name: "The Guest Register" }).click();
  await page.waitForURL("**/puzzles/acrostic/the-guest-register");
  await page.waitForLoadState("networkidle");
  const input = page.getByRole("textbox", { name: "The hidden message" });
  await input.click();
  await page.keyboard.type("bell away room eleven sealed");
  await page.keyboard.press("Enter");
  await solved(page);
  await expect(page.getByTestId("trail-fact").filter({ visible: true })).toContainText(
    "Ines Bell went on leave",
  );

  await page.getByRole("link", { name: "The case file", exact: true }).click();
  await page.waitForURL("**/snowed-in");
  await expect(steps(page, "solved")).toHaveCount(1);
  await expect(steps(page, "open")).toHaveCount(1);
  await expect(steps(page, "locked")).toHaveCount(5);
  await expect(facts(page)).toHaveCount(1);
  await expect(facts(page)).toContainText("Ines Bell went on leave");

  await openPuzzle(page, { typeKey: "accusation", slug: "the-accusation" });
  const accuse = page.getByRole("button", { name: "Accuse" });
  await page.getByRole("radio", { name: "Jasper Thorne" }).check({ force: true });
  await page.getByRole("radio", { name: "By the old service lift" }).check({ force: true });
  await page.getByRole("radio", { name: "Between eleven and midnight" }).check({ force: true });
  await accuse.click();
  await expect(page.getByText("Not quite. Keep going.")).toBeVisible();
  await page.getByRole("radio", { name: "Dr Nell Maddox" }).check({ force: true });
  await accuse.click();
  await solved(page);

  await page.goto("/snowed-in");
  await expect(page.getByTestId("case-closed").filter({ visible: true })).toContainText(
    "You named Dr Nell Maddox",
  );
});

/** Reads the air date as the server does, so run it with the server's `TRAIL_AIR_DATE`. */
test("the home page card shows until 14 days past the air date, and the route remains", async ({
  page,
}) => {
  const over = isCardWindowOver(londonDate(new Date()), currentAirDate());
  await page.goto("/");
  await expect(page.getByTestId("trail-card-status")).toHaveCount(over ? 0 : 1);
  expect((await page.request.get("/snowed-in")).status()).toBe(200);
});
