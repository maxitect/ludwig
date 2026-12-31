// @vitest-environment jsdom
import { readdirSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { lcmTeeth, seeingCount } from "./engine";
import { diagramOf } from "./generate";
import type { Content, Payload } from "./schema";
import { SolvedGearsBefore } from "./solved-before";
import { Solver } from "./solver";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const dir = path.resolve("content/gears");
const contents = await Promise.all(
  readdirSync(dir)
    .filter((name) => name.endsWith(".ts"))
    .map(async (name) => ({
      slug: name.replace(".ts", ""),
      content: ((await import(path.join(dir, name))) as { content: Content }).content,
    })),
);

function payloadOf(content: Content): Payload {
  const { solution, generatorSeed, ...rest } = content;
  void solution;
  void generatorSeed;
  return { ...rest, ...diagramOf(content) };
}

type Props = Partial<ComponentProps<typeof Solver>> & { payload: Payload };

function renderSolver(props: Props, solvedBefore = false) {
  render(
    <SolvedGearsBefore value={solvedBefore}>
      <Solver
        initialState={null}
        onStateChange={vi.fn()}
        registerCheck={vi.fn()}
        {...props}
      />
    </SolvedGearsBefore>,
  );
}

const coach = () => screen.queryByTestId("gear-coach")?.textContent ?? null;

async function coachAt(payload: Payload, crank: number, convergence: number) {
  renderSolver({ payload, initialState: { crank, convergence, accusedGearId: null, swaps: [] } });
  const before = coach();
  await userEvent.click(screen.getByRole("button", { name: "Crank forward one tooth" }));
  const after = coach();
  cleanup();
  return [before, after];
}

const plain = contents.filter(
  ({ slug, content }) => content.maxAdjustments === 0 && slug !== "the-orrery",
);
const first = plain.find(({ slug }) => slug === "first-rehearsal")!;

describe("the gear coach", () => {
  it.each(plain)("says the same at a right and a wrong crank number ($slug)", async ({ content }) => {
    const payload = payloadOf(content);
    const { crank, convergence } = content.solution;
    const wrong = (crank + 1) % lcmTeeth(payload.gears);
    expect(seeingCount(payload, crank, convergence)).toBe(1);
    expect(seeingCount(payload, wrong, convergence)).not.toBe(1);
    expect(await coachAt(payload, crank, convergence)).toEqual(await coachAt(payload, wrong, convergence));
  });

  it("is offered to a new player", () => {
    renderSolver({ payload: payloadOf(first.content), slug: first.slug });
    expect(coach()).toMatch(/New to the gears\? Press \+/);
  });

  it.each<[string, Partial<Props>]>([
    ["a solved puzzle", { solved: true }],
    ["a clue in the trail", { trail: true }],
    ["the clockwork train", { slug: "the-orrery" }],
  ])("stays off for %s", (_, props) => {
    renderSolver({ payload: payloadOf(first.content), ...props });
    expect(coach()).toBeNull();
  });

  it("stays off for a signed-in player with a gear solve", () => {
    renderSolver({ payload: payloadOf(first.content) }, true);
    expect(coach()).toBeNull();
  });

  it("stays off for Fix the Diagram", () => {
    renderSolver({ payload: { ...payloadOf(first.content), maxAdjustments: 1 } });
    expect(coach()).toBeNull();
  });

  it("stays off once a gear puzzle has been solved signed out on this device", () => {
    localStorage.setItem(
      "ludwig:progress:8b080c63-b083-4de6-8fcf-66189c57a73e",
      JSON.stringify({ typeKey: "gears", state: {}, startedAt: 1, completedAt: 2 }),
    );
    renderSolver({ payload: payloadOf(first.content) });
    expect(coach()).toBeNull();
  });

  it("stays on for an unsolved gear puzzle or a solve of another type", () => {
    for (const [index, typeKey] of ["gears", "anagram"].entries()) {
      localStorage.setItem(
        `ludwig:progress:8b080c63-b083-4de6-8fcf-66189c57a73${index}`,
        JSON.stringify({ typeKey, state: {}, startedAt: 1, ...(typeKey === "anagram" && { completedAt: 2 }) }),
      );
    }
    renderSolver({ payload: payloadOf(first.content) });
    expect(coach()).not.toBeNull();
  });
});
