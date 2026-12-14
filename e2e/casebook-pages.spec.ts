import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { seedEveryType } from "./helpers/casebook";
import { databaseAvailable } from "./helpers/db";

const THREE_MARKER = "THREE.";

/**
 * The pages laid out as the book's (`book:` in `globals.css`) without drawing the scene, so this runs in CI on any GL:
 * the WebGL 2 probe is answered yes and the three.js chunk is held, never answered. The hero is then neither drawn nor
 * failed, and the book's layout is CSS alone.
 */
async function bookLayoutWithoutScene(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type === "webgl2") return { getExtension: () => null } as unknown as WebGL2RenderingContext;
      return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
    } as typeof original;
  });
  await page.route(/\/_next\/static\/.*\.js(\?|$)/, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (body.includes(THREE_MARKER)) return;
    await route.fulfill({ response, body });
  });
}

type Spill = { page: string; what: string; by: number };

/** Every printed page: its content no taller than the page, and no box in its body past the body's bottom or right edge. */
const spills = (page: Page) =>
  page.locator("[data-book-page]").evaluateAll((articles) => {
    const out: Spill[] = [];
    for (const article of articles as HTMLElement[]) {
      const id = article.dataset.bookPage!;
      if (article.scrollHeight > article.clientHeight) out.push({ page: id, what: "scrollHeight", by: article.scrollHeight - article.clientHeight });
      const style = getComputedStyle(article);
      const box = article.getBoundingClientRect();
      const bottom = box.bottom - parseFloat(style.paddingBottom);
      const right = box.right - parseFloat(style.paddingRight);
      const body = article.querySelector(":scope > div")!;
      for (const node of body.querySelectorAll<Element>("*")) {
        if (node.closest(".sr-only, [hidden]")) continue;
        const rect = node.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;
        const label = `${node.tagName.toLowerCase()} ${(node.textContent ?? "").trim().slice(0, 40)}`;
        if (rect.bottom > bottom + 0.5) out.push({ page: id, what: `${label} (bottom)`, by: Math.round(rect.bottom - bottom) });
        if (rect.right > right + 0.5) out.push({ page: id, what: `${label} (right)`, by: Math.round(rect.right - right) });
      }
    }
    return out;
  });

test.describe("the Casebook's printed pages", () => {
  test.skip(!databaseAvailable, "seeds solves");

  test("no page's content crosses its edge, and the type footnote is printed once, on the last type page", async ({ page }, info) => {
    test.slow();
    const email = uniqueEmail("casebook-pages");
    await bookLayoutWithoutScene(page);
    await signUp(page, email, "Wilhelmina Bartholomew-Fotheringay");
    await seedEveryType(email);
    await page.goto("/casebook");
    const pages = page.locator("[data-book-page]");
    await expect(pages.first()).toHaveCSS("height", "585px");
    await expect(page.locator("[data-book-page=types-2]")).toBeAttached();
    for (const id of ["charts", "activity", "strongest", "speed"])
      await expect(page.locator(`[data-book-page=${id}] section svg`).first()).toBeAttached({ timeout: 30_000 });
    for (const node of await page.locator("[data-book-page^=types]").all()) await expect(node.locator("li").first()).toBeAttached();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.locator("[data-desk-failed]").count()).toBe(0);
    for (const theme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: theme });
      const found = await spills(page);
      await info.attach(`spills-${theme}`, { body: JSON.stringify(found, null, 2), contentType: "application/json" });
      expect(found).toEqual([]);
    }
    const typePages = page.locator("[data-book-page^=types]");
    const footnotes = typePages.getByText(/Bars are your last \d+ solve times/);
    await expect(footnotes).toHaveCount(1);
    await expect(typePages.last().getByText(/Bars are your last \d+ solve times/)).toHaveCount(1);
    /** A full type page could be the last, with the footnote under it: each has room for it. */
    const room = await typePages.evaluateAll((articles) => {
      const note = articles.at(-1)!.querySelector("section > p")!;
      const needs = note.getBoundingClientRect().height + parseFloat(getComputedStyle(note.parentElement!).rowGap);
      return articles.slice(0, -1).map((article) => {
        const limit = article.getBoundingClientRect().bottom - parseFloat(getComputedStyle(article).paddingBottom);
        const used = Math.max(...[...article.querySelectorAll("ul.grid > li")].map((tile) => tile.getBoundingClientRect().bottom));
        return { page: (article as HTMLElement).dataset.bookPage, spare: Math.floor(limit - used - needs) };
      });
    });
    for (const { page: id, spare } of room) expect(spare, `a full ${id} with the footnote`).toBeGreaterThanOrEqual(0);
  });
});
