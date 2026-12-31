import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Content, Plan } from "../schema";
import { changeRoom, GENERATOR_VERSION, layoutOf, type Source } from "./generate";

const SCENES = new URL("../scenes/", import.meta.url);
const keys = readdirSync(SCENES, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() && readdirSync(new URL(`${entry.name}/`, SCENES)).includes("plan.ts") ? [entry.name] : []));
const contents = await Promise.all(
  readdirSync("content/scene-difference").map(async (file) => ((await import(`../../../../content/scene-difference/${file.replace(".ts", "")}.ts`)) as { content: Content }).content),
);

/** A committed room made again from its source, up to the data proof; the renders are `puzzles:verify`'s. */
function regenerate(key: string, { room, seed, count, draw, banned }: Source) {
  const layout = layoutOf(room, seed);
  if ("rejected" in layout) throw new Error(`${key}: the layout breaks a rule: ${layout.rejected}`);
  const change = changeRoom(key, room, seed, layout, count, draw, new Set(banned));
  if ("rejected" in change) throw new Error(`${key}: ${change.rejected}`);
  return { plan: change.generated.plan, regions: change.generated.content.differences.map(({ region }) => region) };
}

/** What is committed for a room: its plan, and the regions of its content. Its notes, title and difficulty are a curator's. */
const committed = (key: string, plan: Plan) => ({ plan, regions: contents.find(({ sceneKey }) => sceneKey === key)!.differences.map(({ region }) => region) });

describe("the committed generated rooms", () => {
  it("are there to check", () => expect(keys.length).toBeGreaterThan(0));

  it.each(keys)("%s is what its seed, count and generator version make", async (key) => {
    const { plan, source } = (await import(`../scenes/${key}/plan.ts`)) as { plan: Plan; source: Source };
    expect(source.version).toBe(GENERATOR_VERSION);
    expect(committed(key, plan)).toEqual(regenerate(key, source));
  });

  it("would not be, with one thing moved a millimetre", async () => {
    const [key] = keys;
    const { plan, source } = (await import(`../scenes/${key}/plan.ts`)) as { plan: Plan; source: Source };
    const moved = { ...plan, pieces: plan.pieces.map((piece, i) => (i === 3 ? { ...piece, x: piece.x + 1 } : piece)) };
    expect(committed(key, moved)).not.toEqual(regenerate(key, source));
  });
});
