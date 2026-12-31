import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { content } from "../../../content/scene-difference/fixture-box-room";
import { content as room12 } from "../../../content/scene-difference/room-12-3d";
import { mulberry32 } from "../_shared/prng";
import {
  type CameraStep,
  type Pose,
  cameraSteps,
  clampCamera,
  classifyTwoFingers,
  dollyToward,
  easeCamera,
  frameRegion,
  insideBox,
  OPENING,
  panBy,
  poseOf,
  poseOfView,
  project,
  projectBox,
  rayThrough,
  rayToCentre,
  withinLimits,
} from "./derive";
import { aim } from "./live-canvas";
import { findDifferenceAlong } from "./regions";
import type { Camera } from "./schema";
import { scenes } from "./scenes/all";

const scene = scenes["fixture-box-room"];
const opening = poseOfView(scene.viewpoints[0]);
const regions = content.differences.map(({ region }, index) => ({ index, region }));

describe("project", () => {
  it("puts the opening target at the centre of the pane", () => {
    const { x, y } = project(scene, opening, scene.viewpoints[0].target);
    expect(x).toBeCloseTo(0.5, 10);
    expect(y).toBeCloseTo(0.5, 10);
  });

  it("agrees with three.js's own camera on the opening viewpoint", () => {
    const camera = new PerspectiveCamera();
    aim(camera, scene, opening);
    const points = [
      ...content.differences.flatMap(({ region }) => [region.min, region.max]),
      { x: -2500, y: 0, z: -2000 },
      { x: 2500, y: 2700, z: -2000 },
      { x: 600, y: 720, z: -500 },
    ];
    for (const point of points) {
      const ndc = new Vector3(point.x, point.y, point.z).project(camera);
      const ours = project(scene, opening, point);
      expect(ours.x).toBeCloseTo((ndc.x + 1) / 2, 9);
      expect(ours.y).toBeCloseTo((1 - ndc.y) / 2, 9);
    }
  });

  it("agrees with three.js on an orbited, panned and dollied camera too", () => {
    const pose = poseOf(scene, { panX: 300, panY: -200, dolly: 900, yaw: 12, pitch: -6 });
    const camera = new PerspectiveCamera();
    aim(camera, scene, pose);
    const point = { x: 1000, y: 200, z: -800 };
    const ndc = new Vector3(point.x, point.y, point.z).project(camera);
    const ours = project(scene, pose, point);
    expect(ours.x).toBeCloseTo((ndc.x + 1) / 2, 9);
    expect(ours.y).toBeCloseTo((1 - ndc.y) / 2, 9);
  });
});

describe("rays", () => {
  it("sends a tap at a region's projected centre into that region", () => {
    for (const { index, region } of regions) {
      const rect = projectBox(scene, opening, region)!;
      const ray = rayThrough(scene, opening, { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });
      expect(findDifferenceAlong(regions, ray)?.index).toBe(index);
    }
  });

  it("finds each region by the final answer's ray to its centre", () => {
    for (const { index, region } of regions) {
      expect(findDifferenceAlong(regions, rayToCentre(scene, region))?.index).toBe(index);
    }
  });

  it("finds nothing from a tap on the bare back wall", () => {
    expect(findDifferenceAlong(regions, rayThrough(scene, opening, { x: 0.5, y: 0.1 }))).toBeNull();
  });
});

