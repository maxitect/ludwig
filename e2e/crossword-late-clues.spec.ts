import { expect, test } from "@playwright/test";
import { content as finePrint } from "../content/crossword/fine-print";
import { hydrated } from "./helpers/solve";

test.skip(({ isMobile }) => isMobile, "the clue lists are a panel on desktop");
test.use({ viewport: { width: 1280, height: 650 } });

test("a cell picked before the clue lists arrive has its clue in view once they do", async ({
  page,
}) => {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  let held = false;
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    const response = await route.fetch();
    // The clue lists' chunk is the one that names their tab list.
    if ((await response.text()).includes("Clue direction")) {
      held = true;
      await released;
    }
    await route.fulfill({ response });
  });

  // The held chunk keeps the network busy, so the page is waited for by hydration.
  await page.goto("/puzzles/crossword/fine-print", { waitUntil: "domcontentloaded" });
  const { rows } = finePrint;
  const last = page.locator(`[role=gridcell][aria-label^="Row ${rows},"]`).last();
  const current = page.locator("[data-panel-scroll] button[aria-current=true]");
  await hydrated(last);
  await last.click();
  await expect.poll(() => held).toBe(true);
  await expect(current).toHaveCount(0);

  release();
  // In view within its scrolling list, as the panel journeys in desktop-layout.spec.ts measure it.
  await expect
    .poll(() =>
      current.first().evaluate((clue) => {
        const c = clue.getBoundingClientRect();
        const l = clue.closest("[data-panel-scroll]")!.getBoundingClientRect();
        return c.top >= l.top - 1 && c.bottom <= l.bottom + 1;
      }),
    )
    .toBe(true);
});
