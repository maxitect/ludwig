import { expect, test, type Page } from "@playwright/test";

/**
 * T235's prototype on the kitchen sink: the Casebook picked up off the desk mock (or the easel's foot), opened, handed
 * to a second canvas, and turned by pointer, touch and keyboard. A spike's evidence, not a regression suite: `@visual`,
 * so CI never runs it.
 */

const stage = (page: Page) => page.locator("[data-casebook-stage]");
const attr = (page: Page, name: string) => stage(page).getAttribute(name);

async function open(page: Page, { touch }: { touch: boolean }) {
  await page.goto("/dev/kitchen-sink");
  await page.getByRole("button", { name: "casebook-book", exact: true }).click();
  await page.getByRole("button", { name: "Stage" }).click();
  await expect(stage(page)).not.toHaveAttribute("data-anchor", "", { timeout: 60_000 });
  await expect(stage(page)).toHaveAttribute("data-pages-ready", "true", { timeout: 30_000 });
  await expect(stage(page)).toHaveAttribute("data-view", touch ? "easel" : "desk");
  await page.waitForTimeout(800);
  const [x, y] = (await attr(page, "data-anchor"))!.split(",").map(Number);
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(stage(page)).toHaveAttribute("data-handoff-diff", /^\d/, { timeout: 30_000 });
  await expect(stage(page)).toHaveAttribute("data-turning", "false");
}

async function swipe(page: Page, from: number, to: number) {
  const box = (await stage(page).boundingBox())!;
  const client = await page.context().newCDPSession(page);
  const y = box.y + box.height * 0.5;
  const point = (type: "touchStart" | "touchMove" | "touchEnd", x: number) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: box.x + box.width * x, y }] });
  await point("touchStart", from);
  for (const step of [0.2, 0.4, 0.6, 0.8, 1]) await point("touchMove", from + (to - from) * step);
  await point("touchEnd", to);
}

/** Samples frame times from the next frame until `done` resolves. */
async function frames(page: Page, done: () => Promise<void>) {
  await page.evaluate(() => {
    const store = window as unknown as { __frames: number[]; __sampling: boolean };
    store.__frames = [];
    store.__sampling = true;
    let last = performance.now();
    const tick = (now: number) => {
      store.__frames.push(now - last);
      last = now;
      if (store.__sampling) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await done();
  return page.evaluate(() => {
    const store = window as unknown as { __frames: number[]; __sampling: boolean };
    store.__sampling = false;
    return store.__frames.slice(1);
  });
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

test.describe("the Casebook spike", { tag: "@visual" }, () => {
  test.describe.configure({ timeout: 90_000 });
  test("picks up, opens and turns by pointer and keyboard at 1440 x 900", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop pointer");
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, { touch: false });
    expect(await attr(page, "data-handoff-diff")).toBe("0.00,0.00%");
    await page.screenshot({ path: info.outputPath("open-1440.png") });

    await stage(page).focus();
    await page.keyboard.press("ArrowRight");
    await expect(stage(page)).toHaveAttribute("data-stop", "1");
    await expect(stage(page)).toHaveAttribute("data-turning", "false");
    await page.screenshot({ path: info.outputPath("keyboard-1440.png") });

    const box = (await stage(page).boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.07, box.y + box.height * 0.6);
    await page.mouse.down();
    for (const step of [0.15, 0.3, 0.45, 0.6, 0.75]) await page.mouse.move(box.x + box.width * (0.07 + step * 0.8), box.y + box.height * 0.6);
    await page.mouse.up();
    await expect(stage(page)).toHaveAttribute("data-stop", "0");
    await expect(stage(page)).toHaveAttribute("data-turning", "false");
    await page.screenshot({ path: info.outputPath("pointer-1440.png") });

    const selected = await page.evaluate(() => {
      const node = document.querySelector('[data-book-page="tiles"] dd');
      if (!node) return "";
      const range = document.createRange();
      range.selectNodeContents(node);
      getSelection()?.removeAllRanges();
      getSelection()?.addRange(range);
      return getSelection()?.toString() ?? "";
    });
    expect(selected).toBe("19");
  });

  test("picks up, opens and turns by touch at 390 x 844", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "touch phone");
    await open(page, { touch: true });
    expect(await attr(page, "data-view")).toBe("easel");
    expect(await attr(page, "data-stop")).toBe("1");
    await page.screenshot({ path: info.outputPath("open-390.png") });

    await swipe(page, 0.85, 0.15);
    await expect(stage(page)).toHaveAttribute("data-stop", "2");
    await expect(stage(page)).toHaveAttribute("data-turning", "false");
    await page.screenshot({ path: info.outputPath("swipe-390.png") });

    await swipe(page, 0.15, 0.85);
    await expect(stage(page)).toHaveAttribute("data-stop", "1");
    await expect(stage(page)).toHaveAttribute("data-turning", "false");

    const box = (await stage(page).boundingBox())!;
    await page.touchscreen.tap(box.x + box.width * 0.95, box.y + box.height * 0.5);
    await expect(stage(page)).toHaveAttribute("data-stop", "2");
    await expect(stage(page)).toHaveAttribute("data-turning", "false");
    await page.screenshot({ path: info.outputPath("tap-390.png") });
  });
});

test.describe("the Casebook spike's page turn", { tag: ["@visual", "@perf"] }, () => {
  test("frame times of a page turn on the throttled phone", async ({ page, browserName, isMobile }, info) => {
    test.skip(browserName !== "chromium" || !isMobile, "the mobile-perf project measures this");
    test.setTimeout(120_000);
    await open(page, { touch: true });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await stage(page).focus();
    const turns: number[][] = [];
    for (const key of ["ArrowRight", "ArrowLeft", "ArrowRight", "ArrowLeft"]) {
      turns.push(
        await frames(page, async () => {
          await page.keyboard.press(key);
          await expect(stage(page)).toHaveAttribute("data-turning", "true");
          await expect(stage(page)).toHaveAttribute("data-turning", "false", { timeout: 10_000 });
        }),
      );
    }
    const deltas = turns.flat();
    const worst = Math.max(...deltas);
    const middle = median(deltas);
    const perTurn = turns.map((turn, i) => `turn ${i + 1}: median ${median(turn).toFixed(1)}, worst ${Math.max(...turn).toFixed(1)} at ${turn.indexOf(Math.max(...turn))}/${turn.length}`).join("; ");
    const line = `page turn, 4x CPU, ${deltas.length} frames: median ${middle.toFixed(1)} ms, worst ${worst.toFixed(1)} ms (budget 16.7 ms); ${perTurn}`;
    console.log(line);
    await info.attach("frame-times", { body: `${line}\n${deltas.map((d) => d.toFixed(1)).join(" ")}`, contentType: "text/plain" });
    expect(middle).toBeLessThanOrEqual(17.5);
  });
});
