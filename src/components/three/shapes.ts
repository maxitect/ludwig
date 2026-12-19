import { BufferGeometry, EdgesGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const made = new Map<string, BufferGeometry>();

/**
 * A copy of the geometry `build` makes for `key`, built once per page: the copy is the caller's to reshape and dispose.
 * The copy is tagged with `key` (`userData.shape`), so its outline (`hullGeometry`) and its creases (`edgesOf`) are
 * solved once for every copy.
 */
export function copyOf(key: string, build: () => BufferGeometry) {
  let first = made.get(key);
  if (!first) {
    first = build();
    made.set(key, first);
  }
  const copy = new BufferGeometry().copy(first);
  copy.userData.shape = key;
  return copy;
}

/**
 * A rounded box, built once per size and copied after: three.js's `RoundedBoxGeometry` finds its UVs vertex by vertex,
 * most of its cost, and the Desk builds the same few boxes many times. The copy is tagged with its shape
 * (`userData.shape`), so its outline (`hullGeometry`) and its creases (`edgesOf`) are solved once for every copy.
 */
export const roundedBox = (w: number, h: number, d: number, segments: number, radius: number) =>
  copyOf(`box:${w},${h},${d},${segments},${radius}`, () => new RoundedBoxGeometry(w, h, d, segments, radius));

/** `EdgesGeometry(geometry, threshold)`, found once per shape for a tagged geometry that has not been reshaped. */
export function edgesOf(geometry: BufferGeometry, threshold: number) {
  const shape = geometry.userData.shape;
  const position = geometry.getAttribute("position");
  const pristine = "version" in position ? position.version === 0 : false;
  if (typeof shape !== "string" || !pristine) return new EdgesGeometry(geometry, threshold);
  return copyOf(`edges:${threshold}:${shape}`, () => new EdgesGeometry(geometry, threshold));
}
