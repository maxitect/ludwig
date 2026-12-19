"use client";

import { useThree } from "@react-three/fiber";
import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  Frustum,
  type Group,
  LineSegments,
  Material,
  Matrix3,
  Matrix4,
  Mesh,
  type Object3D,
  Sphere,
} from "three";
import { useZoom } from "./zoom";

/**
 * Static parts drawn as few meshes (T291). Every mesh and line set under `<Merged>` that does not move or answer the
 * pointer on its own is baked, in place, into one geometry per look: same material settings, same shadow flags, same
 * kind (faces or lines). The parts themselves stay in the tree, hidden, so each still builds its own hull and creases
 * and the merged copy draws exactly what they drew, in fewer calls. Hidden parts still catch the pointer (three.js
 * raycasts invisible objects), so a group pressed as a whole (the chest, to look at it) keeps its handler. Skipped, and
 * drawn as they are: anything under a group marked `userData.live` (a drawer, the pad, a find), transparent or
 * custom-shaded materials, a set render order, and anything but `Mesh` and `LineSegments`.
 *
 * The first merge waits until the canvas has drawn its first frame and the page is idle, so it never delays that frame;
 * until then the parts draw themselves, which looks the same. After it, the merge is redone in the same commit as any
 * change to the parts (the zoom, the hulls' width, is read here so a new zoom re-renders this), and a look whose parts
 * are unchanged keeps its merged copy.
 */
export function Merged({ children }: { children: ReactNode }) {
  const source = useRef<Group>(null);
  const target = useRef<Group>(null);
  const built = useRef(new Map<string, Built>());
  const armed = useRef(false);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  useZoom();
  const settle = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    if (armed.current && source.current && target.current && merge(source.current, target.current, built.current, true)) settle.current();
  });
  useEffect(() => {
    const kept = built.current;
    const from = source.current;
    const idle = typeof requestIdleCallback === "function";
    let pending = 0;
    const later = (run: () => void) => (pending = idle ? requestIdleCallback(run, { timeout: 500 }) : window.setTimeout(run, 50));
    const arm = () => {
      if (gl.info.render.frame === 0) return later(arm);
      armed.current = true;
      if (source.current && target.current) {
        merge(source.current, target.current, kept);
        release(source.current);
      }
      invalidate();
    };
    /** A change to the parts (a new zoom) shows them as they are at once and bakes their look again when idle. */
    settle.current = () => {
      if (idle) cancelIdleCallback(pending);
      else window.clearTimeout(pending);
      later(() => {
        if (!armed.current || !source.current || !target.current) return;
        merge(source.current, target.current, kept);
        release(source.current);
        invalidate();
      });
    };
    later(arm);
    return () => {
      if (idle) cancelIdleCallback(pending);
      else window.clearTimeout(pending);
      armed.current = false;
      for (const { object } of kept.values()) {
        object.removeFromParent();
        object.geometry.dispose();
      }
      kept.clear();
      for (const object of from?.userData.hidden ?? []) (object as Object3D).visible = true;
      if (from) from.userData.hidden = [];
    };
  }, [gl, invalidate]);
  return (
    <group>
      <group ref={source}>
        {children}
      </group>
      <group ref={target} />
    </group>
  );
}

type Piece = { object: Mesh | LineSegments; geometry: BufferGeometry; material: Material; start: number; count: number };
type Built = { signature: Signature; object: Mesh | LineSegments };
/** What a merged look was baked from: each piece's geometry, its attributes' versions, its group and its matrix in the merge's space. */
type Signature = { geometry: BufferGeometry; version: number; start: number; matrix: Float64Array }[];

const live = (object: Object3D) => object.userData.live === true;

const defaultCompile = Material.prototype.onBeforeCompile;

/** The settings that decide how a material draws; materials with the same key draw alike. */
const mergeable = (material: Material) =>
  !material.transparent && material.onBeforeCompile === defaultCompile && material.customProgramCacheKey === Material.prototype.customProgramCacheKey;

