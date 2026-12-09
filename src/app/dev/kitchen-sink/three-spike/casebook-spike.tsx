"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  type CanvasTexture,
  FrontSide,
  type Group,
  type Mesh,
  type PerspectiveCamera,
  Quaternion,
  Vector3,
} from "three";
import { readFaces } from "@/components/desk/desk-scene/sheet-art";
import { CalendarPad } from "@/components/desk/desk-scene/desk-props";
import { DESK, MidCenturyDesk, PLANES } from "@/components/three/desk-model";
import { EASEL, EASEL_SHOT, Easel } from "@/components/three/easel";
import { FrontalCanvas, type Shot } from "@/components/three/frontal";
import { isInk, type Palette } from "@/components/three/palette";
import { hullGeometry, OUTLINE_PX, paperRamp, Pencil, Scaled } from "@/components/three/props";
import { textureOf } from "@/components/three/rasterise";
import { KeyLight, Room, useWood } from "@/components/three/room";
import { usePalette } from "@/components/three/use-palette";
import { Zoom } from "@/components/three/zoom";
import { useReduceMotion } from "@/utils/use-reduce-motion";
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
import { CASEBOOK_OWNER } from "./casebook-fixture";
import { PAGE_PX } from "@/config/casebook";
import { PAGES, type PageKey } from "./casebook-pages";
import { Choice } from "./desk-study";
import { paintPage } from "@/components/three/paint-page";

const TOP = PLANES.topY;
const HALF = DESK.top.width / 2;
const DESK_SHOT: Shot = {
  pitch: 40,
  lens: 50,
  box: { min: [-HALF, 0, -DESK.top.depth / 2], max: [HALF, DESK.height + 0.17, DESK.top.depth / 2 + 0.03] },
  margin: 0.86,
};

type View = "desk" | "easel";
type Quad = [number, number][];
/** Where a stop's two pages lie on screen. */
type Spread = { left: Quad; right: Quad };

/** Where the book's x = 0 sits relative to the closed book's middle, so the closed book is centred on its own footprint. */
const CLOSED_MIDDLE = BOOK.hinge + BOARD.width / 2;
const RECTO_MIDDLE = SIDES.right.run + BOOK.flat / 2;
const VERSO_MIDDLE = -(SIDES.left.run + BOOK.flat / 2);

/** A stop the book rests at: the leaf's turn (0 on the recto, 1 on the verso) and which book-space x is centred. */
type Stop = { p: number; centre: number; pages: [number, number] };
const STOPS: Record<View, Stop[]> = {
  desk: [
    { p: 0, centre: 0, pages: [0, 1] },
    { p: 1, centre: 0, pages: [2, 3] },
  ],
  easel: [
    { p: 0, centre: VERSO_MIDDLE, pages: [0, 1] },
    { p: 0, centre: RECTO_MIDDLE, pages: [0, 1] },
    { p: 1, centre: VERSO_MIDDLE, pages: [2, 3] },
    { p: 1, centre: RECTO_MIDDLE, pages: [2, 3] },
  ],
};
/** Where the book opens: the first spread on the desk; on the easel the recto, which the cover uncovers in place. */
const OPENS_AT: Record<View, number> = { desk: 0, easel: 1 };
/** Which page a stop shows first, for deep links. */
const stopOf = (view: View, key: PageKey) => {
  const page = PAGES.findIndex((entry) => entry.key === key);
  return view === "desk" ? Math.floor(page / 2) : page;
};

const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const TILT = (16 * Math.PI) / 180;
const TURN_MS = 620;
const OPEN = { lift: [0, 300], travel: [220, 900], open: [820, 1520] } as const;
/** Moments of the pick-up to freeze on for stills: in the lift, mid-travel, held shut, and a quarter and half open. */
const SCRUB = { off: null, lift: 150, travel: 560, closed: 820, quarter: 1010, half: 1170 } as const;
const phase = (t: number, [a, b]: readonly [number, number]) => clamp((t - a) / (b - a));

