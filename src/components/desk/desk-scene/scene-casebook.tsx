"use client";

import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  type CanvasTexture,
  DirectionalLight,
  FrontSide,
  type Group,
  LinearFilter,
  type Mesh,
  type OrthographicCamera,
  type PerspectiveCamera,
  Quaternion,
  Vector3,
} from "three";
import { useBookStage } from "@/components/casebook/book-stage-context";
import { type BookView, leafPages, paintedAround, spreadOf, TURN_MS, turnOf } from "@/components/casebook/book-model";
import {
  BOARD,
  BOOK,
  CasebookBook,
  drawCoverLabel,
  drawHeadband,
  leafGeometries,
  type PageTextures,
  PX_PER_M,
  poseLeaf,
  SIDES,
  SPINE_SEGMENTS,
  spineGeometry,
  unprinted,
  updateSpine,
} from "@/components/three/casebook-book";
import { paintPage } from "@/components/three/paint-page";
import type { Palette } from "@/components/three/palette";
import { hullGeometry, OUTLINE_PX, paperRamp } from "@/components/three/props";
import { textureOf } from "@/components/three/rasterise";
import { useShadowDirty } from "@/components/three/shadow-gate";
import { Zoom } from "@/components/three/zoom";
import { PAGE_PX } from "@/config/casebook";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { loadFace, readFaces } from "./sheet-art";

const TILT = (16 * Math.PI) / 180;
const RECTO_MIDDLE = SIDES.right.run + BOOK.flat / 2;
const VERSO_MIDDLE = -(SIDES.left.run + BOOK.flat / 2);
/** Where the book's x = 0 sits under its middle while shut: the closed book is centred on its own footprint. */
const CLOSED_MIDDLE = BOOK.hinge + BOARD.width / 2;
/** Where the book's x = 0 sits under the camera for a rest: the gutter on the desk; the page in frame at the easel. */
const centreOf = (view: BookView, stop: number) => (view === "desk" ? 0 : stop % 2 === 0 ? VERSO_MIDDLE : RECTO_MIDDLE);
/** How long after a spread settles its neighbours are painted: past the charts' draw-in. */
const PAINT_AFTER_MS = 900;
/** How far the printed surface lies above the page's block (`ribbon` in `casebook-book.tsx`): the DOM pages lie on the print. */
const PRINT_RAISE = 0.0002;

/**
 * The closed book, in metres from its middle: how far its spine and its fore edge reach across, its height and its
 * thickness (the back board's outer face is its foot).
 */
export const CLOSED_BOOK = { spine: CLOSED_MIDDLE, fore: BOARD.width / 2, height: BOARD.height, thickness: 2 * BOOK.hinge } as const;

/**
 * The pick-up, in ms on one clock (T235's timings): the book lifts `rise` metres, travels to the held pose and opens,
 * each phase eased and overlapping the next. Setting it down plays the same path back in `close` ms.
 */
const PICK_UP = { lift: [0, 300], travel: [220, 900], open: [820, 1520], end: 1520, close: 900, rise: 0.06 } as const;
/** The longest step the clock takes in one frame: a stalled frame (the route's commit) slows the motion rather than jumping it. */
const MAX_STEP_MS = 50;

/** Where the closed book lies or stands before it is picked up. */
export type BookRest = { position: Vector3; quaternion: Quaternion };

const X_AXIS = new Vector3(1, 0, 0);
const Y_AXIS = new Vector3(0, 1, 0);

/** The closed book lying cover up with its middle at `at` on a top, its head away from the player, turned `yaw`. */
export function lyingRest(at: readonly [number, number, number], yaw: number): BookRest {
  const quaternion = new Quaternion().setFromAxisAngle(X_AXIS, -Math.PI / 2).premultiply(new Quaternion().setFromAxisAngle(Y_AXIS, yaw));
  return { position: new Vector3(...at), quaternion };
}

/**
 * The closed book standing on the floor cover out, leaning back `lean` radians on its back board's foot edge, whose
 * middle rests at (`x`, `foot`), turned `yaw` about the vertical through it.
 */
export function standingRest(x: number, foot: number, lean: number, yaw: number): BookRest {
  const half = CLOSED_BOOK.height / 2;
  const turn = new Quaternion().setFromAxisAngle(Y_AXIS, yaw);
  return {
    position: new Vector3(0, half * Math.cos(lean), -half * Math.sin(lean)).applyQuaternion(turn).add(new Vector3(x, 0, foot)),
    quaternion: new Quaternion().setFromAxisAngle(X_AXIS, -lean).premultiply(turn),
  };
}

