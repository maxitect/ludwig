import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { type Browser, type BrowserContext, type CDPSession, chromium, type Page } from "@playwright/test";

/**
 * T291: what the Desk's and the Casebook's scenes cost, from load through a scripted session. Run through
 * `scene-load.mts --session [--trace] [--label before] [--out T291] [--runs n] [--only desktop-cold,…]`.
 *
 * Each case loads `/` (cold: a fresh context; warm: the same context after one visit), waits for the scene's first
 * frame and its anchors, then plays the session: pick up a card, browse three, put it down, open and close a drawer,
 * turn the easel's board (portrait only), open the Casebook from the header and turn three pages. It reads three.js's
 * renderer through `__THREE_DEVTOOLS__` (the hook three.js calls on every renderer it makes, in production builds too),
 * and records: time to first frame, frame times (`requestAnimationFrame` deltas while the scene draws), each render's
 * CPU time, long tasks, `renderer.info` at rest and at peak, programs linked after the first frame, frames drawn over
 * 2 s idle, the JS heap after a forced GC, and the size of the scripts the scene's import fetched (raw and gzip).
 */

type Device = "desktop" | "phone" | "phone6x";
type State = Awaited<ReturnType<BrowserContext["storageState"]>>;
type Opened = { context: BrowserContext; page: Page; cdp: CDPSession };
type Tools = {
  base: string;
  label: string;
  runs: number;
  only: string[];
  out: string;
  trace: boolean;
  shots: boolean;
  account: (browser: Browser) => Promise<State>;
  open: (browser: Browser, state: State, device: Device) => Promise<Opened>;
  url: (route: string) => string;
  noteJs: (page: Page) => void;
  measure: (page: Page, start: number, limit: number) => Promise<{ scene: number | null }>;
};

const GPU = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
const CASES = (["desktop", "phone", "phone6x"] as const).flatMap((device) =>
  (["cold", "warm"] as const).map((cache) => ({ name: `${device}-${cache}`, device: device as Device, cache })),
);