/** The pose that holds the open book square to the camera, tilted back a little, sized to the frame. */
function heldPose(camera: PerspectiveCamera, aspect: number, view: View, position: Vector3, quaternion: Quaternion) {
  const tan = Math.tan((camera.fov * Math.PI) / 360);
  const [halfW, margin] = view === "desk" ? [BOOK.hinge + BOARD.width, 0.9] : [BOOK.flat / 2 + 0.012, 0.98];
  const distance = Math.max(halfW / (tan * aspect * margin), BOARD.height / 2 / (tan * (view === "desk" ? 0.9 : 0.8)));
  quaternion.copy(camera.quaternion).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -TILT));
  const forward = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  position.copy(camera.position).addScaledVector(forward, distance).sub(new Vector3(0, 0, SIDES.right.top).applyQuaternion(quaternion));
}

/** Where the closed book rests before it is picked up: on the desk where today's Casebook lies, or against the easel's leg. */
function restPose(view: View, position: Vector3, quaternion: Quaternion) {
  if (view === "desk") {
    quaternion.setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2).premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.04));
    position.set(-0.53, TOP, -0.11);
    return;
  }
  const lean = 0.13;
  quaternion.setFromAxisAngle(new Vector3(1, 0, 0), -lean);
  position.set(0.33, (BOARD.height / 2) * Math.cos(lean), EASEL.foot.z + 0.026 - (BOARD.height / 2) * Math.sin(lean));
}

export type Motion = {
  from: number;
  to: number;
  q: number;
  started: number;
  dragging: boolean;
  bend: number;
  corner: number;
};

/** Moves a turn on by the clock (or to the progress a still pins it at), unless a finger holds it. */
function advance(m: Motion, reduce: boolean) {
  if (m.from !== m.to && !m.dragging) {
    const pinned = (window as { __casebookTurnAt?: number }).__casebookTurnAt;
    m.q = pinned ?? (reduce ? 1 : clamp((performance.now() - m.started) / TURN_MS));
  }
  return m;
}

/** Ends a finished turn at its destination and returns it. */
function settle(m: Motion) {
  m.from = m.to;
  m.q = 0;
  return m.to;
}

type HandOff = { held: string; backdrop: string; at: number };

/**
 * The book's controller in either canvas. On the desk it rests, is pressed, lifts, travels to the held pose and opens,
 * then hands over its last frame and the desk behind it. Held, it poses the spread and the turning leaf from `motion`
 * and publishes where the two DOM pages lie on screen once it is at rest.
 */