/** The middle of the closed book at its rest, for the hero's anchors. */
export function restMiddle(rest: BookRest, out: Vector3) {
  return out.set(0, 0, CLOSED_BOOK.thickness / 2).applyQuaternion(rest.quaternion).add(rest.position);
}

/** The cover's label, LUDWIG. CASEBOOK and the owner's name, drawn once its faces have loaded; null until then. */
export function useCoverLabel(palette: Palette, name: string) {
  const [label, setLabel] = useState<{ palette: Palette; texture: CanvasTexture } | null>(null);
  useEffect(() => {
    let live = true;
    const faces = readFaces();
    Promise.all([loadFace(300, 38, faces.display), loadFace(700, 112, faces.display)]).then(() => {
      const texture = drawCoverLabel(palette, faces, name);
      if (live) setLabel({ palette, texture });
      else texture.dispose();
    });
    return () => {
      live = false;
    };
  }, [palette, name]);
  useEffect(() => () => label?.texture.dispose(), [label]);
  return label?.palette === palette ? label.texture : null;
}

/** Keeps (or lets update again) the shadow maps of lights that nothing moving shades. */
const keepShadows = (lights: DirectionalLight[], keep: boolean) => lights.forEach((light) => (light.shadow.autoUpdate = !keep));

const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const phase = (t: number, [a, b]: readonly [number, number]) => clamp((t - a) / (b - a));

/** The pose that holds the open book square to the camera, tilted back a little, sized to the frame. */
function heldPose(camera: PerspectiveCamera, aspect: number, view: BookView, position: Vector3, quaternion: Quaternion) {
  const tan = Math.tan((camera.fov * Math.PI) / 360);
  const [halfW, margin] = view === "desk" ? [BOOK.hinge + BOARD.width, 0.88] : [BOOK.flat / 2 + 0.012, 0.98];
  const distance = Math.max(halfW / (tan * aspect * margin), BOARD.height / 2 / (tan * (view === "desk" ? 0.82 : 0.8)));
  quaternion.copy(camera.quaternion).multiply(new Quaternion().setFromAxisAngle(X_AXIS, -TILT));
  const forward = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  position.copy(camera.position).addScaledVector(forward, distance).sub(new Vector3(0, 0, SIDES.right.top).applyQuaternion(quaternion));
}

/** Paints the pages around a rest from their DOM, once the spread has settled and again when a page's DOM changes. */
function usePageTextures(palette: Palette) {
  const { pagesRef, keys, view, stop, restKey, turning, setPaintedFor } = useBookStage();
  const gl = useThree((state) => state.gl);
  const [textures, setTextures] = useState<Map<number, CanvasTexture>>(new Map());
  const kept = useRef(textures);
  /** Pages whose DOM changed since they were last painted, and what the kept paintings were made with. */
  const dirty = useRef(new Set<number>());
  const paintedWith = useRef("");

  const paint = useCallback(async () => {
    if (!view) return;
    /**
     * At the page's own CSS size at the device's ratio, read without mipmaps, as the browser rasters the DOM page and
     * warps it: of the sizes and filters measured, this print differs least from the DOM where the DOM takes over
     * (T250; mipmapped, or at the page's size on screen, it drew softer and lighter).
     */
    const pixels = Math.min(3, window.devicePixelRatio);
    const paper = palette.sheet.getStyle();
    const same = paintedWith.current === `${paper}:${pixels}`;
    paintedWith.current = `${paper}:${pixels}`;
    const made = new Map<number, CanvasTexture>();
    let painted = false;
    for (const index of paintedAround(view, stop, keys.length)) {
      const node = pagesRef.current[index];
      if (!node) continue;
      const known = kept.current.get(index);
      /** A page already painted, unchanged since, keeps its texture: repainting it would redraw the scene for nothing. */
      if (same && known && !dirty.current.has(index)) {
        made.set(index, known);
        continue;
      }
      dirty.current.delete(index);
      const canvas = await paintPage(node, {
        width: BOOK.length * PX_PER_M,
        height: PAGE_PX.height,
        offset: index % 2 === 1 ? BOOK.gutter * PX_PER_M : 0,
        scale: pixels,
        paper,
      });
      /**
       * A page repainted in the same palette is uploaded into its own texture, now, while the scene is still: its
       * materials keep their map, so nothing re-renders, and the next frame that shows it finds it on the GPU.
       */
      if (same && known) {
        known.image = canvas;
        known.needsUpdate = true;
        gl.initTexture(known);
        made.set(index, known);
        continue;
      }
      painted = true;
      const texture = textureOf(canvas);
      texture.generateMipmaps = false;
      texture.minFilter = LinearFilter;
      gl.initTexture(texture);
      made.set(index, texture);
    }
    kept.current.forEach((texture, index) => {
      if (made.get(index) !== texture) texture.dispose();
    });
    const dropped = [...kept.current.keys()].some((index) => !made.has(index));
    kept.current = made;
    if (painted || dropped) setTextures(made);
    setPaintedFor(restKey);
  }, [view, stop, restKey, keys.length, pagesRef, palette, gl, setPaintedFor]);

  useEffect(() => {
    if (turning || !view) return;
    let timer = 0;
    const later = () => {
      if (timer) return;
      timer = window.setTimeout(() => {
        timer = 0;
        void paint();
      }, PAINT_AFTER_MS);
    };
    later();
    const root = pagesRef.current.find(Boolean)?.parentElement;
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        /** A wrapper's own style is where the page lies, not what it shows (and `paintPage` itself sets it). */
        if (record.type === "attributes" && pagesRef.current.includes(record.target as HTMLElement)) continue;
        const index = pagesRef.current.findIndex((page) => page?.contains(record.target));
        if (index >= 0) dirty.current.add(index);
      }
      if (records.some((record) => record.type === "childList")) later();
    });
    if (root) observer.observe(root, { childList: true, subtree: true, attributes: true, characterData: true });
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [turning, view, paint, pagesRef]);

  useEffect(() => () => kept.current.forEach((texture) => texture.dispose()), []);
  return textures;
}

