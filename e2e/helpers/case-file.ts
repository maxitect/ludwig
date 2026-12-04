import { expect, type Page } from "@playwright/test";

/** Unties the Snowed-In case file if it is still closed, so the links inside it can be pressed. */
export async function openCaseFile(page: Page) {
  const cover = page.getByRole("button", { name: "Open the case file" });
  await expect(async () => {
    if (await cover.isVisible()) await cover.click();
    await expect(cover).toBeHidden({ timeout: 2000 });
  }).toPass();
}