function lookOf(material: Material) {
  const m = material as Material & {
    color?: { r: number; g: number; b: number };
    map?: { id: number } | null;
    gradientMap?: { id: number } | null;
    wireframe?: boolean;
  };
  return [
    material.type,
    m.color ? `${m.color.r},${m.color.g},${m.color.b}` : "",
    m.map?.id ?? "",
    m.gradientMap?.id ?? "",
    m.wireframe ? 1 : 0,
    material.side,
    material.opacity,
    material.alphaTest,
    material.depthTest ? 1 : 0,
    material.depthWrite ? 1 : 0,
    material.depthFunc,
    material.colorWrite ? 1 : 0,
    material.blending,
    material.vertexColors ? 1 : 0,
    material.polygonOffset ? `${material.polygonOffsetFactor},${material.polygonOffsetUnits}` : "",
    material.toneMapped ? 1 : 0,
    material.visible ? 1 : 0,
  ].join("|");
}

/** The pieces under `root` that can be merged, with the parts (a multi-material mesh's groups) of each. */
function collect(root: Object3D, into: Piece[], hidden: Object3D[], apart: (object: Object3D) => boolean) {
  for (const child of root.children) {
    if (!child.visible) continue;
    if (live(child)) continue;
    const drawable = child instanceof Mesh || child instanceof LineSegments;
    const plain =
      drawable &&
      child.children.length === 0 &&
      child.renderOrder === 0 &&
      !(child as Mesh & { isSkinnedMesh?: boolean }).isSkinnedMesh &&
      !(child as Mesh & { isInstancedMesh?: boolean }).isInstancedMesh &&
      !child.geometry.morphAttributes.position &&
      child.geometry.getAttribute("position") !== undefined &&
      floatOnly(child.geometry) &&
      child.onBeforeRender === defaultRender;
    if (!plain) {
      if (!drawable) collect(child, into, hidden, apart);
      continue;
    }
    const object = child as Mesh | LineSegments;
    if (apart(object)) continue;
    const { geometry } = object;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    const parts = Array.isArray(object.material)
      ? geometry.groups.map((group) => ({ material: materials[group.materialIndex ?? 0], start: group.start, count: group.count }))
      : [{ material: materials[0], start: 0, count: Infinity }];
    if (parts.length === 0 || parts.some(({ material }) => !material || !mergeable(material))) continue;
    for (const part of parts) into.push({ object, geometry, ...part });
    hidden.push(object);
  }
}

const defaultRender = new Mesh().onBeforeRender;

/** three.js numbers materials in the order they are made and draws opaque ones in that order; its types omit the id. */
const idOf = (material: Material) => (material as Material & { id: number }).id;

/** Attribute names and widths: pieces merge only with pieces that carry the same ones. */
const layoutOf = (geometry: BufferGeometry) =>
  Object.keys(geometry.attributes)
    .sort()
    .map((name) => `${name}${geometry.getAttribute(name).itemSize}`)
    .join(",");

/** Float attributes in their own arrays, which `bake` reads directly. */
const floatOnly = (geometry: BufferGeometry) =>
  Object.values(geometry.attributes).every((attribute) => attribute instanceof BufferAttribute && !attribute.normalized && attribute.array instanceof Float32Array);

const relative = new Matrix4();
const bound = new Sphere();
const seen = new Sphere();

/**
 * three.js culls a mesh by its bounds before each pass; a merged mesh's bounds span all its pieces, so it would be drawn
 * into passes (the shadow map's, the camera's) that culled every piece of it. It is drawn only where one piece would be.
 */
function anyPiece(object: Object3D, frustum: Frustum) {
  const spheres = (object as Mesh).geometry.userData.spheres as Float32Array;
  const grow = object.matrixWorld.getMaxScaleOnAxis();
  for (let at = 0; at < spheres.length; at += 4) {
    seen.center.set(spheres[at], spheres[at + 1], spheres[at + 2]).applyMatrix4(object.matrixWorld);
    seen.radius = spheres[at + 3] * grow;
    if (frustum.intersectsSphere(seen)) return true;
  }
  return false;
}
const inverse = new Matrix4();
const normals = new Matrix3();