function BookRig({
  palette,
  view,
  mode,
  art,
  pages,
  motion,
  stop,
  onHandOff,
  onQuads,
  onFirstFrame,
  onSettle,
  onAnchor,
  reduce,
  hold,
  placed,
}: {
  palette: Palette;
  view: View;
  mode: "rest" | "held";
  art: { label: CanvasTexture; headband: CanvasTexture };
  pages: Map<number, CanvasTexture>;
  motion: React.RefObject<Motion>;
  stop: number;
  onHandOff: (handOff: HandOff) => void;
  onQuads: (quads: Spread[]) => void;
  onFirstFrame: (frame: string) => void;
  onSettle: (stop: number) => void;
  onAnchor: (at: string) => void;
  reduce: boolean;
  hold: number | null;
  placed: boolean;
}) {
  const root = useRef<Group>(null);
  const slide = useRef<Group>(null);
  const front = useRef<Group>(null);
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
  useEffect(() => () => [leaf.front, leaf.back, leaf.edge, spine, spineEnds].forEach((g) => g.dispose()), [leaf, spine, spineEnds]);

  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    pages.forEach((texture) => gl.initTexture(texture));
  }, [pages, gl]);
  const [opening, setOpening] = useState<number | null>(null);
  const [open, setOpen] = useState(mode === "held" ? 1 : 0);
  const [turning, setTurning] = useState<"no" | "slide" | "leaf">("no");
  const [zoom, setZoom] = useState(400);
  const first = useRef(true);
  const spineHull = useRef<Mesh>(null);
  const lastAngle = useRef(-1);
  const hullZoom = useRef(0);
  const done = useRef(false);
  const lastQuads = useRef("");
  const lastAnchor = useRef("");
  const scratch = useMemo(() => ({ rest: new Vector3(), restQ: new Quaternion(), held: new Vector3(), heldQ: new Quaternion(), v: new Vector3() }), []);

  useEffect(() => {
    const press = () => {
      if (mode !== "rest" || opening !== null) return;
      setOpening(performance.now());
      invalidate();
    };
    window.addEventListener("casebook-press", press);
    return () => window.removeEventListener("casebook-press", press);
  }, [mode, opening, invalidate]);

  useFrame((state) => {
    Object.assign(window, { __casebookFrame: `${state.gl.info.render.triangles},${state.gl.info.render.calls}` });
    const camera = state.camera as PerspectiveCamera;
    const node = root.current;
    if (!node || !front.current || !slide.current) return;
    const aspect = state.size.width / state.size.height;
    restPose(view, scratch.rest, scratch.restQ);
    heldPose(camera, aspect, view, scratch.held, scratch.heldQ);
    const stops = STOPS[view];

    let angle = Math.PI;
    let centre = CLOSED_MIDDLE;
    if (mode === "rest") {
      const t = hold !== null ? hold : opening === null ? 0 : performance.now() - opening;
      const lift = ease(phase(t, OPEN.lift));
      const travel = ease(phase(t, OPEN.travel));
      const turn = ease(phase(t, OPEN.open));
      const up = scratch.v.set(0, 0.06 * lift * (1 - travel), 0);
      node.position.copy(scratch.rest).add(up).lerp(scratch.held, travel);
      node.quaternion.copy(scratch.restQ).slerp(scratch.heldQ, travel);
      angle = Math.PI * (1 - turn);
      centre = lerp(CLOSED_MIDDLE, stops[stop].centre, turn);
      if ((opening !== null || hold !== null) && Math.round(turn * 12) / 12 !== open) setOpen(Math.round(turn * 12) / 12);
      if (opening !== null && !done.current) invalidate();
    } else {
      node.position.copy(scratch.held);
      node.quaternion.copy(scratch.heldQ);
      angle = 0;
      const m = advance(motion.current, reduce);
      const k = m.dragging ? m.q : ease(m.q);
      const [a, b] = [stops[m.from], stops[m.to]];
      const p = lerp(a.p, b.p, k);
      centre = lerp(a.centre, b.centre, k);
      const moving = m.from !== m.to;
      if (moving && a.p !== b.p) poseLeaf(leaf, p, m.bend, m.corner);
      const kind = !moving ? "no" : a.p !== b.p ? "leaf" : "slide";
      if (kind !== turning) setTurning(kind);
      if (moving && !m.dragging && m.q >= 1) onSettle(settle(m));
      if (moving) invalidate();
    }
    front.current.rotation.y = angle;
    slide.current.position.x = -centre;
    const depth = scratch.v.copy(node.position).sub(camera.position).dot(new Vector3(0, 0, -1).applyQuaternion(camera.quaternion));
    const perMetre = state.size.height / (2 * depth * Math.tan((camera.fov * Math.PI) / 360));
    const stepped = 2 ** (Math.round(Math.log2(perMetre) * 12) / 12);
    if (stepped !== zoom) {
      setZoom(stepped);
      invalidate();
    }
    if (angle !== lastAngle.current || stepped !== hullZoom.current) {
      lastAngle.current = angle;
      hullZoom.current = stepped;
      updateSpine(spine, angle, spineEnds);
      const hull = spineHull.current;
      if (hull) {
        hull.geometry.dispose();
        hull.geometry = hullGeometry(spine, OUTLINE_PX / stepped);
      }
    }

    if (mode === "rest" && opening === null && hold === null) {
      node.updateMatrixWorld(true);
      const at = scratch.v.set(0, 0, 2 * BOOK.hinge);
      node.localToWorld(at).project(camera);
      const anchor = `${Math.round(((at.x + 1) / 2) * state.size.width)},${Math.round(((1 - at.y) / 2) * state.size.height)}`;
      if (anchor !== lastAnchor.current) {
        lastAnchor.current = anchor;
        onAnchor(anchor);
      }
    }

    if (mode === "rest" && opening !== null && performance.now() - opening >= OPEN.open[1] && !done.current && stepped === zoom && open === 1) {
      done.current = true;
      const { gl, scene } = state;
      node.updateMatrixWorld(true);
      gl.render(scene, camera);
      const held = gl.domElement.toDataURL("image/png");
      node.visible = false;
      gl.render(scene, camera);
      const backdrop = gl.domElement.toDataURL("image/png");
      node.visible = true;
      onHandOff({ held, backdrop, at: performance.now() });
    }

    if (mode === "held") {
      const m = motion.current;
      if (m.from === m.to && !first.current) {
        node.updateMatrixWorld(true);
        const project = (x: number, y: number, z: number) => {
          const point = scratch.v.set(x, y, z);
          node.localToWorld(point).project(camera);
          return [((point.x + 1) / 2) * state.size.width, ((1 - point.y) / 2) * state.size.height] as [number, number];
        };
        const h = BOOK.height / 2;
        const r = SIDES.right;
        const l = SIDES.left;
        const quads = stops.map(({ centre: c }) => ({
          right: [project(r.run - c, h, r.top), project(r.run + BOOK.flat - c, h, r.top), project(r.run + BOOK.flat - c, -h, r.top), project(r.run - c, -h, r.top)],
          left: [project(-l.edge - c, h, l.top), project(-l.run - c, h, l.top), project(-l.run - c, -h, l.top), project(-l.edge - c, -h, l.top)],
        }));
        const key = JSON.stringify(quads);
        if (key !== lastQuads.current) {
          lastQuads.current = key;
          onQuads(quads);
        }
      }
      if (first.current && stepped === zoom) {
        first.current = false;
        node.updateMatrixWorld(true);
        state.gl.render(state.scene, camera);
        onFirstFrame(state.gl.domElement.toDataURL("image/png"));
        invalidate();
      }
    }
  });

  const stops = STOPS[view];
  const leafPages = { front: pages.get(1), back: pages.get(2) };
  const [left, right] = stops[stop].pages;
  const statics: PageTextures =
    mode === "rest"
      ? { left: pages.get(0), right: pages.get(1) }
      : turning === "leaf"
        ? { left: pages.get(0), right: pages.get(3) }
        : turning === "no" && placed
          ? {}
          : { left: pages.get(left), right: pages.get(right) };
  const leafOn = turning === "leaf";

  return (
    <group
      ref={root}
      onClick={(event) => {
        if (mode !== "rest" || opening !== null) return;
        event.stopPropagation();
        if (event.delta > 6) return;
        setOpening(performance.now());
        invalidate();
      }}
    >
      <Zoom value={zoom}>
        <group ref={slide}>
          <CasebookBook
            palette={palette}
            label={art.label}
            headband={art.headband}
            open={open}
            front={front}
            spine={spine}
            spineEnds={spineEnds}
            spineHull={spineHull}
            pages={statics}
            cast
          />
          <group visible={leafOn}>
            <mesh geometry={leaf.front} castShadow>
              <meshToonMaterial map={leafPages.front ?? unprinted()} gradientMap={paperRamp()} side={FrontSide} />
            </mesh>
            <mesh geometry={leaf.back} castShadow>
              <meshToonMaterial map={leafPages.back ?? unprinted()} gradientMap={paperRamp()} side={BackSide} />
            </mesh>
            <lineSegments geometry={leaf.edge}>
              <lineBasicMaterial color={palette.line} />
            </lineSegments>
          </group>
          <BookShadowLight />
        </group>
      </Zoom>
    </group>
  );
}

