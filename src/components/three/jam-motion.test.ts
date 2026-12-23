import { describe, expect, it } from "vitest";
import { PULLS_TO_FREE } from "@/config/desk-fastening";
import { jamAt, type JamPose, jamRest, LABEL_OUT, PULL_SECONDS } from "./jam-motion";

/** Every hundredth of a second of pull number `pull`, begun from rest after the ones before it. */
function play(pull: number) {
  const from = jamRest(pull - 1);
  const frames: JamPose[] = [];
  for (let t = 0; t < PULL_SECONDS; t += 0.01) {
    const pose = jamRest(0);
    expect(jamAt(pull, t, from, pose)).toBe(true);
    frames.push(pose);
  }
  return { from, frames, furthest: Math.max(...frames.map(({ slide }) => slide)) };
}

const pulls = Array.from({ length: PULLS_TO_FREE }, (_, i) => i + 1);

describe("a pull on a jammed drawer", () => {
  it.each(pulls)("number %i catches, then springs back only part of the way", (pull) => {
    const { from, frames, furthest } = play(pull);
    const rest = jamRest(pull);
    expect(frames[0].slide).toBeCloseTo(from.slide);
    expect(furthest).toBeGreaterThan(rest.slide + 0.015);
    expect(rest.slide).toBeGreaterThan(from.slide);
    const last = frames[frames.length - 1];
    expect(last.slide).toBeCloseTo(rest.slide, 3);
    expect(last.label).toBeCloseTo(rest.label, 4);
    expect(last.rack).toBeCloseTo(0, 2);
  });

  it("goes further each time, and never far enough to open", () => {
    const reach = pulls.map((pull) => play(pull).furthest);
    expect(reach).toEqual([...reach].sort((a, b) => a - b));
    expect(reach[reach.length - 1]).toBeLessThan(0.1);
  });

  it("moves without a jump from frame to frame", () => {
    for (const pull of pulls) {
      const { frames } = play(pull);
      frames.slice(1).forEach((pose, i) => {
        expect(Math.abs(pose.slide - frames[i].slide)).toBeLessThan(0.008);
        expect(Math.abs(pose.label - frames[i].label)).toBeLessThan(0.008);
      });
    }
  });

  it.each([0.1, 0.3, 0.6])("picks the next pull up from where the drawer is, %s s into the last", (at) => {
    const midway = jamRest(0);
    jamAt(2, at, jamRest(1), midway);
    const pose = jamRest(0);
    jamAt(3, 0, midway, pose);
    expect(pose).toEqual(midway);
  });

  it("frees the label on the last pull, and pulling again leaves it hanging", () => {
    expect(jamRest(PULLS_TO_FREE).label).toBe(LABEL_OUT[PULLS_TO_FREE]);
    const from = jamRest(PULLS_TO_FREE);
    const pose = jamRest(0);
    for (let t = 0; t < PULL_SECONDS; t += 0.01) {
      jamAt(PULLS_TO_FREE, t, from, pose);
      expect(pose.label).toBeCloseTo(from.label);
    }
  });

  it("is at rest before any pull and once a pull is over", () => {
    const pose = jamRest(2);
    expect(jamAt(0, 0.1, jamRest(0), pose)).toBe(false);
    expect(pose).toEqual(jamRest(0));
    expect(jamAt(1, PULL_SECONDS, jamRest(0), pose)).toBe(false);
    expect(pose).toEqual(jamRest(1));
  });
});