/** The vertices one piece draws: all of them in order for a plain geometry, those its index range uses for an indexed one. */
function verticesOf({ geometry, start, count }: Piece) {
  const index = geometry.index;
  const total = index ? index.count : geometry.getAttribute("position").count;
  const from = Math.max(0, start);
  const to = Math.min(total, from + count);
  if (!index) return { from, to, index: null, map: null, used: null };
  const map = new Int32Array(geometry.getAttribute("position").count).fill(-1);
  const used: number[] = [];
  const order = index.array;
  for (let k = from; k < to; k++) {
    const v = order[k];
    if (map[v] === -1) {
      map[v] = used.length;
      used.push(v);
    }
  }
  return { from, to, index: order, map, used };
}

/** Every piece of one look as one geometry, in `root`'s space: positions and normals moved, winding kept on mirrored parts. */
function bake(pieces: Piece[], root: Object3D, lines: boolean) {
  inverse.copy(root.matrixWorld).invert();
  const names = Object.keys(pieces[0].geometry.attributes);
  const runs = pieces.map(verticesOf);
  const vertexCount = runs.reduce((sum, run) => sum + (run.used ? run.used.length : run.to - run.from), 0);
  const indexCount = runs.reduce((sum, { from, to }) => sum + (to - from), 0);
  const arrays = names.map((name) => {
    const size = pieces[0].geometry.getAttribute(name).itemSize;
    return { name, size, array: new Float32Array(vertexCount * size) };
  });
  const order = vertexCount > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
  let base = 0;
  let at = 0;
  /** Each piece's bounding sphere in the merged space, so the merged mesh is culled as its pieces were. */
  const spheres = new Float32Array(pieces.length * 4);
  pieces.forEach((piece, i) => {
    relative.multiplyMatrices(inverse, piece.object.matrixWorld);
    if (!piece.geometry.boundingSphere) piece.geometry.computeBoundingSphere();
    bound.copy(piece.geometry.boundingSphere!).applyMatrix4(relative);
    spheres.set([bound.center.x, bound.center.y, bound.center.z, bound.radius], i * 4);
    normals.getNormalMatrix(relative);
    const e = relative.elements;
    const n = normals.elements;
    const { from, to, index, map, used } = runs[i];
    const length = used ? used.length : to - from;
    for (const { name, size, array } of arrays) {
      const input = (piece.geometry.getAttribute(name) as BufferAttribute).array;
      for (let k = 0; k < length; k++) {
        const v = (used ? used[k] : from + k) * size;
        const out = (base + k) * size;
        if (name === "position" || name === "normal") {
          const [x, y, z] = [input[v], input[v + 1], input[v + 2]];
          if (name === "position") {
            array[out] = e[0] * x + e[4] * y + e[8] * z + e[12];
            array[out + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
            array[out + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          } else {
            const nx = n[0] * x + n[3] * y + n[6] * z;
            const ny = n[1] * x + n[4] * y + n[7] * z;
            const nz = n[2] * x + n[5] * y + n[8] * z;
            const scale = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
            array[out] = nx * scale;
            array[out + 1] = ny * scale;
            array[out + 2] = nz * scale;
          }
        } else {
          for (let c = 0; c < size; c++) array[out + c] = input[v + c];
        }
      }
    }
    const flip = !lines && relative.determinant() < 0;
    for (let k = from; k < to; k++) {
      const corner = (k - from) % 3;
      const source = flip && corner !== 0 ? k + (corner === 1 ? 1 : -1) : k;
      order[at++] = base + (index && map ? map[index[source]] : source - from);
    }
    base += length;
  });
  const merged = new BufferGeometry();
  merged.userData.spheres = spheres;
  for (const { name, size, array } of arrays) merged.setAttribute(name, new BufferAttribute(array, size));
  merged.setIndex(new BufferAttribute(order, 1));
  merged.computeBoundingSphere();
  return merged;
}

/** Keys and signatures are built from ids and versions only, so an unchanged look is not baked again. */
function versionOf(geometry: BufferGeometry) {
  let sum = geometry.index?.version ?? 0;
  for (const name in geometry.attributes) {
    const attribute = geometry.attributes[name];
    sum += attribute instanceof BufferAttribute ? attribute.version : 0;
  }
  return sum;
}

const placed = new Matrix4();
const rootInverse = new Matrix4();

/** A piece's matrix in the merge's own space, so a merge that moves as a whole (a drawer's box) is not baked again. */
const within = (object: Object3D) => placed.multiplyMatrices(rootInverse, object.matrixWorld).elements;

function same(signature: Signature, pieces: Piece[]) {
  if (signature.length !== pieces.length) return false;
  return pieces.every(({ object, geometry, start }, i) => {
    const was = signature[i];
    if (was.geometry !== geometry || was.start !== start || was.version !== versionOf(geometry)) return false;
    const e = within(object);
    for (let k = 0; k < 16; k++) if (e[k] !== was.matrix[k]) return false;
    return true;
  });
}

const projection = new Matrix4();

/**
 * The Casebook carries its own small shadow light (`userData.book`). A part inside its reach when the merge is made
 * stays apart, drawn as it was, so that light's pass draws what it drew before (T291).
 */
function bookReach(scene: Object3D) {
  const reaches: Frustum[] = [];
  scene.traverse((node) => {
    if (!(node instanceof DirectionalLight) || !node.castShadow) return;
    if (!node.userData.book) return;
    node.updateMatrixWorld();
    node.shadow.updateMatrices(node);
    projection.multiplyMatrices(node.shadow.camera.projectionMatrix, node.shadow.camera.matrixWorldInverse);
    reaches.push(new Frustum().setFromProjectionMatrix(projection));
  });
  return (object: Object3D) => (object as Mesh).castShadow && reaches.some((frustum) => frustum.intersectsObject(object));
}

/**
 * The first frame drew the parts themselves, so their geometries were uploaded, as is a part shown again until a
 * change to it is baked; once merged, the GPU's copies of those no visible object still draws are freed (the geometry
 * stays, and is uploaded again if it is ever drawn).
 */
function release(source: Group) {
  let scene: Object3D = source;
  while (scene.parent) scene = scene.parent;
  const drawn = new Set<BufferGeometry>();
  scene.traverseVisible((node) => {
    if (node instanceof Mesh || node instanceof LineSegments) drawn.add(node.geometry);
  });
  for (const object of (source.userData.hidden ?? []) as (Mesh | LineSegments)[]) {
    if (!drawn.has(object.geometry)) object.geometry.dispose();
  }
}

/** What decides a piece's merged copy, as numbers and references, so an unchanged tree is recognised without building keys. */
type Snapshot = { object: Object3D; geometry: BufferGeometry; material: Material; start: number; version: number; colour: number; map: number; matrix: Float64Array; cast: boolean; receive: boolean };

function snapshot({ object, geometry, material, start }: Piece): Snapshot {
  const { color, map } = material as Material & { color?: { getHex: () => number }; map?: { id: number } | null };
  const mesh = object as Mesh;
  return { object, geometry, material, start, version: versionOf(geometry) + material.version, colour: color?.getHex() ?? -1, map: map?.id ?? -1, matrix: Float64Array.from(within(object)), cast: mesh.castShadow, receive: mesh.receiveShadow };
}

const alike = (a: Snapshot, b: Snapshot) =>
  a.object === b.object &&
  a.geometry === b.geometry &&
  a.material === b.material &&
  a.start === b.start &&
  a.version === b.version &&
  a.colour === b.colour &&
  a.map === b.map &&
  a.cast === b.cast &&
  a.receive === b.receive &&
  a.matrix.every((value, k) => value === b.matrix[k]);

/**
 * Merges the parts under `source` into `target`. With `defer`, a look whose parts changed is not baked: its merged
 * copy is hidden and its parts drawn as they are, and the call returns true so the caller bakes it when idle.
 */
function merge(source: Group, target: Group, built: Map<string, Built>, defer = false) {
  for (const object of source.userData.hidden ?? []) (object as Object3D).visible = true;
  source.updateWorldMatrix(true, true);
  rootInverse.copy(source.matrixWorld).invert();
  let scene: Object3D = source;
  while (scene.parent) scene = scene.parent;
  const pieces: Piece[] = [];
  const hidden: Object3D[] = [];
  collect(source, pieces, hidden, bookReach(scene));
  const before = source.userData.pieces as Snapshot[] | undefined;
  const now = pieces.map(snapshot);
  if (before && built.size > 0 && before.length === now.length && now.every((piece, i) => alike(piece, before[i]))) {
    for (const object of hidden) object.visible = false;
    source.userData.hidden = hidden;
    return false;
  }
  const looks = new Map<string, Piece[]>();
  for (const piece of pieces) {
    const lines = piece.object instanceof LineSegments;
    const mesh = piece.object as Mesh;
    const key = [
      lines ? "lines" : "faces",
      lookOf(piece.material),
      lines ? "" : `${mesh.castShadow ? 1 : 0}${mesh.receiveShadow ? 1 : 0}`,
      piece.object.layers.mask,
      piece.object.frustumCulled ? 1 : 0,
      layoutOf(piece.geometry),
    ].join("/");
    const list = looks.get(key);
    if (list) list.push(piece);
    else looks.set(key, [piece]);
  }
  const waiting = new Set<Object3D>();
  for (const [key, list] of looks) {
    list.sort((a, b) => idOf(a.material) - idOf(b.material));
    const known = built.get(key);
    if (defer && !(known && same(known.signature, list))) for (const { object } of list) waiting.add(object);
  }
  for (const [key, list] of looks) {
    const known = built.get(key);
    if (known && same(known.signature, list) && !list.some(({ object }) => waiting.has(object))) {
      known.object.material = list[0].material;
      known.object.visible = true;
      continue;
    }
    if (waiting.size > 0 && list.some(({ object }) => waiting.has(object))) {
      for (const { object } of list) waiting.add(object);
      if (known) known.object.visible = false;
      continue;
    }
    const signature = list.map(({ object, geometry, start }) => ({ geometry, version: versionOf(geometry), start, matrix: Float64Array.from(within(object)) }));
    const lines = list[0].object instanceof LineSegments;
    const geometry = bake(list, source, lines);
    if (known) {
      known.object.geometry.dispose();
      known.object.geometry = geometry;
      known.object.material = list[0].material;
      known.object.visible = true;
      known.signature = signature;
      continue;
    }
    const object = lines ? new LineSegments(geometry, list[0].material) : new Mesh(geometry, list[0].material);
    if (!lines) {
      object.castShadow = (list[0].object as Mesh).castShadow;
      object.receiveShadow = (list[0].object as Mesh).receiveShadow;
    }
    /**
     * A depth tie goes to what draws later. Each part's lines drew after its own faces and so won the ties with the
     * faces they lie on; merged lines draw after every opaque face to keep that.
     */
    if (lines) object.renderOrder = 1;
    object.layers.mask = list[0].object.layers.mask;
    object.intersectsFrustum = (frustum: Frustum) => anyPiece(object, frustum);
    object.frustumCulled = list[0].object.frustumCulled;
    object.matrixAutoUpdate = false;
    object.userData.merged = true;
    target.add(object);
    built.set(key, { signature, object });
  }
  for (const [key, { object }] of built) {
    if (looks.has(key)) continue;
    object.removeFromParent();
    object.geometry.dispose();
    built.delete(key);
  }
  const merged = hidden.filter((object) => !waiting.has(object));
  for (const object of merged) object.visible = false;
  source.userData.hidden = merged;
  source.userData.pieces = waiting.size > 0 ? undefined : now;
  return waiting.size > 0;
}