/** How far the book's own light reaches when it is off: nothing lies in so shallow a frustum, so it shades nothing. */
const UNLIT_FAR = 0.1001;

function reach(camera: OrthographicCamera, far: number) {
  camera.far = far;
  camera.updateProjectionMatrix();
}

/**
 * A light that only casts: the turning leaf's hard shadow on the pages under it. Its intensity is nil, so the book's
 * shading is the scene's key light's alone. It is lit only while the book is held open: closed on the desk or at the
 * easel it would throw the book's shadow onto the room's shadow catchers. It stays mounted, so the shaders never change
 * (`lit` only shortens its frustum to nothing).
 */
function BookShadowLight({ lit }: { lit: boolean }) {
  const light = useRef<DirectionalLight>(null);
  useEffect(() => {
    const node = light.current;
    if (!node) return;
    node.target.position.set(0, 0, 0);
    node.parent?.add(node.target);
  }, []);
  useFrame(() => {
    const camera = light.current?.shadow.camera;
    const far = lit ? 1 : UNLIT_FAR;
    if (camera && camera.far !== far) reach(camera, far);
  });
  return (
    <directionalLight
      ref={light}
      userData={{ book: true }}
      position={[-0.08, 0.16, 0.5]}
      intensity={0.0001}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-0.22}
      shadow-camera-right={0.22}
      shadow-camera-top={0.16}
      shadow-camera-bottom={-0.16}
      shadow-camera-near={0.1}
      shadow-camera-far={UNLIT_FAR}
      shadow-bias={-0.0004}
      shadow-normalBias={0.0005}
    />
  );
}

type Lift = "rest" | "opening" | "open" | "closing";

/**
 * The Casebook in the scene. On the Desk's URLs it is shut at its rest (on the desk, or standing by the easel's chest);
 * when the URL becomes `/casebook` it lifts, comes to the camera and opens, and when the URL returns it closes and is
 * set down, all on one clock that a URL change during a motion turns round from where it is. A direct visit finds it
 * open. Held open, it is T249's book: the spread, the turning leaf, and the quads the DOM pages are laid on. At rest
 * the pages are the DOM over the canvas and the printed surfaces are bare; while a leaf or the book moves, the pages
 * involved are textures painted from that DOM, painted on the Desk before the book is pressed.
 */
