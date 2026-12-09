import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";

type StageWindow = { __contexts: number; __lost: number };

/** Counts WebGL contexts made on canvases in the document (the WebGL probe's detached canvas is not), and losses. */
function watchContexts(page: Page) {
  return page.addInitScript(() => {
    const win = window as unknown as StageWindow;
    win.__contexts = 0;
    win.__lost = 0;
    const made = new WeakSet<HTMLCanvasElement>();
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
      const context = getContext.apply(this, args);
      if (context && String(args[0]).startsWith("webgl") && this.isConnected && !made.has(this)) {
        made.add(this);
        win.__contexts += 1;
        this.addEventListener("webglcontextlost", () => (win.__lost += 1));
      }
      return context;
    } as typeof getContext;
  });
}

async function stamp(page: Page) {
  await expect(page.locator("[data-desk-scene=webgl], [data-board-scene=webgl]").first()).toBeVisible({ timeout: 60_000 });
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>("[data-desk-scene] canvas, [data-board-scene] canvas")!;
    canvas.dataset.stageId ??= Math.random().toString(36).slice(2);
    return canvas.dataset.stageId;
  });
}

const stageId = (page: Page) =>
  page.evaluate(
    () =>
      document.querySelector<HTMLCanvasElement>("[data-desk-scene] canvas, [data-board-scene] canvas")?.dataset
        .stageId ?? null,
  );

const counts = (page: Page) =>
  page.evaluate(() => {
    const win = window as unknown as StageWindow;
    return { contexts: win.__contexts, lost: win.__lost };
  });

/** One canvas for the Desk and the Casebook (T249 AC0): the shared layout keeps it across every route in the group. */
test.describe("the shared stage", { tag: "@visual" }, () => {
  test.slow();

  test("keeps one canvas and one context across the Desk and the Casebook", async ({ page, isMobile }) => {
    /** Each step waits for the book to arrive (T250), which software GL draws at a few frames a second. */
    test.setTimeout(240_000);
    await watchContexts(page);
    await signUp(page, uniqueEmail("stage"));
    await page.goto("/");
    let id = await stamp(page);
    expect(await counts(page)).toEqual({ contexts: 1, lost: 0 });

    const visit = async (go: () => Promise<unknown>, path: string) => {
      await go();
      await expect(page).toHaveURL((url) => url.pathname === path, { timeout: 30_000 });
      /**
       * A press while the book moves is ignored (T250), so each step waits for it to arrive: open in hand, or down.
       * Software GL draws this scene at a few frames a second, and a stalled frame slows the motion, so allow 30 s.
       */
      const moving = path === "/casebook" ? /^(rest|opening|closing)$/ : /^(open|opening|closing)$/;
      await expect(page.locator("[data-book-region]")).not.toHaveAttribute("data-book-lift", moving, { timeout: 30_000 });
      await page.waitForTimeout(500);
      expect(await stageId(page), `canvas after ${path}`).toBe(id);
      expect(await counts(page), `contexts after ${path}`).toEqual({ contexts: 1, lost: 0 });
    };

    const header = async () => {
      if (isMobile) {
        await page.getByRole("button", { name: /menu/i }).click();
        await page.getByRole("dialog").getByRole("link", { name: "Casebook" }).click();
      } else {
        await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Casebook" }).click();
      }
    };

    await visit(header, "/casebook");
    await visit(() => page.goBack(), "/");
    await visit(() => page.goForward(), "/casebook");
    await visit(() => page.getByRole("link", { name: "Ludwig, home" }).click(), "/");
    if (!isMobile) {
      await visit(() => page.getByRole("link", { name: "The Casebook" }).dispatchEvent("click"), "/casebook");
      await visit(() => page.goBack(), "/");
    }

    await page.goto("/desk");
    id = await stamp(page);
    await visit(header, "/casebook");

    const nav = async (label: string) => {
      if (isMobile) {
        await page.getByRole("button", { name: /menu/i }).click();
        await page.getByRole("dialog").getByRole("link", { name: label }).click();
      } else {
        await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: label }).click();
      }
    };
    await nav("Collection");
    await expect(page).toHaveURL(/\/puzzles$/, { timeout: 30_000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/casebook(#[a-z-]+)?$/, { timeout: 30_000 });
    await page.waitForTimeout(1000);
    const live = await page.evaluate(
      () =>
        [...document.querySelectorAll("canvas")].filter((canvas) => {
          const gl = canvas.getContext("webgl2");
          return gl !== null && !gl.isContextLost();
        }).length,
    );
    expect(live, "live contexts after leaving the group and coming back").toBeLessThanOrEqual(1);
    test.info().annotations.push({
      type: "after /puzzles",
      description: `same canvas: ${(await stageId(page)) === id}, contexts made: ${(await counts(page)).contexts}`,
    });
  });
});
