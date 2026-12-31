import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { BLOCK, changedBlocks, clusterBlocks } from "../_shared/pixel-diff";
import type { Region } from "../_shared/regions";
import { regionsOverlap } from "../_shared/regions";
import { poseOfView, projectBox } from "./derive";
import { boxContains, boxesOverlap, boxUnion } from "./regions";
import { type Box, type Content, contentSchema, type Scene } from "./schema";
import { renderPath, type Theme } from "./scenes";
import { getScene } from "./scenes/all";

const SCENE_ROOT = path.join(process.cwd(), "src", "puzzles", "scene-difference", "scenes");
const PUBLIC_ROOT = path.join(process.cwd(), "public");
export const THEMES: readonly Theme[] = ["paper", "ink"];

/** The narrowest phone pane a found region must be tappable on, in CSS pixels, and the least tappable size. */
const PHONE_PANE = 358;
const TAP_TARGET = 44;

const extentOf = ({ before, after }: Scene["changes"][number]) =>
  before && after ? boxUnion(before, after) : (before ?? after)!;

const inFrame = (rect: Region) => rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= 1 && rect.y + rect.height <= 1;

/**
 * The count proven on the data: regions inside the room and apart, each change inside exactly one region and each
 * region holding exactly one change, the regions apart and in frame from the opening view (so the final answer's rays
 * to their centres find each one), and each region at least a tap wide on a phone in one of the viewpoints.
 */
export function verifyData({ differences }: Content, scene: Scene) {
  const regions = differences.map(({ region }) => region);
  const opening = poseOfView(scene.viewpoints[0]);
  if (!boxContains(scene.freeAir, { min: opening.position, max: opening.position })) {
    throw new Error("the opening camera is outside the free-air volume");
  }
  if (new Set(scene.viewpoints.map(({ key }) => key)).size !== scene.viewpoints.length) {
    throw new Error("two viewpoints share a key");
  }
  for (const [i, region] of regions.entries()) {
    if (!boxContains(scene.bounds, region)) throw new Error(`difference ${i} lies outside the room`);
    for (const [j, other] of regions.entries()) {
      if (j > i && boxesOverlap(region, other)) throw new Error(`differences ${i} and ${j} overlap`);
    }
  }
  const held = regions.map(() => [] as string[]);
  for (const change of scene.changes) {
    const extent = extentOf(change);
    const holders = regions.flatMap((region, i) => (boxContains(region, extent) ? [i] : []));
    if (holders.length !== 1) {
      throw new Error(`change "${change.key}" lies inside ${holders.length === 0 ? "no region" : "more than one region"}`);
    }
    held[holders[0]].push(change.key);
  }
  for (const [i, keys] of held.entries()) {
    if (keys.length !== 1) throw new Error(`difference ${i} holds ${keys.length} changes`);
  }
  const projected = regions.map((region) => projectBox(scene, opening, region));
  for (const [i, rect] of projected.entries()) {
    if (!rect || !inFrame(rect)) throw new Error(`difference ${i} is not wholly in frame from the opening view`);
    for (const [j, other] of projected.entries()) {
      if (j > i && other && regionsOverlap(rect, other)) {
        throw new Error(`differences ${i} and ${j} overlap from the opening view`);
      }
    }
  }
  const paneHeight = PHONE_PANE / scene.aspect;
  for (const [i, region] of regions.entries()) {
    const tappable = scene.viewpoints.some((viewpoint) => {
      const rect = projectBox(scene, poseOfView(viewpoint), region);
      return rect && inFrame(rect) && Math.min(rect.width * PHONE_PANE, rect.height * paneHeight) >= TAP_TARGET;
    });
    if (!tappable) {
      throw new Error(`difference ${i} is under ${TAP_TARGET} px on a ${PHONE_PANE} px pane in every viewpoint`);
    }
  }
}

/** One channel of a render, a byte per pixel: the luminance. */
export type Luminance = { data: Uint8Array; width: number; height: number };
export type RenderPair = { viewpoint: string; theme: Theme; original: Luminance; altered: Luminance };

/** A region's projection in a render's pixels, grown out to the diff's block grid (clusters are block-aligned). */
function pixelRect(scene: Scene, viewpoint: Scene["viewpoints"][number], region: Box, width: number, height: number) {
  const rect = projectBox(scene, poseOfView(viewpoint), region);
  if (!rect) return null;
  const x = Math.floor((rect.x * width) / BLOCK) * BLOCK;
  const y = Math.floor((rect.y * height) / BLOCK) * BLOCK;
  return {
    x,
    y,
    width: Math.ceil(((rect.x + rect.width) * width) / BLOCK) * BLOCK - x,
    height: Math.ceil(((rect.y + rect.height) * height) / BLOCK) * BLOCK - y,
  };
}

const contains = (outer: Region, inner: Region) =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width &&
  inner.y + inner.height <= outer.y + outer.height;

