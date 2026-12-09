import { describe, expect, it } from "vitest";
import { check } from "./check";
import type { Payload, Ray, Solution } from "./schema";

const payload: Payload = {
  puzzleId: "00000000-0000-4000-8000-000000000000",
  sceneKey: "fixture-box-room",
  differenceCount: 2,
};
const solution: Solution = [
  { index: 0, note: "moved", region: { min: { x: -500, y: 0, z: -500 }, max: { x: -100, y: 400, z: -100 } } },
  { index: 1, note: "gone", region: { min: { x: 100, y: 0, z: -500 }, max: { x: 500, y: 400, z: -100 } } },
];
const from = { x: 0, y: 200, z: 2000 };
const towards = (x: number, y: number, z: number): Ray => ({
  origin: from,
  direction: { x: x - from.x, y: y - from.y, z: z - from.z },
});
const toFirst = towards(-300, 200, -300);
const toSecond = towards(300, 200, -300);

describe("check", () => {
  it("accepts one ray per region", () => {
    expect(check(payload, solution, { rays: [toFirst, toSecond] }).correct).toBe(true);
  });

  it("accepts the rays in any order", () => {
    expect(check(payload, solution, { rays: [toSecond, toFirst] }).correct).toBe(true);
  });

  it("rejects a region left unfound", () => {
    expect(check(payload, solution, { rays: [toFirst] }).correct).toBe(false);
  });

  it("rejects the same region twice in place of the other", () => {
    expect(check(payload, solution, { rays: [toFirst, toFirst] }).correct).toBe(false);
  });

  it("rejects a ray that misses, in place of a region", () => {
    expect(check(payload, solution, { rays: [toFirst, towards(0, 200, -300)] }).correct).toBe(false);
  });
});