describe("the camera", () => {
  it("starts at the opening view", () => {
    const pose = poseOf(scene, OPENING);
    expect(pose.position.x).toBeCloseTo(opening.position.x, 6);
    expect(pose.position.y).toBeCloseTo(opening.position.y, 6);
    expect(pose.position.z).toBeCloseTo(opening.position.z, 6);
  });

  it.each(Object.keys(scenes))("never leaves its limits or the free-air volume of %s, over 2,000 seeded random moves", (key) => {
    const scene = scenes[key];
    const random = mulberry32(236);
    const spread = (size: number) => (random() * 2 - 1) * size;
    let camera: Camera = OPENING;
    for (let step = 0; step < 2000; step++) {
      const to = {
        panX: camera.panX + spread(3000),
        panY: camera.panY + spread(2000),
        dolly: camera.dolly + spread(4000),
        yaw: camera.yaw + spread(40),
        pitch: camera.pitch + spread(30),
      };
      camera = clampCamera(scene, camera, to);
      expect(withinLimits(scene, camera)).toEqual(camera);
      expect(insideBox(scene.freeAir, poseOf(scene, camera).position)).toBe(true);
    }
  });

  it("stops at the free air's edge rather than passing through it", () => {
    // Fully in and fully down would put the camera under the floor's clearance.
    const deep = clampCamera(scene, OPENING, { ...OPENING, dolly: scene.limits.dollyMax, panY: -scene.limits.panY });
    const position = poseOf(scene, deep).position;
    expect(deep.dolly).toBeLessThan(scene.limits.dollyMax);
    expect(position.y).toBeCloseTo(scene.freeAir.min.y, -1);
  });

  it("pans opposite a drag and dollies towards the pointer", () => {
    expect(panBy(scene, OPENING, 0.1, 0).panX).toBeLessThan(0);
    const closer = dollyToward(scene, OPENING, { x: 0.8, y: 0.5 }, 2);
    expect(closer.dolly).toBeGreaterThan(0);
    expect(closer.panX).toBeGreaterThan(0);
  });

  it("frames a found region nearer than the opening, still in frame", () => {
    for (const { region } of regions) {
      const framed = clampCamera(scene, OPENING, frameRegion(scene, region));
      const pose = poseOf(scene, framed);
      const rect = projectBox(scene, pose, region)!;
      expect(framed.dolly).toBeGreaterThan(0);
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(1);
      expect(rect.width).toBeGreaterThan(projectBox(scene, opening, region)!.width);
    }
  });

  it("flies square on to a region set in a wall, through free air the whole way, and fills the pane with it", () => {
    const room = scenes["room-12"];
    const { region } = room12.differences[0];
    const target = clampCamera(room, OPENING, frameRegion(room, region));
    expect(target).toEqual(frameRegion(room, region));
    for (let u = 0; u <= 1; u += 0.02) {
      expect(insideBox(room.freeAir, poseOf(room, easeCamera(OPENING, target, u)).position)).toBe(true);
    }
    const pose = poseOf(room, target);
    expect(pose.forward.x).toBeCloseTo(1, 6);
    const rect = projectBox(room, pose, region)!;
    expect(rect.x).toBeGreaterThanOrEqual(0);
    expect(rect.y).toBeGreaterThanOrEqual(0);
    expect(rect.x + rect.width).toBeLessThanOrEqual(1);
    expect(rect.y + rect.height).toBeLessThanOrEqual(1);
    expect(rect.height).toBeGreaterThan(0.8);
  });

  it("comes back from a framed region to the opening view, through free air the whole way", () => {
    const room = scenes["room-12"];
    const framed = clampCamera(room, OPENING, frameRegion(room, room12.differences[0].region));
    const home = clampCamera(room, OPENING, OPENING);
    expect(home).toEqual(OPENING);
    for (let u = 0; u <= 1; u += 0.02) {
      expect(insideBox(room.freeAir, poseOf(room, easeCamera(framed, home, u)).position)).toBe(true);
    }
    expect(poseOf(room, home).position).toEqual(poseOfView(room.viewpoints[0]).position);
  });

  it("frames a region on the back wall level and square on, standing off no nearer than free air", () => {
    const room = scenes["room-12"];
    const { region } = room12.differences.find(({ region }) => region.min.z === -2400 && region.min.y > 1000)!;
    const pose = poseOf(room, frameRegion(room, region));
    expect(pose.forward.z).toBeCloseTo(-1, 6);
    expect(insideBox(room.freeAir, pose.position)).toBe(true);
  });
});

