import { execFileSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import { content } from "../src/puzzles/reverse-chess/fixtures/content/reverse-chess/dev-two-knights";
import { signUp, uniqueEmail } from "./helpers/auth";
import { dragBackwards } from "./helpers/chess";
import { clickCheck, openPuzzle } from "./helpers/solve";

const PROOF = content.proofSteps;
const RULE = "Looking one move back is not enough here.";
const solved = (page: Page) => page.getByText(/Solved in/).filter({ visible: true });
const epilogue = (page: Page) => page.getByTestId("epilogue").filter({ visible: true });

/** A puzzle of its own each time it is seeded, so the server has no cached page under its slug; removed after. */
let puzzle = { typeKey: "reverse-chess", slug: "" };

function seed(action: "add" | "remove") {
  execFileSync(
    "pnpm",
    ["exec", "tsx", "--conditions", "react-server", "e2e/helpers/seed-whole-story.ts", puzzle.slug, action],
    { stdio: "inherit", env: process.env },
  );
}

test.beforeAll(({}, { project, workerIndex }) => {
  puzzle = { ...puzzle, slug: `e2e-whole-history-${project.name}-${workerIndex}-${Date.now()}` };
  seed("add");
});
test.afterAll(() => seed("remove"));

/** Takes back the d5 pawn's capture, putting `captured` back where it stood. */
async function takeBack(page: Page, captured: "knight" | "rook") {
  await expect(async () => {
    await dragBackwards(page, "d5", "c6");
    await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  const radio = page.getByRole("radio", { name: `white ${captured}` });
  await expect(async () => {
    await radio.click();
    await expect(radio).toBeChecked({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await clickCheck(page);
}

async function expectNoProof(page: Page) {
  const url = page.url();
  for (const headers of [undefined, { RSC: "1" }]) {
    const body = await (await page.request.get(url, { headers })).text();
    for (const step of PROOF) expect(body).not.toContain(step.slice(-40));
  }
}

async function expectProof(page: Page) {
  await expect(epilogue(page).locator("li")).toHaveText(PROOF);
}

for (const signedIn of [true, false]) {
  test(`${signedIn ? "signed in" : "signed out"}: the proof appears on solving and on a later visit`, async ({
    page,
  }) => {
    if (signedIn) await signUp(page, uniqueEmail("whole-history"));
    await openPuzzle(page, puzzle);
    await expect(page.getByText(RULE, { exact: false }).first()).toBeAttached();
    await expectNoProof(page);

    // A legal take-back that is not the answer says only that it is wrong.
    await takeBack(page, "rook");
    await expect(page.getByText("Not quite. Keep going.")).toBeVisible();
    await expect(page.getByTestId("epilogue")).toHaveCount(0);

    await page.getByRole("button", { name: "Undo" }).click();
    await takeBack(page, "knight");
    await expect(solved(page)).toBeVisible();
    await expectProof(page);
    await page.reload();
    await expect(solved(page)).toBeVisible();
    await expectProof(page);
  });
}
