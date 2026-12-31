import sharp from "sharp";
import { regionsOverlap } from "../../src/puzzles/_shared/regions";
import { poseOfView, projectBox } from "../../src/puzzles/scene-difference/derive";
import { type Generated, changeRoom, DRAWS, layoutOf } from "../../src/puzzles/scene-difference/generate/generate";
import type { RoomType } from "../../src/puzzles/scene-difference/generate/layout";
import { LEAST_SEEN, PHONE_PANE, pixelsSeen, tapView } from "../../src/puzzles/scene-difference/generate/fairness";
import { keyOf } from "../../src/puzzles/scene-difference/generate/operators";
import type { Luminance } from "../../src/puzzles/scene-difference/verify";
import { THEMES, verifyRenders } from "../../src/puzzles/scene-difference/verify";
import type { Theme } from "../../src/puzzles/scene-difference/scenes";
import type { openStage } from "./scene-stage";

type Stage = Awaited<ReturnType<typeof openStage>>;
export type Shot = { viewpoint: string; theme: Theme; original: Buffer; altered: Buffer };

export async function luminance(source: Buffer): Promise<Luminance> {
  const { data, info } = await sharp(source).greyscale().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

/** The difference a failed render proof is about: the one it names, or the one nearest the stray change. */
function culprit(message: string, { scene, content }: Generated, viewpoint: string) {
  const named = /^difference (\d+) shows no change/.exec(message);
  if (named) return Number(named[1]);
  const stray = /differ at x (\d+), y (\d+) \((\d+)x(\d+)\)/.exec(message);
  if (!stray) throw new Error(`unread proof: ${message}`);
  const [x, y, width, height] = stray.slice(1).map((value, i) => Number(value) / (i % 2 ? 768 : 1024));
  const pose = poseOfView(scene.viewpoints.find(({ key }) => key === viewpoint)!);
  const away = content.differences.map(({ region }) => {
    const rect = projectBox(scene, pose, region);
    if (!rect) return Infinity;
    if (regionsOverlap(rect, { x, y, width, height })) return 0;
    return Math.hypot(Math.max(rect.x - x - width, 0, x - rect.x - rect.width), Math.max(rect.y - y - height, 0, y - rect.y - rect.height));
  });
  return away.indexOf(Math.min(...away));
}

const onPhone = async (source: Buffer) => luminance(await sharp(source).resize(PHONE_PANE).png().toBuffer());

/** What each difference changes on the phone pane in a pair of renders, for those that have to show there. */
export async function seenOnPhone({ scene, content }: Pick<Generated, "scene" | "content">, { viewpoint: key, original, altered }: Shot) {
  const [before, after] = await Promise.all([original, altered].map(onPhone));
  const view = scene.viewpoints.find((candidate) => candidate.key === key)!;
  return content.differences.flatMap(({ region }, i) =>
    view === scene.viewpoints[0] || tapView(scene, region) === view ? [{ difference: i, pixels: pixelsSeen(scene, view, region, before, after) }] : [],
  );
}

/**
 * Renders a generated room a pair at a time through the unchanged render proof, and then the generator's own rule, that
 * each difference shows from the opening view and in the view that gives it its tap. Stops at the first pair that fails.
 */
export async function judge(stage: Stage, generated: Generated) {
  const { plan, scene, content } = generated;
  const shots: Shot[] = [];
  for (const { key: viewpoint } of scene.viewpoints) {
    for (const theme of THEMES) {
      const original = await stage.shoot(plan, viewpoint, theme, "original");
      const altered = await stage.shoot(plan, viewpoint, theme, "altered");
      shots.push({ viewpoint, theme, original, altered });
      try {
        verifyRenders(content, scene, [{ viewpoint, theme, original: await luminance(original), altered: await luminance(altered) }]);
      } catch (error) {
        const message = (error as Error).message;
        return { failed: message, culprit: culprit(message, generated, viewpoint) };
      }
      const faint = (await seenOnPhone(generated, shots.at(-1)!)).find(({ pixels }) => pixels < LEAST_SEEN);
      if (faint) return { failed: `difference ${faint.difference} shows ${faint.pixels} px in the ${viewpoint} ${theme} renders`, culprit: faint.difference };
    }
  }
  return { shots };
}

export type Attempt = { data: string[]; renders: { message: string; difference: string }[] };

/** How many rooms one seed may have rendered before it is given up. */
const RENDERS = 6;

/**
 * One seed all the way: its layout, draws of differences until the data proof passes, and the render proof. A difference
 * the renders reject is banned and the others drawn again. `seen` hears why each step was turned down.
 */
export async function generateScene(stage: Stage, key: string, room: RoomType, seed: string, count: number) {
  const attempt: Attempt = { data: [], renders: [] };
  const layout = layoutOf(room, seed);
  if ("rejected" in layout) return { ...attempt, rejected: layout.rejected };
  const banned = new Set<string>();
  for (let draw = 0; draw < DRAWS && attempt.renders.length < RENDERS; draw++) {
    const change = changeRoom(key, room, seed, layout, count, draw, banned);
    if ("rejected" in change) {
      attempt.data.push(change.rejected);
      continue;
    }
    const verdict = await judge(stage, change.generated);
    if (verdict.shots) return { ...attempt, generated: change.generated, draw, banned: [...banned], shots: verdict.shots, layout: layout.layout };
    const difference = change.generated.differences[verdict.culprit];
    banned.add(keyOf(difference));
    attempt.renders.push({ message: verdict.failed, difference: `${difference.operator} ${layout.layout.sets[difference.target].placement.piece}` });
  }
  return { ...attempt, kept: true as const };
}
