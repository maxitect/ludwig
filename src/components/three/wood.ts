import {
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  DataTexture,
  type Material,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshToonMaterial,
  NearestFilter,
  RedFormat,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  Vector3,
} from "three";
import { WALNUT_URL } from "@/config/wood";
import { imageBitmap } from "@/utils/image-bitmap";

/**
 * CC0 colour maps from ambientCG, resized to 1024 along the grain by 2048 across it (the grain is the image's x axis)
 * and recompressed (mozjpeg, quality 78). Sources and licence: `docs/research/three-js-set-pieces.md`, "Desk and drawing board (T217)".
 */
export const SPECIES = {
  walnut: { url: WALNUT_URL, source: "ambientCG Wood026" },
} as const;

export type Species = keyof typeof SPECIES;
export type Treatment = "toon" | "soft" | "flat";

/** Metres of wood one texture tile covers, along the grain and across it. */
const TILE = { along: 1.2, across: 0.6 } as const;
/** Metres one end-grain tile covers. */
const END_TILE = 0.12;

type Axis = 0 | 1 | 2;
export const AXIS = { x: 0, y: 1, z: 2 } as const;

/**
 * Gives a part UVs that follow its grain, in a shared space so neighbouring parts (the three drawer fronts) continue
 * one figure. Faces that cut across `grain` are end grain and go in a second group, drawn with the end-grain material.
 * `origin` is where the part sits in desk space; `shift` moves it to another part of the board.
 */