/**
 * A light that only casts: the turning leaf's hard shadow on the pages under it. Its intensity is nil, so the book's
 * shading is the key light's alone and identical to the Desk's frame at the hand-off.
 */
function BookShadowLight() {
  const light = useRef<import("three").DirectionalLight>(null);
  useEffect(() => {
    const node = light.current;
    if (!node) return;
    node.target.position.set(0, 0, 0);
    node.parent?.add(node.target);
  }, []);
  return (
    <directionalLight
      ref={light}
      position={[-0.08, 0.16, 0.5]}
      intensity={0.0001}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-0.22}
      shadow-camera-right={0.22}
      shadow-camera-top={0.16}
      shadow-camera-bottom={-0.16}
      shadow-camera-near={0.1}
      shadow-camera-far={1}
      shadow-bias={-0.0004}
      shadow-normalBias={0.0005}
    />
  );
}

/** The desk the book is picked up from: the modelled desk with the pad and the pencil, nothing that needs a session. */
function DeskMock({ palette }: { palette: Palette }) {
  const wood = useWood("walnut", "toon", isInk(palette));
  if (!wood) return null;
  return (
    <>
      <MidCenturyDesk palette={palette} wood={wood} open={null} />
      <CalendarPad palette={palette} position={[-0.53, TOP, 0.2]} />
      <Scaled by={(0.297 / 2.4) * 0.95} position={[0.44, TOP, 0.09]}>
        <Pencil palette={palette} position={[0, 0, 0]} />
      </Scaled>
    </>
  );
}