describe("the camera buttons and their keys", () => {
  const room = scenes["room-12"];
  const home = poseOf(room, OPENING);
  const press = (step: CameraStep, from: Camera = OPENING) => clampCamera(room, from, cameraSteps[step](room, from));
  const moved = (step: CameraStep) => sub(poseOf(room, press(step)).position, home.position);
  const sub = (a: Pose["position"], b: Pose["position"]) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const dot = (a: Pose["position"], b: Pose["position"]) => a.x * b.x + a.y * b.y + a.z * b.z;

  it("moves the view the way each move button names, and nothing else", () => {
    expect(dot(moved("move-left"), home.right)).toBeLessThan(-50);
    expect(dot(moved("move-right"), home.right)).toBeGreaterThan(50);
    expect(dot(moved("move-up"), home.up)).toBeGreaterThan(50);
    expect(dot(moved("move-down"), home.up)).toBeLessThan(-50);
    for (const step of ["move-left", "move-right", "move-up", "move-down"] as const) {
      expect(press(step)).toMatchObject({ dolly: 0, yaw: 0, pitch: 0 });
    }
  });

  it("turns the view the way each turn button names, about the opening target", () => {
    const forward = (step: CameraStep) => poseOf(room, press(step)).forward;
    expect(dot(forward("turn-left"), home.right)).toBeLessThan(-0.1);
    expect(dot(forward("turn-right"), home.right)).toBeGreaterThan(0.1);
    expect(forward("turn-up").y).toBeGreaterThan(home.forward.y + 0.05);
    expect(forward("turn-down").y).toBeLessThan(home.forward.y - 0.05);
    expect(press("turn-left")).toMatchObject({ panX: 0, panY: 0, dolly: 0, yaw: 15 });
    expect(press("turn-up")).toMatchObject({ yaw: 0, pitch: -5 });
  });

  it("zooms in and out towards the middle of the pane, as the wheel does there", () => {
    expect(dot(moved("zoom-in"), home.forward)).toBeGreaterThan(100);
    expect(dot(moved("zoom-out"), home.forward)).toBeLessThan(-100);
    expect(press("zoom-in")).toEqual(clampCamera(room, OPENING, dollyToward(room, OPENING, { x: 0.5, y: 0.5 }, 1.25)));
    expect(Math.abs(press("zoom-in").panX)).toBeLessThan(1e-9);
  });

  it("stops at the limits and in free air, however often a button is pressed", () => {
    for (const step of Object.keys(cameraSteps) as CameraStep[]) {
      let camera: Camera = OPENING;
      for (let i = 0; i < 60; i++) {
        camera = press(step, camera);
        expect(withinLimits(room, camera)).toEqual(camera);
        expect(insideBox(room.freeAir, poseOf(room, camera).position)).toBe(true);
      }
      expect(press(step, camera)).toEqual(camera);
    }
  });
});

describe("two fingers on a pane", () => {
  type Trace = [from: [number, number, number, number], to: [number, number, number, number]];
  const classify = ([from, to]: Trace) => {
    const pair = ([ax, ay, bx, by]: Trace[0]) => [{ x: ax, y: ay }, { x: bx, y: by }] as const;
    return classifyTwoFingers(pair(from), pair(to));
  };

  it.each<[string, Trace]>([
    ["across", [[100, 100, 160, 100], [140, 100, 200, 100]]],
    ["up", [[100, 100, 160, 110], [100, 60, 160, 72]]],
    ["across, the fingers drifting a little apart", [[100, 100, 160, 100], [138, 100, 206, 102]]],
    ["along the line between the fingers, one leading", [[100, 100, 100, 160], [100, 130, 100, 200]]],
  ])("turns on a swipe of both %s", (_, trace) => {
    expect(classify(trace)).toBe("orbit");
  });

  it.each<[string, Trace]>([
    ["spread", [[100, 100, 160, 100], [80, 100, 180, 100]]],
    ["squeeze", [[60, 100, 200, 100], [100, 100, 160, 100]]],
    ["spread with one finger held still", [[100, 100, 160, 100], [100, 100, 190, 100]]],
    ["squeeze that slides a little", [[60, 100, 200, 100], [100, 108, 170, 108]]],
  ])("zooms on a %s", (_, trace) => {
    expect(classify(trace)).toBe("zoom");
  });

  it("waits until the fingers have shown what they are doing", () => {
    expect(classify([[100, 100, 160, 100], [104, 102, 165, 101]])).toBeNull();
  });
});
