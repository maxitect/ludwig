"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  type Group,
  LineSegments,
  Material,
  Matrix3,
  Matrix4,
  Mesh,
  type Object3D,
} from "three";
import { useZoom } from "./zoom";

/**
 * Static parts drawn as few meshes (T291). Every mesh and line set under `<Merged>` that nothing can move, press or
 * hover itself is baked, in place, into one geometry per look: same material settings, same shadow flags, same kind (faces or
 * lines). The parts themselves stay in the tree, hidden, so each still builds its own hull and creases and the merged
 * copy draws exactly what they drew, in fewer calls. Hidden parts still catch the pointer (three.js raycasts invisible
 * objects), so a group that is pressed as a whole (the chest, to look at it) keeps its handler. Skipped, and drawn as
 * they are: anything under a group marked `userData.live` (it moves or answers the pointer on its own: a drawer, a card,
 * the pad), transparent or custom-shaded
 * materials, a set render order, and anything but `Mesh` and `LineSegments`. The merge is redone in the same commit
 * when the zoom (the hulls' width) or what the parts are changes; parts with a geometry or material unchanged keep
 * their merged copy.
 */
export function Merged({ children }: { children: ReactNode }) {
  const source = useRef<Group>(null);
  const target = useRef<Group>(null);
  const built = useRef(new Map<string, Built>());
  useZoom();
  useLayoutEffect(() => {
    if (source.current && target.current) merge(source.current, target.current, built.current);
  });
  useEffect(() => {
    const kept = built.current;
    return () => {
      for (const { object } of kept.values()) {
        object.removeFromParent();
        object.geometry.dispose();
      }
      kept.clear();
    };
  }, []);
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
/** What a merged look was baked from: each piece's geometry, its attributes' versions, its group and its matrix. */
type Signature = { geometry: BufferGeometry; version: number; start: number; matrix: Float64Array }[];

const live = (object: Object3D) => object.userData.live === true;

const defaultCompile = Material.prototype.onBeforeCompile;

/** The settings that decide how a material draws; materials with the same key draw alike. */
function lookOf(material: Material) {
  if (material.transparent || material.onBeforeCompile !== defaultCompile || material.customProgramCacheKey !== Material.prototype.customProgramCacheKey) return null;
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
function collect(root: Object3D, into: Piece[], hidden: Object3D[]) {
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
      if (!drawable) collect(child, into, hidden);
      continue;
    }
    const object = child as Mesh | LineSegments;
    const { geometry } = object;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    const parts = Array.isArray(object.material)
      ? geometry.groups.map((group) => ({ material: materials[group.materialIndex ?? 0], start: group.start, count: group.count }))
      : [{ material: materials[0], start: 0, count: Infinity }];
    if (parts.length === 0 || parts.some(({ material }) => !material || lookOf(material) === null)) continue;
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
  pieces.forEach((piece, i) => {
    relative.multiplyMatrices(inverse, piece.object.matrixWorld);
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

function same(signature: Signature, pieces: Piece[]) {
  if (signature.length !== pieces.length) return false;
  return pieces.every(({ object, geometry, start }, i) => {
    const was = signature[i];
    if (was.geometry !== geometry || was.start !== start || was.version !== versionOf(geometry)) return false;
    const e = object.matrixWorld.elements;
    for (let k = 0; k < 16; k++) if (e[k] !== was.matrix[k]) return false;
    return true;
  });
}

function merge(source: Group, target: Group, built: Map<string, Built>) {
  for (const object of source.userData.hidden ?? []) (object as Object3D).visible = true;
  source.updateWorldMatrix(true, true);
  const pieces: Piece[] = [];
  const hidden: Object3D[] = [];
  collect(source, pieces, hidden);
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
  for (const [key, list] of looks) {
    list.sort((a, b) => idOf(a.material) - idOf(b.material));
    const known = built.get(key);
    if (known && same(known.signature, list)) {
      known.object.material = list[0].material;
      continue;
    }
    const signature = list.map(({ object, geometry, start }) => ({ geometry, version: versionOf(geometry), start, matrix: Float64Array.from(object.matrixWorld.elements) }));
    const lines = list[0].object instanceof LineSegments;
    const geometry = bake(list, source, lines);
    if (known) {
      known.object.geometry.dispose();
      known.object.geometry = geometry;
      known.object.material = list[0].material;
      known.signature = signature;
      continue;
    }
    const object = lines ? new LineSegments(geometry, list[0].material) : new Mesh(geometry, list[0].material);
    if (!lines) {
      object.castShadow = (list[0].object as Mesh).castShadow;
      object.receiveShadow = (list[0].object as Mesh).receiveShadow;
    }
    object.layers.mask = list[0].object.layers.mask;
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
  for (const object of hidden) object.visible = false;
  source.userData.hidden = hidden;
}