function EaselMock({ palette }: { palette: Palette }) {
  const wood = useWood("walnut", "toon", isInk(palette));
  if (!wood) return null;
  return <Easel palette={palette} wood={wood} />;
}

/** The homography from the page's CSS box to the quad it lies on in the frame, as a CSS `matrix3d`. */
function matrixFor(quad: Quad) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  const [dx1, dx2, dy1, dy2] = [x1 - x2, x3 - x2, y1 - y2, y3 - y2];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  const [w, H] = [PAGE_PX.width, PAGE_PX.height];
  const a = (x1 - x0 + g * x1) / w;
  const b = (x3 - x0 + h * x3) / H;
  const d = (y1 - y0 + g * y1) / w;
  const e = (y3 - y0 + h * y3) / H;
  return `matrix3d(${a},${d},0,${g / w},${b},${e},0,${h / H},0,0,1,0,${x0},${y0},0,1)`;
}

/** Compares two frames: the mean difference per channel (0 to 255) and the share of pixels off by more than 24. */
async function compareFrames(held: string, backdrop: string, book: string) {
  const load = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = src;
    });
  const [a, b, c] = await Promise.all([load(held), load(backdrop), load(book)]);
  const draw = (...images: HTMLImageElement[]) => {
    const canvas = document.createElement("canvas");
    canvas.width = a.width;
    canvas.height = a.height;
    const context = canvas.getContext("2d")!;
    for (const image of images) context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, a.width, a.height).data;
  };
  const [x, y] = [draw(a), draw(b, c)];
  let [sum, off] = [0, 0];
  for (let i = 0; i < x.length; i += 4) {
    const delta = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2]));
    sum += delta;
    if (delta > 24) off++;
  }
  const pixels = x.length / 4;
  return `${(sum / pixels).toFixed(2)},${((off / pixels) * 100).toFixed(2)}%`;
}

/**
 * T235's prototype: the Casebook picked up off a desk mock (or from the easel's foot in portrait), opened, and handed
 * over to a second canvas as `/casebook` would take it; then its pages turned by pointer, touch and keyboard. The pages
 * are real DOM laid over the spread (selectable, in the accessibility tree); while a leaf moves they are drawn into
 * textures from that same DOM.
 */