export function grainUV(
  source: BufferGeometry,
  grain: Axis,
  { origin = [0, 0, 0], shift = [0, 0] }: { origin?: readonly number[]; shift?: readonly number[] } = {},
) {
  const geometry = source.index ? source.toNonIndexed() : source.clone();
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const triangles = position.count / 3;
  const side: number[] = [];
  const end: number[] = [];
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let t = 0; t < triangles; t++) {
    a.fromBufferAttribute(position, 3 * t);
    b.fromBufferAttribute(position, 3 * t + 1).sub(a);
    c.fromBufferAttribute(position, 3 * t + 2).sub(a);
    const n = b.cross(c);
    const facing = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    const dominant = facing.indexOf(Math.max(...facing)) as Axis;
    (dominant === grain ? end : side).push(t);
  }
  const order = [...side, ...end];
  const nextPosition = new Float32Array(position.count * 3);
  const nextNormal = new Float32Array(position.count * 3);
  const uv = new Float32Array(position.count * 2);
  const p = new Vector3();
  order.forEach((t, slot) => {
    const isEnd = slot >= side.length;
    a.fromBufferAttribute(position, 3 * t);
    b.fromBufferAttribute(position, 3 * t + 1).sub(a);
    c.fromBufferAttribute(position, 3 * t + 2).sub(a);
    const n = b.cross(c);
    const facing = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    const dominant = facing.indexOf(Math.max(...facing));
    for (let k = 0; k < 3; k++) {
      const from = 3 * t + k;
      const to = 3 * slot + k;
      p.fromBufferAttribute(position, from);
      nextPosition.set([p.x, p.y, p.z], to * 3);
      nextNormal.set([normal.getX(from), normal.getY(from), normal.getZ(from)], to * 3);
      const at = [p.x + origin[0], p.y + origin[1], p.z + origin[2]];
      if (isEnd) {
        const [i, j] = [0, 1, 2].filter((axis) => axis !== dominant);
        uv.set([at[i] / END_TILE + shift[0], at[j] / END_TILE + shift[1]], to * 2);
      } else {
        const across = 3 - dominant - grain;
        uv.set([at[grain] / TILE.along + shift[0], at[across] / TILE.across + shift[1]], to * 2);
      }
    }
  });
  geometry.setAttribute("position", new BufferAttribute(nextPosition, 3));
  geometry.setAttribute("normal", new BufferAttribute(nextNormal, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.clearGroups();
  geometry.addGroup(0, side.length * 3, 0);
  if (end.length) geometry.addGroup(side.length * 3, end.length * 3, 1);
  return geometry;
}

const loaded = new Map<Species, Promise<Texture>>();

/**
 * Loads a species' colour map once, set to repeat and read as sRGB. It is decoded off the main thread (`imageBitmap`,
 * which the Desk starts beside the scene's chunk), so neither its upload nor the end grain's sampling of it decodes the
 * JPEG on the main thread (T291: about 20 ms on a throttled phone), and the scene does not wait on its decode.
 */
export function loadWood(species: Species) {
  let promise = loaded.get(species);
  if (!promise) {
    promise = imageBitmap(SPECIES[species].url).then(
      (bitmap) => {
        const texture = new Texture(bitmap);
        texture.needsUpdate = true;
        texture.colorSpace = SRGBColorSpace;
        texture.wrapS = RepeatWrapping;
        texture.wrapT = RepeatWrapping;
        return texture;
      },
      () => {
        loaded.delete(species);
        throw new Error(`The ${species} texture did not load`);
      },
    );
    loaded.set(species, promise);
  }
  return promise;
}

/**
 * End grain, drawn from the long-grain map's own colours: growth rings as arcs about a pith off the tile, with pores.
 * Generated, so it costs nothing over the wire.
 */
export function endGrain(long: Texture) {
  const image = long.image as CanvasImageSource;
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const pc = probe.getContext("2d", { willReadFrequently: true });
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const c = canvas.getContext("2d");
  if (!pc || !c) throw new Error("no 2d context");
  /** A decoded bitmap scaled at the default quality reads a lighter tone than the map's (T291). */
  pc.imageSmoothingQuality = "high";
  pc.drawImage(image, 0, 0, 1, 1);
  const [r, g, b] = pc.getImageData(0, 0, 1, 1).data;
  const tone = (k: number) => `rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`;
  c.fillStyle = tone(0.92);
  c.fillRect(0, 0, 256, 256);
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let ring = 20; ring < 640; ring += 5 + random() * 7) {
    c.strokeStyle = tone(0.62 + random() * 0.12);
    c.lineWidth = 1 + random() * 1.6;
    c.beginPath();
    c.arc(-90, 360, ring, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = tone(0.5);
  for (let i = 0; i < 500; i++) c.fillRect(random() * 256, random() * 256, 1, 1);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  return texture;
}

/**
 * The wood ramp's bands by theme. On Ink the room is near black, so the walnut's shaded planes are lifted: the
 * underside and the front stay apart from the dark wall and floor, and the top still reads brightest.
 */
const WOOD_BANDS = { paper: [50, 50, 120, 175, 255], ink: [80, 80, 160, 210, 255] } as const;
const ramps = new Map<keyof typeof WOOD_BANDS, DataTexture>();

/**
 * Hard bands for wood, one per plane under the frontal key light: underside, side, front, top. Three bands put the
 * front and the top in one tone; this ramp keeps four planes apart with no interpolation.
 */
export function woodRamp(theme: keyof typeof WOOD_BANDS = "paper") {
  let ramp = ramps.get(theme);
  if (!ramp) {
    const bands = WOOD_BANDS[theme];
    ramp = new DataTexture(new Uint8Array(bands), bands.length, 1, RedFormat);
    ramp.minFilter = NearestFilter;
    ramp.magFilter = NearestFilter;
    ramp.needsUpdate = true;
    ramps.set(theme, ramp);
  }
  return ramp;
}

/** The long-grain and end-grain materials for one treatment: toon bands, smooth Lambert light, or the bare texture unlit; all under the ink line. */
export function woodMaterials(long: Texture, end: Texture, treatment: Treatment, ink = false): [Material, Material] {
  if (treatment === "toon") {
    const gradientMap = woodRamp(ink ? "ink" : "paper");
    return [new MeshToonMaterial({ map: long, gradientMap }), new MeshToonMaterial({ map: end, gradientMap })];
  }
  if (treatment === "soft") return [new MeshLambertMaterial({ map: long }), new MeshLambertMaterial({ map: end })];
  return [new MeshBasicMaterial({ map: long }), new MeshBasicMaterial({ map: end })];
}
