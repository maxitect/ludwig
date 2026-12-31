import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle } from "./helpers/content";
import {
  checkSolved,
  openPuzzle,
  typeAnagram,
  SOLVE_URL,
} from "./helpers/solve";

const hole = (page: Page) => page.getByTestId("solved-hole");

async function typeUnsolved(page: Page) {
  const anagram = await anagramPuzzle();
  await openPuzzle(page, anagram);
  await typeAnagram(page, anagram.letters);
}

async function solve(page: Page) {
  await typeUnsolved(page);
  await checkSolved(page);
}

const solvedAnimations = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((a): a is CSSAnimation => a instanceof CSSAnimation)
      .map((a) => a.animationName),
  );

test("solved footer hole is round, framed and clear of text", async ({ page }) => {
  await solve(page);
  await expect(page.getByTestId("solved-stamp")).toBeVisible();

    const box = await hole(page).boundingBox();
    expect(box).not.toBeNull();
    expect(Math.abs(box!.width - box!.height) / box!.width).toBeLessThan(0.05);
    expect(box!.width % 24).toBeLessThan(1);
    expect(Math.round(box!.width / 24) % 2).toBe(1);
    expect(
      await page.evaluate(() => {
        const footer = document.querySelector("section footer")!;
        return footer.scrollHeight - footer.clientHeight;
      }),
    ).toBe(0);

    const overlaps = await page.evaluate(() => {
      const holeBox = document
        .querySelector('[data-testid="solved-hole"]')!
        .getBoundingClientRect();
      const footer = document.querySelector("section footer")!;
      return [...footer.querySelectorAll("p, a")].map((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.left < holeBox.right &&
          r.right > holeBox.left &&
          r.top < holeBox.bottom &&
          r.bottom > holeBox.top
        );
      });
    });
    expect(overlaps.length).toBeGreaterThan(0);
    expect(overlaps.every((overlap) => !overlap)).toBe(true);

    const { image, gridLine, bookBlue } = await hole(page).evaluate((el) => {
      const resolve = (color: string) => {
        const probe = document.createElement("div");
        probe.style.color = color;
        document.body.append(probe);
        const resolved = getComputedStyle(probe).color;
        probe.remove();
        return resolved;
      };
      return {
        image: getComputedStyle(el).backgroundImage,
        gridLine: resolve(
          "color-mix(in oklab, var(--color-grid-blue) 60%, transparent)",
        ),
        bookBlue: resolve("var(--color-book-blue)"),
      };
    });
    expect(image).toContain(gridLine);
    expect(image).not.toContain(bookBlue);

  });

async function turnOnReduceMotionSetting(page: Page) {
  await signUp(page, uniqueEmail("t122"));
  await page.goto("/settings");
  await page.getByRole("radiogroup", { name: "Reduce motion" }).getByRole("radio", { name: "On", exact: true }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status").getByText("Saved.")).toBeVisible();
}

for (const mode of ["os", "setting"]) {
  test(`reduced motion (${mode}) shows the final state at once`, async ({ page }) => {
    if (mode === "os") await page.emulateMedia({ reducedMotion: "reduce" });
    else await turnOnReduceMotionSetting(page);
    await solve(page);
    if (mode === "setting")
      expect(
        await page.evaluate(() =>
          document.documentElement.hasAttribute("data-reduce-motion"),
        ),
      ).toBe(true);
    expect(await solvedAnimations(page)).not.toContain("solved-hole-open");
    await expect(page.getByTestId("solved-stamp")).toHaveCSS("opacity", "1");
  });
}

const another = (page: Page, name: string | RegExp) =>
  page.getByTestId("solved-footer").getByRole("link", { name });

test("a solve reached from the library offers another of the type", async ({
  page,
}) => {
  await solve(page);
  await expect(another(page, "Another anagram puzzle")).toHaveAttribute(
    "href",
    "/play/anagram",
  );
});

test("a solve reached through a kind uses the kind's wording, a reload the default, and nothing advances", async ({
  page,
}) => {
  await page.goto("/play/word-games");
  await page.waitForURL(SOLVE_URL);
  await solve(page);
  const link = another(page, "Another word game");
  await expect(link).toHaveAttribute("href", "/play/word-games");
  const url = page.url();
  // Time is what is tested: nothing moves on by itself.
  await page.waitForTimeout(2_000);
  expect(page.url()).toBe(url);
  expect(
    await page.evaluate(
      () => document.activeElement?.getAttribute("data-testid") ?? "",
    ),
  ).toBe("solved-footer");

  await link.click();
  await page.waitForURL((next) => SOLVE_URL.test(next.pathname) && next.href !== url);

  await page.goto(url);
  await expect(another(page, "Another anagram puzzle")).toHaveAttribute(
    "href",
    "/play/anagram",
  );
});

test("a solve reached through any puzzle offers another puzzle", async ({
  page,
}) => {
  await page.goto("/play");
  await page.waitForURL(SOLVE_URL);
  await solve(page);
  await expect(another(page, "Another puzzle")).toHaveAttribute(
    "href",
    "/play",
  );
});