export function CasebookSpike() {
  const palette = usePalette();
  const reduce = useReduceMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLElement | null)[]>([]);
  const [stage, setStage] = useState(false);
  const [hold, setHold] = useState<keyof typeof SCRUB>("off");
  const [orientation, setOrientation] = useState<"auto" | View>("auto");
  const [aspect, setAspect] = useState(1.6);
  const view: View = orientation === "auto" ? (aspect < 1 ? "easel" : "desk") : orientation;
  const [phaseName, setPhase] = useState<"rest" | "held">("rest");
  const [handOff, setHandOff] = useState<HandOff | null>(null);
  const [cover, setCover] = useState<string | null>(null);
  const [gap, setGap] = useState("");
  const [diff, setDiff] = useState("");
  const [anchor, setAnchor] = useState("");
  const [quads, setQuads] = useState<Spread[] | null>(null);
  const [stop, setStop] = useState(0);
  const [art, setArt] = useState<{ label: CanvasTexture; headband: CanvasTexture } | null>(null);
  const [pages, setPages] = useState<Map<number, CanvasTexture>>(new Map());
  const [paintMs, setPaintMs] = useState("");
  const [key, setKey] = useState(0);
  const [turning, setTurning] = useState(false);
  const printed = useMemo(() => PAGES.map(({ key, Component }) => ({ key, element: <Component /> })), []);
  const motion = useRef<Motion>({ from: 0, to: 0, q: 0, started: 0, dragging: false, bend: 0, corner: 0 });

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setAspect(node.clientWidth / Math.max(1, node.clientHeight)));
    observer.observe(node);
    return () => observer.disconnect();
  }, [stage]);

  useEffect(() => {
    if (!palette) return;
    let live = true;
    const faces = readFaces();
    document.fonts.load(`700 40px ${faces.display}`).finally(() => {
      if (!live) return;
      setArt({ label: drawCoverLabel(palette, faces, CASEBOOK_OWNER), headband: drawHeadband(palette) });
    });
    return () => {
      live = false;
    };
  }, [palette]);
  useEffect(() => () => {
    art?.label.dispose();
    art?.headband.dispose();
  }, [art]);

  const restart = useCallback(
    (next: "rest" | "held", at?: number) => {
      setPhase(next);
      setHandOff(null);
      setCover(null);
      setGap("");
      setDiff("");
      setQuads(null);
      const start = at ?? OPENS_AT[view];
      motion.current = { from: start, to: start, q: 0, started: 0, dragging: false, bend: 0, corner: 0 };
      setStop(start);
      setTurning(false);
      setKey((k) => k + 1);
    },
    [view],
  );

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const hash = location.hash.slice(1) as PageKey;
      if (PAGES.some((page) => page.key === hash)) restart("held", stopOf(view, hash));
      else restart("rest");
    });
    return () => cancelAnimationFrame(frame);
  }, [view, restart]);

  const scale = quads ? Math.hypot(quads[0].right[3][0] - quads[0].right[0][0], quads[0].right[3][1] - quads[0].right[0][1]) / PAGE_PX.height : 1;
  const paintAll = useCallback(async () => {
    if (!palette) return;
    const started = performance.now();
    const made = new Map<number, CanvasTexture>();
    const pixels = Math.min(3, Math.max(1, scale * window.devicePixelRatio));
    for (const [index, node] of pageRefs.current.entries()) {
      if (!node) continue;
      const recto = index % 2 === 1;
      const canvas = await paintPage(node, {
        width: BOOK.length * PX_PER_M,
        height: PAGE_PX.height,
        offset: recto ? BOOK.gutter * PX_PER_M : 0,
        scale: pixels,
        paper: palette.sheet.getStyle(),
      });
      made.set(index, textureOf(canvas));
    }
    setPaintMs(`${Math.round(performance.now() - started)}ms@${pixels.toFixed(2)}x`);
    setPages((old) => {
      old.forEach((texture) => texture.dispose());
      return made;
    });
  }, [palette, scale]);

  useEffect(() => {
    if (phaseName === "held" && !quads) return;
    const timer = window.setTimeout(() => void paintAll(), phaseName === "rest" ? 300 : 900);
    return () => window.clearTimeout(timer);
  }, [phaseName, quads, paintAll]);

  const go = useCallback(
    (to: number) => {
      const stops = STOPS[view];
      const m = motion.current;
      if (m.from !== m.to || to < 0 || to >= stops.length || to === m.from || pages.size < 4) return;
      m.to = to;
      m.q = 0;
      m.started = performance.now();
      m.bend = to > m.from ? -0.55 : 0.55;
      m.corner = 0.25;
      setTurning(true);
      window.dispatchEvent(new Event("casebook-wake"));
    },
    [view, pages],
  );

  const onSettle = useCallback(
    (to: number) => {
      setStop(to);
      setTurning(false);
      const page = PAGES[STOPS[view][to].pages[view === "desk" ? 1 : STOPS[view][to].centre > 0 ? 1 : 0]];
      history.replaceState(null, "", `#${page.key}`);
    },
    [view],
  );

  const onHandOff = useCallback((next: HandOff) => {
    setHandOff(next);
    setCover(next.held);
    setPhase("held");
  }, []);

  const onFirstFrame = useCallback(
    (frame: string) => {
      const at = performance.now();
      if (handOff) {
        setGap(`${Math.round(at - handOff.at)}`);
        void compareFrames(handOff.held, handOff.backdrop, frame).then(setDiff);
        Object.assign(window, { __casebookFrames: { held: handOff.held, backdrop: handOff.backdrop, book: frame } });
      }
      window.requestAnimationFrame(() => setCover(null));
    },
    [handOff],
  );

  const drag = useRef<{ x: number; y: number; width: number; forward: boolean | null; id: number } | null>(null);
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (phaseName !== "held" || !quads) return;
    const box = stageRef.current!.getBoundingClientRect();
    const x = event.clientX - box.left;
    const width = Math.abs(quads[0].right[1][0] - quads[0].right[0][0]);
    const onText = (event.target as HTMLElement).closest("[data-book-page]");
    const edge = x > box.width * 0.86 || x < box.width * 0.14;
    if (event.pointerType === "mouse" && onText && !edge) return;
    drag.current = { x: event.clientX, y: event.clientY, width, forward: null, id: event.pointerId };
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.x;
    const m = motion.current;
    if (d.forward === null) {
      if (Math.abs(dx) < 8) return;
      const to = m.from + (dx < 0 ? 1 : -1);
      if (to < 0 || to >= STOPS[view].length || pages.size < 4) {
        drag.current = null;
        return;
      }
      d.forward = dx < 0;
      m.to = to;
      m.dragging = true;
      setTurning(true);
      m.bend = d.forward ? -0.55 : 0.55;
      const box = stageRef.current!.getBoundingClientRect();
      m.corner = ((event.clientY - box.top) / box.height - 0.5) * -0.8;
      stageRef.current?.setPointerCapture(event.pointerId);
    }
    m.q = clamp((d.forward ? -dx : dx) / (d.width * 1.3));
    window.dispatchEvent(new Event("casebook-wake"));
  };
  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !quads) return;
    const m = motion.current;
    if (d.forward === null) {
      const box = stageRef.current!.getBoundingClientRect();
      const x = event.clientX - box.left;
      const onText = (event.target as HTMLElement).closest("a, button, svg[tabindex]");
      if (onText) return;
      if (x > box.width / 2) go(m.from + 1);
      else go(m.from - 1);
      return;
    }
    m.dragging = false;
    if (m.q < 0.4) {
      const [from, to] = [m.to, m.from];
      m.from = from;
      m.to = to;
      m.q = 1 - m.q;
      m.bend = -m.bend;
    }
    m.started = performance.now() - m.q * TURN_MS;
    window.dispatchEvent(new Event("casebook-wake"));
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (phaseName === "rest" && event.key === "Enter") {
      window.dispatchEvent(new Event("casebook-press"));
      return;
    }
    const step = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[event.key];
    if (!step || phaseName !== "held") return;
    event.preventDefault();
    go(motion.current.from + step);
  };

  const shot = view === "desk" ? DESK_SHOT : EASEL_SHOT;
  const visiblePages = STOPS[view][stop].pages;
  const pageStyle = (index: number): CSSProperties => {
    const side = visiblePages.indexOf(index);
    const home = view === "desk" ? Math.floor(index / 2) : index;
    const spread = quads?.[home];
    const quad = spread ? (index % 2 === 0 ? spread.left : spread.right) : null;
    const shown = (view === "desk" ? side >= 0 : index === stop) && Boolean(quad);
    return {
      position: "absolute",
      left: 0,
      top: 0,
      transformOrigin: "0 0",
      transform: quad ? matrixFor(quad) : "translate(-200vw, 0)",
      opacity: shown && !turning ? 1 : 0,
      pointerEvents: shown && !turning ? "auto" : "none",
    };
  };

  return (
    <div className="flex flex-col gap-2" data-dev="casebook-book">
      <div data-controls className={stage ? "fixed left-2 top-2 z-[62] flex max-w-[calc(100vw-1rem)] flex-wrap gap-2 bg-card p-1" : "flex flex-wrap gap-x-4 gap-y-2"}>
        <Choice label="view" options={["auto", "desk", "easel"] as const} value={orientation} onChange={setOrientation} />
        <Choice label="scrub" options={Object.keys(SCRUB) as (keyof typeof SCRUB)[]} value={hold} onChange={setHold} />
        <button type="button" data-action="reset" className="border-2 border-border px-1.5 py-0.5 text-xs" onClick={() => restart("rest")}>
          Put it back
        </button>
        <button type="button" data-action="direct" className="border-2 border-border px-1.5 py-0.5 text-xs" onClick={() => restart("held")}>
          Direct visit
        </button>
        <button type="button" className="border-2 border-border px-1.5 py-0.5 text-xs" onClick={() => setStage((s) => !s)}>
          {stage ? "Exit stage" : "Stage"}
        </button>
        <span className="text-xs">
          {paintMs && `painted ${paintMs}`} {gap && `· hand-off ${gap} ms`} {diff && `· diff ${diff}`}
        </span>
      </div>
      <div
        ref={stageRef}
        data-casebook-stage={stage}
        data-view={view}
        data-phase={phaseName}
        data-stop={stop}
        data-turning={turning}
        data-anchor={anchor}
        data-pages-ready={pages.size === 4}
        data-handoff-gap={gap}
        data-handoff-diff={diff}
        data-paint={paintMs}
        tabIndex={0}
        role="region"
        aria-label={phaseName === "rest" ? "The Casebook on the desk. Press Enter to open it." : "The Casebook. The arrow keys and Page Up and Page Down turn the pages."}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null;
        }}
        style={{
          touchAction: "pan-y",
          backgroundImage: phaseName === "held" && handOff ? `url(${handOff.backdrop})` : undefined,
          backgroundSize: "100% 100%",
        }}
        className={
          stage
            ? "fixed inset-0 z-[60] overflow-hidden bg-card outline-none"
            : "relative aspect-[16/10] w-full overflow-hidden border-2 border-border bg-card outline-none focus-visible:outline-3 focus-visible:outline-ring"
        }
      >
        {palette && art && (
          <FrontalCanvas key={`${phaseName}-${key}-${view}`} shot={shot} duration={0} label="The Casebook">
            <Wake />
            <KeyLight />
            {(phaseName === "rest" || !handOff) && <Room palette={palette} wall={view === "desk" ? -0.62 : -0.75} />}
            {phaseName === "rest" && (view === "desk" ? <DeskMock palette={palette} /> : <EaselMock palette={palette} />)}
            <BookRig
              palette={palette}
              view={view}
              mode={phaseName}
              art={art}
              pages={pages}
              motion={motion}
              stop={stop}
              onHandOff={onHandOff}
              onQuads={setQuads}
              onFirstFrame={onFirstFrame}
              onSettle={onSettle}
              onAnchor={setAnchor}
              reduce={reduce}
              hold={SCRUB[hold]}
              placed={Boolean(quads)}
            />
          </FrontalCanvas>
        )}
        {cover && <div data-held-frame aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[length:100%_100%]" style={{ backgroundImage: `url(${cover})` }} />}
        <div className="pointer-events-none absolute inset-0 [&_[data-book-page]]:select-text" data-pages>
          {printed.map(({ key: pageKey, element }, index) => (
            <div
              key={pageKey}
              ref={(node) => {
                pageRefs.current[index] = node;
              }}
              style={pageStyle(index)}
            >
              {element}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Lets DOM input wake the demand loop: pointer and key handlers live outside the canvas. */
function Wake() {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const wake = () => invalidate();
    window.addEventListener("casebook-wake", wake);
    return () => window.removeEventListener("casebook-wake", wake);
  }, [invalidate]);
  return null;
}
