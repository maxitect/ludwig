import { expect, type Page, test } from "@playwright/test";
import { pageReady } from "./helpers/solve";

/** CPU benchmark time on the dev machine. The GitHub runner is ~5x slower and software-rasterises, so scrub frames land on 30fps boundaries there whatever the throttle; a runner that slow is allowed one dropped vsync. */
const REFERENCE_BENCH_MS = 96;

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
] as const;

const ROOMS = [".seq-wall-grid", ".seq-wall-board", ".seq-wall-mirror"] as const;

async function open(page: Page, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport);
  await page.goto("/");
  await page.locator(".title-sequence").waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/** Scrolls so the title-sequence track sits at `progress` of its length. */
async function seek(page: Page, progress: number) {
  await page.evaluate(async (value) => {
    const track = document.querySelector<HTMLElement>(".seq-track")!;
    const span = track.offsetHeight - window.innerHeight;
    const top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, Math.min(Math.ceil(top + value * span), Math.floor(top + span)));
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  }, progress);
}

function computed(page: Page, selector: string, property: string) {
  return page
    .locator(selector)
    .first()
    .evaluate(
      (element, name) => getComputedStyle(element).getPropertyValue(name),
      property,
    );
}

function box(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { left, top, width, height };
  });
}

async function stageAndHeader(page: Page) {
  return page.evaluate(() => {
    const stage = document.querySelector(".seq-stage")!.getBoundingClientRect();
    const header = document.querySelector("[data-site-header]")!.getBoundingClientRect();
    const probe = (x: number) => {
      const hit = document.elementFromPoint(x, stage.top + 1);
      return hit?.closest(".seq-stage") ? "stage" : (hit?.tagName ?? "none");
    };
    return {
      stageTop: stage.top,
      stageBottom: stage.bottom,
      headerBottom: header.bottom,
      innerHeight: window.innerHeight,
      hits: [stage.left + 1, (stage.left + stage.right) / 2, stage.right - 2].map(probe),
    };
  });
}

test.describe("landing walls", { tag: "@visual" }, () => {
  test.skip(({ isMobile }) => isMobile, "each test sets its own viewports");

  test("AC1 every room is staged side by side and painted from the start", async ({ page }) => {
    for (const viewport of VIEWPORTS) {
      await open(page, viewport);
      await seek(page, 0);
      const lefts: number[] = [];
      for (const wall of ROOMS) {
        expect(await page.locator(wall).count(), `${wall} in the DOM`).toBe(1);
        expect(await computed(page, wall, "opacity"), `${wall} opacity`).toBe("1");
        expect(await computed(page, wall, "visibility"), `${wall} visibility`).toBe("visible");
        expect(await computed(page, wall, "display"), `${wall} display`).not.toBe("none");
        const rect = await box(page, wall);
        expect(rect.width, `${wall} width`).toBeGreaterThan(0);
        expect(rect.height, `${wall} height`).toBeGreaterThan(0);
        lefts.push(rect.left);
      }
      expect([...lefts].sort((a, b) => a - b), `rooms left to right in ${viewport.width}px`).toEqual(lefts);
      expect(await page.locator(".seq-wall-right").count(), "a wall after each room").toBe(3);
      expect(await page.locator(".seq-bpiece").count()).toBeGreaterThan(10);
      expect(await page.locator(".seq-wall-mirror .seq-mirror-digit").count()).toBe(5);
    }
  });

  test("the stage sits under the header for the whole track, and nothing of the header covers it", async ({ page }) => {
    for (const viewport of VIEWPORTS) {
      await open(page, viewport);
      const first = await stageAndHeader(page);
      expect(Math.abs(first.stageTop - first.headerBottom), "stage top at the header's bottom").toBeLessThanOrEqual(1);
      for (const progress of [0.16, 0.5, 0.86, 1]) {
        await seek(page, progress);
        const now = await stageAndHeader(page);
        expect(Math.abs(now.stageTop - first.headerBottom), `stage top at ${progress}`).toBeLessThanOrEqual(1);
        expect(now.hits, `nothing of the header over the stage at ${progress}`).toEqual(["stage", "stage", "stage"]);
      }
    }
  });

  test("AC5 the phone shows the whole sequence", async ({ page }) => {
    await open(page, VIEWPORTS[0]);
    for (const progress of [0.42, 0.5, 0.58]) {
      await seek(page, progress);
      const wall = await box(page, ".seq-wall-board");
      for (const selector of [
        ".seq-bpiece-queen",
        ".seq-bpiece-white-pawn",
        ".seq-bpiece-black-pawn",
      ]) {
        const piece = await box(page, selector);
        expect(piece.left, `${selector} left at ${progress}`).toBeGreaterThanOrEqual(wall.left);
        expect(piece.left + piece.width).toBeLessThanOrEqual(wall.left + wall.width);
        expect(piece.top).toBeGreaterThanOrEqual(wall.top);
        expect(piece.top + piece.height).toBeLessThanOrEqual(wall.top + wall.height);
      }
    }
    const far = page.locator(".seq-bpiece-far");
    expect(await far.count()).toBeGreaterThan(0);
    for (const display of await far.evaluateAll((all) =>
      all.map((element) => getComputedStyle(element).display),
    )) {
      expect(display).toBe("none");
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
  });

  test("AC8 AC10 the words and the written digits fit on their walls at every size", async ({ page }) => {
    for (const size of [...VIEWPORTS, { width: 1280, height: 650 }]) {
      await open(page, size);
      const below = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>(".seq-grid-word > span, .seq-mirror-digit")].flatMap((mark) => {
          const wall = mark.closest<HTMLElement>(".seq-wall")!;
          let bottom = mark.offsetHeight;
          for (let box: HTMLElement | null = mark; box && box !== wall; box = box.offsetParent as HTMLElement | null) {
            bottom += box.offsetTop;
          }
          return bottom > wall.clientHeight + 1 ? [`${mark.textContent} ends ${bottom - wall.clientHeight}px below ${wall.className}`] : [];
        }),
      );
      expect(below, `${size.width}x${size.height}`).toEqual([]);
    }
  });

  test("AC8 reduced motion shows a static composition", async ({ page }) => {
    for (const mode of ["media", "attribute"] as const) {
      await page.emulateMedia({
        reducedMotion: mode === "media" ? "reduce" : "no-preference",
      });
      await open(page, VIEWPORTS[1]);
      if (mode === "attribute") {
        await expect(
          page.getByRole("button", { name: "Theme" }),
        ).toHaveAttribute("aria-haspopup", "menu");
        await page.evaluate(() => {
          document.documentElement.dataset.reduceMotion = "";
        });
      }
      expect(
        await page.evaluate(
          () => document.querySelector(".title-sequence")!.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0);
      for (const word of [".seq-grid-ludwig", ".seq-grid-ink"]) {
        await expect
          .poll(() => computed(page, word, "clip-path"))
          .toBe("none");
      }
      expect(await page.locator(".seq-room").count(), "three rooms, no fourth").toBe(3);
      const header = await page.evaluate(() => document.querySelector("[data-site-header]")!.getBoundingClientRect().bottom);
      expect((await box(page, ".seq-stage")).top, "stage clear of the header").toBeGreaterThanOrEqual(header - 1);
      expect(await page.locator(".seq-grid-ludwig").textContent()).toBe("LUDWIG");
      expect(await page.locator(".seq-grid-ink").textContent()).toBe("INK");
    }
  });

  test.describe("with the service worker registering", () => {
    test.use({ serviceWorkers: "allow" });

    test("AC10 the server and the client render the same", async ({ page }) => {
      const messages: string[] = [];
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) messages.push(message.text());
      });
      page.on("pageerror", (error) => messages.push(error.message));
      await page.goto("/");
      await page.locator(".title-sequence").waitFor();
      await pageReady(page);
      expect(messages).toEqual([]);
    });
  });
});