/**
 * The count proven on what is drawn: in every render pair, each cluster of changed luminance lies inside one region's
 * projection, and from the opening view every region holds a cluster. A shadow or reflection that changes outside a
 * region fails here.
 */
export function verifyRenders({ differences }: Content, scene: Scene, pairs: readonly RenderPair[]) {
  for (const { viewpoint: key, theme, original, altered } of pairs) {
    const viewpoint = scene.viewpoints.find((candidate) => candidate.key === key);
    if (!viewpoint) throw new Error(`no viewpoint "${key}"`);
    if (original.width !== altered.width || original.height !== altered.height) {
      throw new Error(`the ${key} ${theme} renders differ in size`);
    }
    const { width, height } = original;
    const { columns, rows, changed } = changedBlocks(original.data, altered.data, width, height);
    const clusters = clusterBlocks(changed, columns, rows);
    const rects = differences.map(({ region }) => pixelRect(scene, viewpoint, region, width, height));
    for (const cluster of clusters) {
      if (!rects.some((rect) => rect && contains(rect, cluster))) {
        throw new Error(
          `the ${key} ${theme} renders differ at x ${cluster.x}, y ${cluster.y} (${cluster.width}x${cluster.height}) outside every region`,
        );
      }
    }
    if (key !== scene.viewpoints[0].key) continue;
    for (const [i, rect] of rects.entries()) {
      if (!clusters.some((cluster) => rect && contains(rect, cluster))) {
        throw new Error(`difference ${i} shows no change in the ${key} ${theme} renders`);
      }
    }
  }
}

/** The files outside a scene's folder that every scene's drawing depends on, beside the kit the rooms are furnished from. */
const SHARED = ["room-shell.tsx", "render-size.ts"];
const KIT = path.join("..", "kit");
/** What a generated room's viewpoints and boxes are derived with. */
const DERIVED = path.join("..", "plan.ts");

/** Every file under a folder of the scene root, in order. */
const filesIn = async (sceneRoot: string, folder: string) =>
  (await readdir(path.join(sceneRoot, folder), { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(sceneRoot, path.join(entry.parentPath, entry.name)))
    .sort();

/** A hash of everything the renders depend on: the scene's folder file by file, the kit, the shared drawing files, what a plan is derived with, and its content. */
export async function sceneHash(sceneRoot: string, content: Content) {
  const hash = createHash("sha256");
  const own = await filesIn(sceneRoot, content.sceneKey);
  const derived = own.includes(path.join(content.sceneKey, "plan.ts")) ? [DERIVED] : [];
  for (const file of [...SHARED, ...(await filesIn(sceneRoot, KIT)), ...derived, ...own]) {
    hash.update(`${file}\0`);
    hash.update(await readFile(path.join(sceneRoot, file)));
    hash.update("\0");
  }
  hash.update(JSON.stringify(contentSchema.parse(content)));
  return hash.digest("hex");
}

export const hashFile = (publicRoot: string, sceneKey: string) =>
  path.join(publicRoot, "scene-difference", sceneKey, "renders.json");

export async function verifyFresh(content: Content, sceneRoot: string, publicRoot: string) {
  const stored = await readFile(hashFile(publicRoot, content.sceneKey), "utf8")
    .then((text) => (JSON.parse(text) as { hash?: unknown }).hash)
    .catch(() => null);
  if (stored !== (await sceneHash(sceneRoot, content))) {
    throw new Error(`the renders of "${content.sceneKey}" are stale: run \`pnpm scenes:render\``);
  }
}

async function readLuminance(file: string): Promise<Luminance> {
  const { default: sharp } = await import("sharp");
  const { data, info } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data.buffer, data.byteOffset, info.width * info.height), width: info.width, height: info.height };
}

export async function readRenders(scene: Scene, sceneKey: string, publicRoot: string) {
  const file = (viewpoint: string, theme: Theme, version: "original" | "altered") =>
    path.join(publicRoot, renderPath(sceneKey, viewpoint, theme, version));
  return Promise.all(
    scene.viewpoints.flatMap(({ key }) =>
      THEMES.map(async (theme) => ({
        viewpoint: key,
        theme,
        original: await readLuminance(file(key, theme, "original")),
        altered: await readLuminance(file(key, theme, "altered")),
      })),
    ),
  );
}

/** The scene exists, the count holds on the data and on the committed renders, and the renders are not stale. */
export async function verifySceneDifference(content: Content, roots = { scenes: SCENE_ROOT, public: PUBLIC_ROOT }) {
  const scene = getScene(content.sceneKey);
  if (!scene) throw new Error(`unknown scene "${content.sceneKey}"`);
  verifyData(content, scene);
  await verifyFresh(content, roots.scenes, roots.public);
  verifyRenders(content, scene, await readRenders(scene, content.sceneKey, roots.public));
}