export function SceneCasebook({
  palette,
  view,
  shown,
  rest,
  label,
}: {
  palette: Palette;
  view: BookView;
  /** Whether the hero shows the canvas yet: the motion runs, and the pages are laid on the book, only once it does. */
  shown: boolean;
  rest: BookRest;
  label?: CanvasTexture;
}) {
  const stage = useBookStage();
  const { route, setView, setCanvas, setQuads, motionRef, wakeRef, settle, painted, pickUpRef, setLift, pickUp } = stage;
  const casebook = route === "casebook";
  const reduce = useReduceMotion();
  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const moved = useShadowDirty();
  const root = useRef<Group>(null);
  /** The scene's own shadow-casting lights: a turn moves nothing they shade, so their shadow maps are kept while it runs. */
  const sceneLights = useRef<DirectionalLight[]>([]);
  const slide = useRef<Group>(null);
  const front = useRef<Group>(null);
  const spineHull = useRef<Mesh>(null);
  const leaf = useMemo(() => leafGeometries(), []);
  const spine = useMemo(() => spineGeometry(), []);
  const spineEnds = useMemo(() => {
    const geometry = new BufferGeometry();
    const count = SPINE_SEGMENTS + 1;
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 2 * 3), 3));
    const index: number[] = [];
    for (let end = 0; end < 2; end++) for (let i = 0; i < SPINE_SEGMENTS; i++) index.push(end * count + i, end * count + i + 1);
    geometry.setIndex(index);
    return geometry;
  }, []);
  const headband = useMemo(() => drawHeadband(palette), [palette]);
  /**
   * The printed surfaces under the DOM pages at rest: bare paper in the painted pages' own paper colour, so the frame
   * the DOM takes over in shows the same paper the textures did (with them hidden, the block's creases showed through).
   */
  const blank = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 4;
    const c = canvas.getContext("2d")!;
    c.fillStyle = palette.sheet.getStyle();
    c.fillRect(0, 0, 4, 4);
    const texture = textureOf(canvas);
    gl.initTexture(texture);
    return texture;
  }, [palette, gl]);
  useEffect(() => () => [leaf.front, leaf.back, leaf.edge, spine, spineEnds, headband, blank].forEach((g) => g.dispose()), [leaf, spine, spineEnds, headband, blank]);

  /** The pick-up's clock: where it is (ms, 0 at rest, `PICK_UP.end` open in hand), which way it runs, and its last frame. */
  const clock = useRef({ t: casebook ? PICK_UP.end : 0, dir: 0, last: 0 });
  const lastRoute = useRef(route);
  const lastLift = useRef<Lift | null>(null);
  const [open, setOpen] = useState(casebook ? 1 : 0);
  const [zoom, setZoom] = useState(400);
  const [kind, setKind] = useState<"no" | "slide" | "leaf">("no");
  const [spread, setSpread] = useState(spreadOf(view, stage.stop));
  /**
   * Whether the leaf has been drawn once, so its material and shadow pass compile before the first turn: lying on the
   * recto, writing no colour or depth, on the frame the opening ends (a direct visit: once the pages are painted).
   */
  const warmed = useRef(false);
  const leafGroup = useRef<Group>(null);
  const textures = usePageTextures(palette);
  const lastAngle = useRef(-1);
  const hullZoom = useRef(0);
  const lastQuads = useRef("");
  const scratch = useMemo(() => ({ held: new Vector3(), heldQ: new Quaternion(), v: new Vector3(), forward: new Vector3() }), []);

  useEffect(() => {
    setView(view);
    setCanvas(gl.domElement);
    wakeRef.current = invalidate;
    invalidate();
    return () => {
      setView(null);
      setCanvas(null);
      setQuads(null);
      setLift(null);
      lastQuads.current = "";
      lastLift.current = null;
      wakeRef.current = () => {};
    };
  }, [view, gl, invalidate, setView, setCanvas, setQuads, setLift, wakeRef]);

  useEffect(() => {
    const book = pickUpRef.current;
    book.ready = shown;
    return () => {
      book.ready = false;
      book.moving = false;
    };
  }, [shown, pickUpRef]);

  /**
   * The URL decides where the book is going: to the camera, open, on `/casebook`, and back to its rest elsewhere. From
   * rest it is picked up only if its first spread is painted and the scene is shown; otherwise it is simply open.
   */
  useEffect(() => {
    if (lastRoute.current === route) return;
    lastRoute.current = route;
    const c = clock.current;
    c.last = performance.now();
    if (route === "casebook") {
      const atRest = c.t === 0 && c.dir === 0;
      if (reduce || !shown || (atRest && !painted)) Object.assign(c, { t: PICK_UP.end, dir: 0 });
      else c.dir = 1;
    } else if (reduce || !shown) Object.assign(c, { t: 0, dir: 0 });
    else c.dir = -1;
    invalidate();
  }, [route, reduce, shown, painted, invalidate]);

  useEffect(() => invalidate(), [textures, kind, shown, open, invalidate]);

  useEffect(() => {
    const found: DirectionalLight[] = [];
    scene.traverse((node) => {
      if (node instanceof DirectionalLight && node.castShadow && !node.userData.book) found.push(node);
    });
    sceneLights.current = found;
    return () => keepShadows(found, false);
  }, [scene]);

  /** The DOM pages lie on the spread: only once the book is open in hand, on the frame after its opening's last. */
  const placed = casebook && open === 1 && stage.quads !== null;
  const recto = textures.get(2 * (view === "desk" ? stage.stop : Math.floor(stage.stop / 2)) + 1);

  useFrame((state) => {
    const camera = state.camera as PerspectiveCamera;
    const node = root.current;
    if (!node || !front.current || !slide.current) return;
    const now = performance.now();
    const c = clock.current;
    if (c.dir !== 0) {
      const step = Math.min(now - c.last, MAX_STEP_MS) * (c.dir > 0 ? 1 : PICK_UP.end / PICK_UP.close);
      c.t = Math.min(PICK_UP.end, Math.max(0, c.t + c.dir * step));
      /** Only the end it heads for stops it: a first step of 0 ms (a frame in the same timer tick) leaves it where it started. */
      if (c.t === (c.dir > 0 ? PICK_UP.end : 0)) c.dir = 0;
      moved();
      invalidate();
    }
    c.last = now;
    pickUpRef.current.moving = c.dir !== 0;
    const lift: Lift = c.dir > 0 ? "opening" : c.dir < 0 ? "closing" : c.t === 0 ? "rest" : "open";
    if (lift !== lastLift.current) {
      lastLift.current = lift;
      setLift(lift);
    }

    heldPose(camera, state.size.width / state.size.height, view, scratch.held, scratch.heldQ);
    const raise = ease(phase(c.t, PICK_UP.lift));
    const travel = ease(phase(c.t, PICK_UP.travel));
    const opening = ease(phase(c.t, PICK_UP.open));
    node.position.copy(rest.position).addScaledVector(Y_AXIS, PICK_UP.rise * raise * (1 - travel)).lerp(scratch.held, travel);
    node.quaternion.copy(rest.quaternion).slerp(scratch.heldQ, travel);
    const inHand = casebook && c.t === PICK_UP.end && open === 1;

    const m = motionRef.current;
    const moving = inHand && m.from !== m.to;
    keepShadows(sceneLights.current, moving);
    if (moving && !m.dragging) m.q = reduce ? 1 : clamp((now - m.started) / TURN_MS);
    const k = m.dragging ? m.q : ease(m.q);
    const turn = moving ? turnOf(view, m.from, m.to) : null;
    const centre = moving ? lerp(centreOf(view, m.from), centreOf(view, m.to), k) : lerp(CLOSED_MIDDLE, centreOf(view, m.from), opening);
    const nextKind = turn ? turn.kind : "no";
    if (nextKind !== kind) setKind(nextKind);
    const warming = !warmed.current && inHand && !moving && kind === "no" && recto !== undefined;
    if (turn?.kind === "leaf") {
      if (turn.spread !== spread) setSpread(turn.spread);
      poseLeaf(leaf, lerp(turn.p[0], turn.p[1], k), m.bend, m.corner);
    } else if (warming) {
      poseLeaf(leaf, 0, 0, 0);
      warmed.current = true;
    }
    if (leafGroup.current) leafGroup.current.visible = kind === "leaf" || warming;
    if (moving && !m.dragging && m.q >= 1) {
      const to = m.to;
      m.from = to;
      m.q = 0;
      settle(to);
    }
    if (moving || warming) invalidate();

    const step = Math.round(opening * 12) / 12;
    if (step !== open) setOpen(step);
    const angle = Math.PI * (1 - opening);
    front.current.rotation.y = angle;
    slide.current.position.x = -centre;
    const depth = scratch.v.copy(node.position).sub(camera.position).dot(scratch.forward.set(0, 0, -1).applyQuaternion(camera.quaternion));
    const perMetre = state.size.height / (2 * depth * Math.tan((camera.fov * Math.PI) / 360));
    const stepped = 2 ** (Math.round(Math.log2(perMetre) * 12) / 12);
    if (stepped !== zoom) {
      setZoom(stepped);
      invalidate();
    }
    if (lastAngle.current !== angle || stepped !== hullZoom.current) {
      lastAngle.current = angle;
      hullZoom.current = stepped;
      updateSpine(spine, angle, spineEnds);
      const hull = spineHull.current;
      if (hull) {
        const next = hullGeometry(spine, OUTLINE_PX / stepped, undefined, hull.geometry);
        if (next !== hull.geometry) {
          hull.geometry.dispose();
          hull.geometry = next;
        }
      }
    }

    if (!casebook) {
      if (lastQuads.current) {
        lastQuads.current = "";
        setQuads(null);
      }
      return;
    }
    if (inHand && !moving && stepped === zoom && shown) {
      node.updateMatrixWorld(true);
      const project = (x: number, y: number, z: number) => {
        const point = scratch.v.set(x, y, z);
        node.localToWorld(point).project(camera);
        return [((point.x + 1) / 2) * state.size.width, ((1 - point.y) / 2) * state.size.height] as [number, number];
      };
      const h = BOOK.height / 2;
      const { left: l, right: r } = SIDES;
      const [cl, cr] = view === "desk" ? [0, 0] : [VERSO_MIDDLE, RECTO_MIDDLE];
      const quads = {
        right: [project(r.run - cr, h, r.top + PRINT_RAISE), project(r.run + BOOK.flat - cr, h, r.top + PRINT_RAISE), project(r.run + BOOK.flat - cr, -h, r.top + PRINT_RAISE), project(r.run - cr, -h, r.top + PRINT_RAISE)],
        left: [project(-l.edge - cl, h, l.top + PRINT_RAISE), project(-l.run - cl, h, l.top + PRINT_RAISE), project(-l.run - cl, -h, l.top + PRINT_RAISE), project(-l.edge - cl, -h, l.top + PRINT_RAISE)],
      };
      const key = JSON.stringify(quads);
      if (key !== lastQuads.current) {
        lastQuads.current = key;
        setQuads(quads);
      }
    }
  });

  const leafFaces = leafPages(spread);
  const at = view === "desk" ? stage.stop : Math.floor(stage.stop / 2);
  const statics: PageTextures =
    kind === "leaf"
      ? { left: textures.get(leafFaces.left), right: textures.get(leafFaces.right) }
      : kind === "no" && placed
        ? { left: blank, right: blank }
        : { left: textures.get(2 * at), right: textures.get(2 * at + 1) };
  /** Out of a turn the leaf is drawn only for its warm-up, writing no colour or depth, so it changes nothing seen. */
  const leafMaps = kind === "leaf" ? { front: textures.get(leafFaces.front), back: textures.get(leafFaces.back) } : { front: recto, back: undefined };
  const seen = kind === "leaf";

  return (
    <group
      ref={root}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        if (casebook) return;
        event.stopPropagation();
        if (event.delta > 6 || clock.current.dir !== 0 || clock.current.t !== 0) return;
        /** Straight to the pick-up, not through the link's click: a second click re-ran every click listener (T250). */
        pickUp();
      }}
    >
      <Zoom value={zoom}>
        <group ref={slide}>
          <CasebookBook
            palette={palette}
            label={label}
            headband={headband}
            open={open}
            front={front}
            spine={spine}
            spineEnds={spineEnds}
            spineHull={spineHull}
            pages={statics}
            cast
          />
          <group ref={leafGroup} visible={false}>
            <mesh geometry={leaf.front} castShadow>
              <meshToonMaterial map={leafMaps.front ?? unprinted()} gradientMap={paperRamp()} side={FrontSide} colorWrite={seen} depthWrite={seen} />
            </mesh>
            <mesh geometry={leaf.back} castShadow>
              <meshToonMaterial map={leafMaps.back ?? unprinted()} gradientMap={paperRamp()} side={BackSide} colorWrite={seen} depthWrite={seen} />
            </mesh>
            <lineSegments geometry={leaf.edge} visible={seen}>
              <lineBasicMaterial color={palette.line} />
            </lineSegments>
          </group>
          <BookShadowLight lit={casebook && open === 1} />
        </group>
      </Zoom>
    </group>
  );
}
