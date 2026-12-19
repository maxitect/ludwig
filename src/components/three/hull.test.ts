import { BoxGeometry, type BufferGeometry, EdgesGeometry, LatheGeometry, Matrix3, Vector2, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { hullGeometry } from "./props";
import { edgesOf, roundedBox } from "./shapes";

/** The hull as T214 built it, every corner's mitre solved at the given thickness: the cached build must match it to a micron (Float32). */
function reference(source: BufferGeometry, thickness: number, floor?: number) {
  const geometry = source.index ? source.toNonIndexed() : source.clone();
  geometry.computeVertexNormals();
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const key = (i: number) => `${Math.round(position.getX(i) * 1e4)},${Math.round(position.getY(i) * 1e4)},${Math.round(position.getZ(i) * 1e4)}`;
  const faces = new Map<string, Vector3[]>();
  for (let i = 0; i < position.count; i++) {
    const n = new Vector3().fromBufferAttribute(normal, i);
    if (n.lengthSq() < 0.5) continue;
    const seen = faces.get(key(i)) ?? [];
    if (!seen.some((other) => other.dot(n) > 0.999)) seen.push(n);
    faces.set(key(i), seen);
  }
  const out: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const normals = faces.get(key(i)) ?? [];
    const m = [0.01, 0, 0, 0, 0.01, 0, 0, 0, 0.01];
    const sum = new Vector3();
    for (const n of normals) {
      const v = n.toArray();
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[r * 3 + c] += v[r] * v[c];
      sum.add(n);
    }
    const move = sum.multiplyScalar(thickness).applyMatrix3(new Matrix3().fromArray(m).invert()).clampLength(0, thickness * 2.5);
    const p = new Vector3().fromBufferAttribute(position, i).add(normals.length ? move : new Vector3());
    if (floor !== undefined) p.y = Math.max(p.y, floor + 0.002);
    out.push(p.x, p.y, p.z);
  }
  return out;
}

describe("hullGeometry", () => {
  const box = new BoxGeometry(0.3, 0.02, 0.2);
  const lathe = new LatheGeometry([new Vector2(0, 0), new Vector2(0.01, 0.002), new Vector2(0.008, 0.02), new Vector2(0, 0.025)], 16);

  it.each([
    ["a box", box, undefined],
    ["a box on a floor", box, -0.01],
    ["a lathe", lathe, undefined],
  ] as const)("grows %s as the solved mitre does, at every thickness", (_, source, floor) => {
    for (const thickness of [0.001, 0.0037, 0.002]) {
      const hull = Array.from(hullGeometry(source, thickness, floor).getAttribute("position").array);
      const expected = reference(source, thickness, floor);
      expect(hull).toHaveLength(expected.length);
      hull.forEach((value, i) => expect(value).toBeCloseTo(expected[i], 6));
    }
  });

  it("follows a geometry reshaped in place", () => {
    const source = new BoxGeometry(0.1, 0.1, 0.1);
    hullGeometry(source, 0.002);
    source.scale(2, 1, 1);
    const hull = Array.from(hullGeometry(source, 0.002).getAttribute("position").array);
    reference(source, 0.002).forEach((value, i) => expect(hull[i]).toBeCloseTo(value, 6));
  });

  it("solves a rounded box's copies once, and a reshaped copy on its own", () => {
    const first = roundedBox(0.1, 0.02, 0.05, 2, 0.003);
    const second = roundedBox(0.1, 0.02, 0.05, 2, 0.003);
    expect(second.getAttribute("position").array).not.toBe(first.getAttribute("position").array);
    const expected = reference(roundedBox(0.1, 0.02, 0.05, 2, 0.003), 0.002);
    for (const copy of [first, second]) Array.from(hullGeometry(copy, 0.002).getAttribute("position").array).forEach((value, i) => expect(value).toBeCloseTo(expected[i], 6));
    second.translate(0, 1, 0);
    const moved = reference(second, 0.002);
    Array.from(hullGeometry(second, 0.002).getAttribute("position").array).forEach((value, i) => expect(value).toBeCloseTo(moved[i], 6));
  });

  it("finds a copy's creases as EdgesGeometry does", () => {
    const box = roundedBox(0.2, 0.03, 0.1, 2, 0.004);
    const expected = Array.from(new EdgesGeometry(box, 30).getAttribute("position").array);
    expect(Array.from(edgesOf(box, 30).getAttribute("position").array)).toEqual(expected);
    expect(Array.from(edgesOf(roundedBox(0.2, 0.03, 0.1, 2, 0.004), 30).getAttribute("position").array)).toEqual(expected);
  });
});