/** Runs in the page from the first script. */
function sessionProbe() {
  type Renderer = {
    isWebGLRenderer?: boolean;
    domElement: HTMLCanvasElement;
    render: (scene: unknown, camera: unknown) => void;
    info: {
      render: { calls: number; triangles: number; frame: number };
      memory: { geometries: number; textures: number };
      programs: unknown[] | null;
    };
  };
  const store = {
    renderers: [] as Renderer[],
    renders: [] as [number, number, number, number][],
    links: [] as [number, HTMLCanvasElement][],
    frames: [] as [number, number][],
    longtasks: [] as [number, number][],
    steps: [] as [string, number][],
    programsAtFirst: [] as number[],
    stacks: ((window as unknown as { __t291All?: boolean }).__t291All ? [] : null) as string[] | null,
  };
  (window as unknown as { __t291: typeof store }).__t291 = store;
  const hook = new EventTarget();
  hook.addEventListener("observe", (event) => {
    const renderer = (event as CustomEvent<Renderer>).detail;
    if (!renderer?.isWebGLRenderer) return;
    store.renderers.push(renderer);
    const render = renderer.render.bind(renderer);
    renderer.render = (scene, camera) => {
      (renderer as unknown as { lastScene: unknown }).lastScene = scene;
      const at = performance.now();
      render(scene, camera);
      if (store.stacks) store.stacks.push(new Error().stack ?? "");
      store.renders.push([at, performance.now() - at, renderer.info.render.calls, renderer.info.render.triangles]);
    };
  });
  (window as unknown as { __THREE_DEVTOOLS__: EventTarget }).__THREE_DEVTOOLS__ = hook;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    if (store.stacks) {
      const stack = new Error().stack ?? "";
      if (!stack.includes("tick")) store.stacks.push(`raf ${performance.now().toFixed(0)}\n${stack}`);
    }
    return raf(callback);
  };
  const used = new Set<WebGLProgram>();
  (window as unknown as { __t291Used: Set<WebGLProgram> }).__t291Used = used;
  const useProgram = WebGL2RenderingContext.prototype.useProgram;
  WebGL2RenderingContext.prototype.useProgram = function (program) {
    if (program) used.add(program);
    return useProgram.call(this, program);
  };
  const link = WebGL2RenderingContext.prototype.linkProgram;
  WebGL2RenderingContext.prototype.linkProgram = function (program) {
    store.links.push([performance.now(), this.canvas as HTMLCanvasElement]);
    return link.call(this, program);
  };
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) store.longtasks.push([entry.startTime, entry.duration]);
  }).observe({ type: "longtask", buffered: true });
  let last = performance.now();
  let drawn = false;
  const tick = (now: number) => {
    if (!drawn) {
      const hero = [...document.querySelectorAll("[data-desk-scene], [data-board-scene]")].find((node) => node.getClientRects().length > 0);
      if ((hero?.getAttribute("data-desk-scene") ?? hero?.getAttribute("data-board-scene")) === "webgl") {
        drawn = true;
        performance.mark("t291:first-frame");
        store.programsAtFirst = store.renderers.map((renderer) => renderer.info.programs?.length ?? 0);
      }
    }
    store.frames.push([now, now - last]);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/**
 * `T291_GEOMS=1`: what the live renderers' scenes hold, by geometry type and (for tagged copies) shape, against what the
 * renderer counts as uploaded, so geometries kept alive outside the scene show as the difference.
 */
const census = (page: Page) =>
  page.evaluate(() => {
    type Node = { geometry?: { uuid: string; type: string; userData: { shape?: string }; _listeners?: { dispose?: unknown[] } }; children: Node[]; visible: boolean; type: string; parent: Node | null; name: string };
    /** three.js listens for a geometry's disposal once it has uploaded it. */
    const uploaded = (node: Node) => (node.geometry?._listeners?.dispose?.length ?? 0) > 0;
    const shown = (node: Node | null): boolean => !node || (node.visible && shown(node.parent));
    const { renderers } = (window as unknown as { __t291: { renderers: { domElement: HTMLCanvasElement; lastScene?: Node; info: { memory: { geometries: number } } }[] } }).__t291;
    return renderers
      .filter((renderer) => renderer.domElement.isConnected)
      .map((renderer) => {
        const seen = new Map<string, string>();
        const walk = (node: Node) => {
          if (node.geometry) seen.set(node.geometry.uuid, `${node.type}:${node.geometry.type}${shown(node) ? "" : ` hidden ${node.geometry.userData.shape ?? ""}`}${uploaded(node) ? " up" : ""}`);
          node.children.forEach(walk);
        };
        if (renderer.lastScene) walk(renderer.lastScene);
        const byType: Record<string, number> = {};
        seen.forEach((kind) => (byType[kind] = (byType[kind] ?? 0) + 1));
        return { uploaded: renderer.info.memory.geometries, inScene: seen.size, byType };
      });
  });

type Info = { calls: number; triangles: number; programs: number; textures: number; geometries: number; frame: number };

/** The scene's renderer's `info`, summed over every renderer the page made that is still on the page. */
const readInfo = (page: Page) =>
  page.evaluate(() => {
    const { renderers } = (window as unknown as { __t291: { renderers: { domElement: HTMLCanvasElement; info: { render: { calls: number; triangles: number; frame: number }; memory: { geometries: number; textures: number }; programs: unknown[] | null } }[] } }).__t291;
    const live = renderers.filter((renderer) => renderer.domElement.isConnected);
    const sum = (read: (info: (typeof live)[number]["info"]) => number) => live.reduce((total, renderer) => total + read(renderer.info), 0);
    return {
      calls: sum((info) => info.render.calls),
      triangles: sum((info) => info.render.triangles),
      programs: sum((info) => info.programs?.length ?? 0),
      textures: sum((info) => info.memory.textures),
      geometries: sum((info) => info.memory.geometries),
      frame: sum((info) => info.render.frame),
    };
  });

const step = (page: Page, name: string) =>
  page.evaluate((name) => {
    performance.mark(`t291:${name}`);
    (window as unknown as { __t291: { steps: [string, number][] } }).__t291.steps.push([name, performance.now()]);
  }, name);

/** Waits until the scene has drawn nothing for `quiet` ms (or `limit` passes). */
async function settle(page: Page, quiet = 600, limit = 15_000) {
  await page.waitForFunction(
    (quiet) => {
      const { renders } = (window as unknown as { __t291: { renders: [number][] } }).__t291;
      const last = renders.at(-1)?.[0] ?? 0;
      return performance.now() - last > quiet;
    },
    quiet,
    { timeout: limit, polling: 100 },
  );
}

/** Set by `--shots`: a screenshot of each state of the session, once it has settled. */
let shoot: ((page: Page, name: string) => Promise<void>) | null = null;
/** What asked for a frame while the scene was meant to be idle after load (`idle-renders-load-*.txt`). */
const idleStacks: string[] = [];
const snap = async (page: Page, name: string) => {
  if (shoot) await shoot(page, name);
};

async function session(page: Page, device: Device, url: Tools["url"]) {
  const portrait = device !== "desktop";
  const hero = page.locator(portrait ? "[data-board-scene]" : "[data-desk-scene]");
  await hero.waitFor({ state: "attached" });
  await page.waitForFunction(
    (selector) => (document.querySelector(selector)?.getAttribute("data-anchors") ?? "").length > 0,
    portrait ? "[data-board-scene]" : "[data-desk-scene]",
    { timeout: 60_000 },
  );
  /** Past the book's first paint of its pages (900 ms after the scene shows), the last of the load's work. */
  await settle(page, 1_500);
  await snap(page, "0-rest");
  const rest = await readInfo(page);
  if (process.env.T291_GEOMS) console.log("census rest", JSON.stringify(await census(page)));
  await page.evaluate(() => {
    const store = (window as unknown as { __t291: { stacks: string[] | null } }).__t291;
    store.stacks = [...(store.stacks ?? []), "IDLE-START"];
  });
  await page.waitForTimeout(2_000);
  const idle = (await readInfo(page)).frame - rest.frame;
  const loadStacks = await page.evaluate(() => {
    const store = (window as unknown as { __t291: { stacks: string[] | null } }).__t291;
    const kept = store.stacks ?? [];
    store.stacks = null;
    return kept;
  });
  if (loadStacks.some((stack) => stack.startsWith("raf") && stack.includes("_next"))) idleStacks.push(...loadStacks);

  await step(page, "pick-up");
  await hero.locator("nav a").first().focus();
  await page.waitForFunction((selector) => document.querySelector(selector)?.hasAttribute("data-held"), portrait ? "[data-board-scene]" : "[data-desk-scene]");
  await settle(page);
  await snap(page, "1-held");
  for (let card = 0; card < 3; card += 1) {
    await step(page, `browse-${card}`);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(150);
    await settle(page);
    await snap(page, `2-browse-${card}`);
  }
  await step(page, "put-down");
  await page.keyboard.press("Escape");
  await settle(page);
  await snap(page, "3-put-down");

  await step(page, "drawer-open");
  const drawer = page.getByRole("navigation", { name: "In the drawers" }).getByRole("button").first();
  await drawer.focus();
  await settle(page);
  await snap(page, "4-drawers");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  await settle(page);
  await snap(page, "5-drawer-open");
  await step(page, "drawer-close");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  await settle(page);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  await settle(page);
  await page.locator("body").focus().catch(() => {});

  if (portrait) {
    await step(page, "board-turn");
    const next = page.getByRole("button", { name: "Next board", exact: true });
    if (await next.isVisible()) await next.click();
    else await page.getByRole("radiogroup", { name: "Groups on the board" }).getByRole("radio").nth(1).click();
    await page.waitForTimeout(150);
    await settle(page);
    await snap(page, "6-board-turn");
  }

  await step(page, "casebook-open");
  if (portrait) {
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Casebook" }).click();
  } else {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Casebook" }).click();
  }
  const region = page.locator("[data-book-region]");
  await page.waitForFunction(
    () => {
      const node = document.querySelector("[data-book-region]");
      return node?.getAttribute("data-book-held") === "true" && node.getAttribute("data-book-painted") === "true";
    },
    undefined,
    { timeout: 60_000 },
  );
  await settle(page);
  await snap(page, "7-casebook");
  for (let turn = 0; turn < 3; turn += 1) {
    await step(page, `page-${turn}`);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.waitForFunction(() => document.querySelector("[data-book-region]")?.getAttribute("data-book-turning") === "false", undefined, { timeout: 20_000 });
    await settle(page);
    await snap(page, `8-page-${turn}`);
  }
  await settle(page, 1_500);
  await step(page, "end");
  await page.evaluate(() => {
    (window as unknown as { __t291: { stacks: string[] | null } }).__t291.stacks = [];
  });
  void region;
  const after = await readInfo(page);
  if (process.env.T291_GEOMS) console.log("census end", JSON.stringify(await census(page)));
  await page.waitForTimeout(2_000);
  const idleAfter = (await readInfo(page)).frame - after.frame;
  return { rest, idle, after, idleAfter };
}

type Row = Record<string, number | string | null>;

const pct = (sorted: number[], p: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : null);
const round = (value: number | null, by = 10) => (value === null ? null : Math.round(value * by) / by);

async function one(browser: Browser, state: State, item: (typeof CASES)[number], tools: Tools, tracePath: string | null) {
  const { context, page, cdp } = await tools.open(browser, state, item.device);
  if (process.env.T291_STACKS) await context.addInitScript({ content: "globalThis.__t291All = true;" });
  await context.addInitScript(sessionProbe);
  const scripts = new Map<string, { at: number; body: Buffer }>();
  page.on("response", async (response) => {
    if (!response.url().endsWith(".js")) return;
    const body = await response.body().catch(() => null);
    if (body) scripts.set(response.url(), { at: Date.now(), body });
  });
  const limit = item.device === "desktop" ? 30_000 : 90_000;
  try {
    if (item.cache === "warm") {
      await page.goto(tools.url("/"), { waitUntil: "domcontentloaded" });
      await tools.measure(page, 0, limit);
      await page.waitForTimeout(1_500);
      await page.goto(tools.url("/puzzles"), { waitUntil: "load" });
      await page.waitForTimeout(1_000);
    }
    if (tracePath) await browser.startTracing(page, { path: tracePath, screenshots: true });
    let reading: Awaited<ReturnType<Tools["measure"]>>;
    let played: Awaited<ReturnType<typeof session>>;
    try {
      await page.goto(tools.url("/"), { waitUntil: "commit" });
      reading = await tools.measure(page, 0, limit);
      played = await session(page, item.device, tools.url);
    } catch (error) {
      await page.screenshot({ path: path.join(tools.out, `failed-${item.name}.png`) }).catch(() => {});
      const attrs = await page.locator("[data-board-scene], [data-desk-scene]").first().evaluate((node) => [...node.attributes].map((a) => `${a.name}=${a.value.slice(0, 40)}`).join(" ")).catch(() => "");
      console.error(attrs);
      throw error;
    } finally {
      if (tracePath) await browser.stopTracing();
    }
    await cdp.send("HeapProfiler.enable");
    await cdp.send("HeapProfiler.collectGarbage");
    const heap = (await cdp.send("Runtime.getHeapUsage")) as { usedSize: number };
    const probe = await page.evaluate(() => {
      const store = (window as unknown as { __t291: { renderers: { domElement: HTMLCanvasElement }[]; renders: [number, number, number, number][]; links: [number, HTMLCanvasElement][]; frames: [number, number][]; longtasks: [number, number][]; steps: [string, number][] } }).__t291;
      const canvases = new Set(store.renderers.map((renderer) => renderer.domElement));
      const resources = (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).filter((entry) => entry.name.endsWith(".js"));
      return {
        renders: store.renders,
        links: store.links.filter(([, canvas]) => canvases.has(canvas)).map(([at]) => at),
        frames: store.frames,
        longtasks: store.longtasks,
        steps: store.steps,
        scripts: resources.map((entry) => ({ name: entry.name, start: entry.startTime })),
        late: (store as unknown as { renderers: { info: { programs: { name: string; cacheKey: string }[] | null } }[]; programsAtFirst: number[] }).renderers.flatMap((renderer, at, all) =>
          (renderer.info.programs ?? []).slice((all.length === 1 ? (store as unknown as { programsAtFirst: number[] }).programsAtFirst[at] : 0) ?? 0).map((program) => `${program.name} ${program.cacheKey}`),
        ),
      };
    });
    const first = reading.scene;
    const start = probe.steps[0][1];
    const end = probe.steps.at(-1)![1];
    const renderAt = probe.renders.map(([at]) => at);
    /** A frame counts while the scene is drawing: a render within the 50 ms before it ends. */
    const drawing = probe.frames.filter(([at]) => at >= start && at <= end && renderAt.some((r) => r <= at && at - r < 50));
    const deltas = drawing.map(([, delta]) => delta).sort((a, b) => a - b);
    const renderMs = probe.renders.filter(([at]) => at >= start && at <= end).map(([, ms]) => ms).sort((a, b) => a - b);
    const peakCalls = Math.max(...probe.renders.map(([, , calls]) => calls));
    const peakTriangles = Math.max(...probe.renders.map(([, , , triangles]) => triangles));
    const firstFrameAt = first ?? 0;
    const lateLinks = probe.links.filter((at) => at > firstFrameAt);
    const stepOf = (at: number) => probe.steps.filter(([, t]) => t <= at).at(-1)?.[0] ?? "load";
    const sceneScripts = (() => {
      const three = [...scripts.entries()].filter(([, { body }]) => body.includes("THREE."));
      const threeStarts = probe.scripts.filter((entry) => three.some(([name]) => name === entry.name)).map((entry) => entry.start);
      const from = Math.min(...threeStarts);
      const names = probe.scripts.filter((entry) => entry.start >= from - 50 && entry.start <= from + 50).map((entry) => entry.name);
      const bodies = names.map((name) => scripts.get(name)?.body).filter((body): body is Buffer => Boolean(body));
      return { count: bodies.length, raw: bodies.reduce((n, body) => n + body.length, 0), gzip: bodies.reduce((n, body) => n + gzipSync(body).length, 0) };
    })();
    const loadTasks = probe.longtasks.filter(([at]) => at < start);
    const sessionTasks = probe.longtasks.filter(([at]) => at >= start && at <= end);
    const row: Row = {
      first,
      p50: round(pct(deltas, 0.5)),
      p95: round(pct(deltas, 0.95)),
      max: round(deltas.at(-1) ?? null),
      maxWhere: (() => {
        const worst = drawing.reduce<[number, number] | null>((top, frame) => (!top || frame[1] > top[1] ? frame : top), null);
        return worst ? `${stepOf(worst[0])}+${Math.round(worst[0] - (probe.steps.filter(([, t]) => t <= worst[0]).at(-1)?.[1] ?? 0))}` : "";
      })(),
      frames: deltas.length,
      renderP95: round(pct(renderMs, 0.95)),
      renderMax: round(renderMs.at(-1) ?? null),
      loadLong: loadTasks.length,
      loadLongMs: Math.round(loadTasks.reduce((n, [, d]) => n + d, 0)),
      sessionLong: sessionTasks.length,
      sessionLongMs: Math.round(sessionTasks.reduce((n, [, d]) => n + d, 0)),
      sessionLongMax: Math.round(Math.max(0, ...sessionTasks.map(([, d]) => d))),
      callsRest: played.rest.calls,
      trianglesRest: played.rest.triangles,
      callsPeak: peakCalls,
      trianglesPeak: peakTriangles,
      programsFirst: probe.links.filter((at) => at <= firstFrameAt).length,
      programsEnd: played.after.programs,
      linksLate: lateLinks.length,
      linksLateWhere: [...new Set(lateLinks.map(stepOf))].join(" "),
      texturesRest: played.rest.textures,
      texturesEnd: played.after.textures,
      geometriesRest: played.rest.geometries,
      geometriesEnd: played.after.geometries,
      idleFrames: played.idle,
      idleFramesEnd: played.idleAfter,
      heapMB: round(heap.usedSize / 1_048_576),
      chunks: sceneScripts.count,
      chunkKB: round(sceneScripts.raw / 1024, 1),
      chunkGzKB: round(sceneScripts.gzip / 1024, 1),
    };
    /** Every program the renderers hold, marked `unused` when nothing was ever drawn with it. */
    const all = await page.evaluate(() => {
      const used = (window as unknown as { __t291Used: Set<WebGLProgram> }).__t291Used;
      return (window as unknown as { __t291: { renderers: { info: { programs: { name: string; cacheKey: string; program: WebGLProgram }[] | null } }[] } }).__t291.renderers.flatMap((renderer) =>
        (renderer.info.programs ?? []).map((program) => `${used.has(program.program) ? "used" : "unused"} ${program.name} ${program.cacheKey}`),
      );
    });
    writeFileSync(path.join(tools.out, `programs-${tools.label}-${item.name}.txt`), all.join("\n"));
    const stacks = await page.evaluate(() => (window as unknown as { __t291: { stacks: string[] | null } }).__t291.stacks ?? []);
    if (idleStacks.length) writeFileSync(path.join(tools.out, `idle-renders-load-${tools.label}-${item.name}.txt`), idleStacks.splice(0).join("\n\n"));
    if (stacks.length) writeFileSync(path.join(tools.out, `idle-renders-${tools.label}-${item.name}.txt`), stacks.join("\n\n"));
    if (probe.late.length) writeFileSync(path.join(tools.out, `late-programs-${tools.label}-${item.name}.txt`), probe.late.join("\n\n"));
    return row;
  } finally {
    await context.close();
  }
}

const median = (values: (number | string | null)[]) => {
  if (typeof values[0] === "string") return values[0];
  const known = values.filter((value): value is number => typeof value === "number").sort((a, b) => a - b);
  return known.length ? known[Math.floor((known.length - 1) / 2)] : null;
};

/** `--shots`: every state of the session at 1440 x 900, 1024 x 768 and 390 x 844, in Paper and Ink, unthrottled. */
async function runShots(tools: Tools, browser: Browser, state: State) {
  const sizes = [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 },
  ];
  for (const size of sizes) {
    for (const theme of ["paper", "ink"] as const) {
      const portrait = size.height > size.width;
      const context = await browser.newContext({ storageState: state, viewport: size, isMobile: portrait, hasTouch: portrait, colorScheme: theme === "ink" ? "dark" : "light" });
      await context.addInitScript({ content: "globalThis.__name = (fn) => fn;" });
      await context.addInitScript(sessionProbe);
      const page = await context.newPage();
      const dir = path.join(tools.out, "shots", tools.label);
      mkdirSync(dir, { recursive: true });
      shoot = async (page, name) => {
        await page.waitForTimeout(1_200);
        await page.screenshot({ path: path.join(dir, `${size.width}x${size.height}-${theme}-${name}.png`) });
      };
      try {
        await page.goto(tools.url("/"), { waitUntil: "commit" });
        await session(page, portrait ? "phone" : "desktop", tools.url);
      } catch (error) {
        console.error(size, theme, String(error).slice(0, 300));
      } finally {
        shoot = null;
        await context.close();
      }
    }
  }
}