test.describe("landing walls on a phone", { tag: ["@visual", "@perf"] }, () => {
  /** Frame pacing is only meaningful with no other test competing for the CPU, so it runs alone in mobile-perf. */
  test("AC9 scrubbing stays smooth on a throttled phone", { tag: "@perf" }, async ({
    page,
    browserName,
    isMobile,
  }) => {
    test.skip(browserName !== "chromium" || !isMobile, "the mobile-perf project measures this");
    await open(page, VIEWPORTS[0]);
    const cdp = await page.context().newCDPSession(page);
    const benchMs = await page.evaluate(() => {
      const runs = Array.from({ length: 5 }, () => {
        const start = performance.now();
        let sink = 0;
        for (let i = 0; i < 2e8; i++) sink += Math.sqrt(i);
        return performance.now() - start + sink * 0;
      });
      return runs.sort((a, b) => a - b)[2];
    });
    const slowRunner = benchMs > 2 * REFERENCE_BENCH_MS;
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await seek(page, 0.34);
    await page.evaluate(() => {
      const deltas: number[] = [];
      let last = performance.now();
      const tick = (now: number) => {
        deltas.push(now - last);
        last = now;
        (window as unknown as { __deltas: number[] }).__deltas = deltas;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    // Time is what is tested: the frames are being measured.
    await page.waitForTimeout(500);
    const events: string[] = [];
    cdp.on("Tracing.dataCollected", ({ value }) => {
      for (const event of value) events.push(event.name);
    });
    const done = new Promise<void>((resolve) => cdp.once("Tracing.tracingComplete", () => resolve()));
    await cdp.send("Tracing.start", { categories: "devtools.timeline", transferMode: "ReportEvents" });
    const span = await page.evaluate(() => {
      const track = document.querySelector<HTMLElement>(".seq-track")!;
      return track.offsetHeight - window.innerHeight;
    });
    await page.mouse.move(195, 400);
    const total = span * 0.3;
    const stepSize = 20;
    for (let sent = 0; sent < total; sent += stepSize) {
      await page.mouse.wheel(0, stepSize);
      // Time is what is tested: the frames are being measured.
      await page.waitForTimeout(16);
    }
    for (let sent = 0; sent < total; sent += stepSize) {
      await page.mouse.wheel(0, -stepSize);
      // Time is what is tested: the frames are being measured.
      await page.waitForTimeout(16);
    }
    await cdp.send("Tracing.end");
    await done;
    const deltas = (await page.evaluate(
      () => (window as unknown as { __deltas: number[] }).__deltas,
    )).slice(2);
    const sorted = [...deltas].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    const paints = events.filter((name) => name === "Paint").length;
    console.log(`bench ${benchMs.toFixed(0)}ms scrub frames ${deltas.length} p95 ${p95.toFixed(1)}ms max ${sorted.at(-1)!.toFixed(1)}ms paints ${paints}`);
    expect(p95).toBeLessThanOrEqual(slowRunner ? 34 : 20);
    expect(sorted.at(-1)!).toBeLessThanOrEqual(slowRunner ? 70 : 50);
    expect(paints).toBeLessThanOrEqual(20);
  });

});
