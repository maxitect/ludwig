import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { contentSchema, type Content } from "../../src/puzzles/scene-difference/schema";
import { renderPath } from "../../src/puzzles/scene-difference/scenes";
import { scenes } from "../../src/puzzles/scene-difference/scenes/all";
import { RENDER_WIDTH } from "../../src/puzzles/scene-difference/scenes/render-size";
import { hashFile, sceneHash, THEMES } from "../../src/puzzles/scene-difference/verify";

/**
 * Renders every scene-difference viewpoint, in both themes, original and altered, through the dev-only route against a
 * running dev server, and writes lossy WebP at quality 88 (a textured room's close view is 400 KB lossless, against the
 * 150 KB ceiling; the render proof compares 8 px blocks, so it is blind to the encoder's noise, as for the engravings)
 * at device pixel ratio 1 to `public/scene-difference/<key>/`, with the hash
 * `puzzles:verify` checks them against. `pnpm scenes:render [baseUrl] [scene key ...]`, default http://localhost:3000 and
 * every scene. A change to the kit makes every room's renders stale.
 */
const base = process.argv[2] ?? "http://localhost:3000";
const only = process.argv.slice(3);
const root = process.cwd();
const sceneRoot = path.join(root, "src", "puzzles", "scene-difference", "scenes");
const contentDir = path.join(root, "content", "scene-difference");

const contents = new Map<string, Content>();
for (const file of (await readdir(contentDir)).filter((name) => name.endsWith(".ts")).sort()) {
  const loaded = (await import(pathToFileURL(path.join(contentDir, file)).href)) as { content: unknown };
  const content = contentSchema.parse(loaded.content);
  if (contents.has(content.sceneKey)) throw new Error(`two puzzles use the scene "${content.sceneKey}"`);
  contents.set(content.sceneKey, content);
}

const browser = await chromium.launch();
for (const [key, scene] of Object.entries(scenes)) {
  if (only.length && !only.includes(key)) continue;
  const content = contents.get(key);
  if (!content) {
    console.warn(`${key}: no puzzle uses it, skipped`);
    continue;
  }
  const height = Math.round(RENDER_WIDTH / scene.aspect);
  await mkdir(path.join(root, "public", "scene-difference", key), { recursive: true });
  for (const theme of THEMES) {
    const page = await browser.newPage({ viewport: { width: RENDER_WIDTH, height }, deviceScaleFactor: 1 });
    await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    for (const { key: viewpoint } of scene.viewpoints) {
      for (const version of ["original", "altered"] as const) {
        await page.goto(`${base}/dev/scene-difference?scene=${key}&viewpoint=${viewpoint}&version=${version}`);
        const canvas = page.locator('canvas[data-rendered="true"]');
        await canvas.waitFor({ timeout: 60_000 });
        const url = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL("image/png"));
        const png = Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
        const out = path.join(root, "public", renderPath(key, viewpoint, theme, version));
        await sharp(png).webp({ quality: 88, effort: 6 }).toFile(out);
        console.log(`${key}: ${path.relative(root, out)}`);
      }
    }
    await page.close();
  }
  await writeFile(hashFile(path.join(root, "public"), key), `${JSON.stringify({ hash: await sceneHash(sceneRoot, content) }, null, 2)}\n`);
}
await browser.close();