export async function runSession(tools: Tools) {
  const browser = await chromium.launch({ args: GPU });
  const state = await tools.account(browser);
  if (tools.shots) {
    await runShots(tools, browser, state);
    await browser.close();
    return;
  }
  const table: Record<string, Row> = {};
  const traces = path.join(tools.out, "traces");
  mkdirSync(traces, { recursive: true });
  for (const item of CASES.filter(({ name }) => !tools.only.length || tools.only.includes(name))) {
    const rows: Row[] = [];
    if (tools.trace && item.device !== "phone6x") {
      /** An extra run under the tracer, left out of the medians: tracing slows the page. */
      await one(browser, state, item, tools, path.join(traces, `${tools.label}-${item.name}.json`)).catch((error) =>
        console.error(item.name, "trace", String(error).slice(0, 300)),
      );
    }
    for (let run = 0; run < tools.runs; run += 1) {
      try {
        rows.push(await one(browser, state, item, tools, null));
      } catch (error) {
        console.error(item.name, `run ${run}`, String(error).slice(0, 300));
      }
    }
    if (!rows.length) continue;
    table[item.name] = Object.fromEntries(Object.keys(rows[0]).map((key) => [key, median(rows.map((row) => row[key]))]));
    console.log(item.name, JSON.stringify(table[item.name]), `first: ${rows.map((row) => row.first).join(", ")}`);
  }
  await browser.close();
  writeFileSync(path.join(tools.out, `scene-session-${tools.label}.json`), JSON.stringify(table, null, 2));
  const columns = Object.keys(Object.values(table)[0] ?? {});
  console.log(`\n| case | ${columns.join(" | ")} |\n|${" --- |".repeat(columns.length + 1)}`);
  for (const [name, row] of Object.entries(table)) console.log(`| ${name} | ${columns.map((key) => row[key] ?? "–").join(" | ")} |`);
}
