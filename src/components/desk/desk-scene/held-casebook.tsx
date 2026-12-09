"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  type CanvasTexture,
  DirectionalLight,
  FrontSide,
  type Group,
  type Mesh,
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
import { Zoom } from "@/components/three/zoom";
import { PAGE_PX } from "@/config/casebook";
import { useReduceMotion } from "@/utils/use-reduce-motion";

const TILT = (16 * Math.PI) / 180;
const RECTO_MIDDLE = SIDES.right.run + BOOK.flat / 2;
const VERSO_MIDDLE = -(SIDES.left.run + BOOK.flat / 2);
/** Where the book's x = 0 sits under the camera for a rest: the gutter on the desk; the page in frame at the easel. */
const centreOf = (view: BookView, stop: number) => (view === "desk" ? 0 : stop % 2 === 0 ? VERSO_MIDDLE : RECTO_MIDDLE);
/** How long after a spread settles its neighbours are painted: past the charts' draw-in. */
const PAINT_AFTER_MS = 900;

/** Keeps (or lets update again) the shadow maps of lights that nothing moving shades. */
const keepShadows = (lights: DirectionalLight[], keep: boolean) => lights.forEach((light) => (light.shadow.autoUpdate = !keep));

const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The pose that holds the open book square to the camera, tilted back a little, sized to the frame. */
function heldPose(camera: PerspectiveCamera, aspect: number, view: BookView, position: Vector3, quaternion: Quaternion) {
  const tan = Math.tan((camera.fov * Math.PI) / 360);
  const [halfW, margin] = view === "desk" ? [BOOK.hinge + BOARD.width, 0.88] : [BOOK.flat / 2 + 0.012, 0.98];
  const distance = Math.max(halfW / (tan * aspect * margin), BOARD.height / 2 / (tan * (view === "desk" ? 0.82 : 0.8)));
  quaternion.copy(camera.quaternion).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -TILT));
  const forward = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  position.copy(camera.position).addScaledVector(forward, distance).sub(new Vector3(0, 0, SIDES.right.top).applyQuaternion(quaternion));
}

/** Paints the pages around a rest from their DOM, once the spread has settled and again when a page's DOM changes. */
function usePageTextures(palette: Palette, scale: number) {
  const { pagesRef, keys, view, stop, restKey, turning, setPaintedFor } = useBookStage();
  const gl = useThree((state) => state.gl);
  const [textures, setTextures] = useState<Map<number, CanvasTexture>>(new Map());
  const kept = useRef(textures);

  const paint = useCallback(async () => {
    if (!view) return;
    const pixels = Math.min(3, Math.max(1, scale * window.devicePixelRatio));
    const made = new Map<number, CanvasTexture>();
    for (const index of paintedAround(view, stop, keys.length)) {
      const node = pagesRef.current[index];
      if (!node) continue;
      const canvas = await paintPage(node, {
        width: BOOK.length * PX_PER_M,
        height: PAGE_PX.height,
        offset: index % 2 === 1 ? BOOK.gutter * PX_PER_M : 0,
        scale: pixels,
        paper: palette.sheet.getStyle(),
      });
      const texture = textureOf(canvas);
      gl.initTexture(texture);
      made.set(index, texture);
    }
    kept.current.forEach((texture) => texture.dispose());
    kept.current = made;
    setTextures(made);
    setPaintedFor(restKey);
  }, [view, stop, restKey, keys.length, pagesRef, palette, scale, gl, setPaintedFor]);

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
    const observer = new MutationObserver(later);
    if (root) observer.observe(root, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [turning, view, paint, pagesRef]);

  useEffect(() => () => kept.current.forEach((texture) => texture.dispose()), []);
  return textures;
}

/**
 * A light that only casts: the turning leaf's hard shadow on the pages under it. Its intensity is nil, so the book's
 * shading is the scene's key light's alone.
 */
function BookShadowLight() {
  const light = useRef<DirectionalLight>(null);
  useEffect(() => {
    const node = light.current;
    if (!node) return;
    node.target.position.set(0, 0, 0);
    node.parent?.add(node.target);
  }, []);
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
      shadow-camera-far={1}
      shadow-bias={-0.0004}
      shadow-normalBias={0.0005}
    />
  );
}

/**
 * The Casebook held open in front of the scene's camera on `/casebook`: the spread, the turning leaf, and the quads the
 * DOM pages are laid on. At rest the pages are the DOM over the canvas and the printed surfaces are bare; while a leaf
 * or the book moves, the pages involved are textures painted from that DOM.
 */
export function HeldCasebook({ palette, view, shown }: { palette: Palette; view: BookView; shown: boolean }) {
  const stage = useBookStage();
  const { setView, setCanvas, setQuads, motionRef, wakeRef, settle, painted } = stage;
  const reduce = useReduceMotion();
  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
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
  useEffect(() => () => [leaf.front, leaf.back, leaf.edge, spine, spineEnds, headband].forEach((g) => g.dispose()), [leaf, spine, spineEnds, headband]);

  const [zoom, setZoom] = useState(400);
  const [scale, setScale] = useState(1);
  const [kind, setKind] = useState<"no" | "slide" | "leaf">("no");
  const [spread, setSpread] = useState(spreadOf(view, stage.stop));
  /** The leaf is drawn once, lying under the recto's DOM page, so its material and shadow pass compile before the first turn. */
  const [warm, setWarm] = useState(true);
  const textures = usePageTextures(palette, scale);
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
      lastQuads.current = "";
      wakeRef.current = () => {};
    };
  }, [view, gl, invalidate, setView, setCanvas, setQuads, wakeRef]);

  useEffect(() => invalidate(), [textures, warm, kind, shown, invalidate]);

  useEffect(() => {
    const found: DirectionalLight[] = [];
    scene.traverse((node) => {
      if (node instanceof DirectionalLight && node.castShadow && !node.userData.book) found.push(node);
    });
    sceneLights.current = found;
    return () => keepShadows(found, false);
  }, [scene]);

  useFrame((state) => {
    const camera = state.camera as PerspectiveCamera;
    const node = root.current;
    if (!node || !front.current || !slide.current) return;
    heldPose(camera, state.size.width / state.size.height, view, scratch.held, scratch.heldQ);
    node.position.copy(scratch.held);
    node.quaternion.copy(scratch.heldQ);

    const m = motionRef.current;
    const moving = m.from !== m.to;
    keepShadows(sceneLights.current, moving);
    if (moving && !m.dragging) m.q = reduce ? 1 : clamp((performance.now() - m.started) / TURN_MS);
    const k = m.dragging ? m.q : ease(m.q);
    const turn = moving ? turnOf(view, m.from, m.to) : null;
    const centre = lerp(centreOf(view, m.from), centreOf(view, m.to), moving ? k : 0);
    const nextKind = turn ? turn.kind : "no";
    if (nextKind !== kind) setKind(nextKind);
    if (turn?.kind === "leaf") {
      if (turn.spread !== spread) setSpread(turn.spread);
      poseLeaf(leaf, lerp(turn.p[0], turn.p[1], k), m.bend, m.corner);
    } else if (warm) {
      poseLeaf(leaf, 0, 0, 0);
    }
    if (moving && !m.dragging && m.q >= 1) {
      const to = m.to;
      m.from = to;
      m.q = 0;
      settle(to);
    }
    if (moving) invalidate();
    if (warm && painted && !moving) window.requestAnimationFrame(() => setWarm(false));

    front.current.rotation.y = 0;
    slide.current.position.x = -centre;
    const depth = scratch.v.copy(node.position).sub(camera.position).dot(scratch.forward.set(0, 0, -1).applyQuaternion(camera.quaternion));
    const perMetre = state.size.height / (2 * depth * Math.tan((camera.fov * Math.PI) / 360));
    const stepped = 2 ** (Math.round(Math.log2(perMetre) * 12) / 12);
    if (stepped !== zoom) {
      setZoom(stepped);
      invalidate();
    }
    if (lastAngle.current !== 0 || stepped !== hullZoom.current) {
      lastAngle.current = 0;
      hullZoom.current = stepped;
      updateSpine(spine, 0, spineEnds);
      const hull = spineHull.current;
      if (hull) {
        hull.geometry.dispose();
        hull.geometry = hullGeometry(spine, OUTLINE_PX / stepped);
      }
    }

    if (!moving && stepped === zoom && shown) {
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
        right: [project(r.run - cr, h, r.top), project(r.run + BOOK.flat - cr, h, r.top), project(r.run + BOOK.flat - cr, -h, r.top), project(r.run - cr, -h, r.top)],
        left: [project(-l.edge - cl, h, l.top), project(-l.run - cl, h, l.top), project(-l.run - cl, -h, l.top), project(-l.edge - cl, -h, l.top)],
      };
      const key = JSON.stringify(quads);
      if (key !== lastQuads.current) {
        lastQuads.current = key;
        setQuads(quads);
        const [a, b] = [quads.right[0], quads.right[3]];
        setScale(Math.hypot(b[0] - a[0], b[1] - a[1]) / PAGE_PX.height);
      }
    }
  });

  const leafFaces = leafPages(spread);
  const placed = stage.quads !== null;
  const at = view === "desk" ? stage.stop : Math.floor(stage.stop / 2);
  /** The warm-up frame draws the leaf and both printed surfaces once, in bare paper under the DOM pages. */
  const warming = warm && painted && kind === "no";
  const statics: PageTextures =
    kind === "leaf"
      ? { left: textures.get(leafFaces.left), right: textures.get(leafFaces.right) }
      : warming
        ? { left: unprinted(), right: unprinted() }
        : kind === "no" && placed
          ? {}
          : { left: textures.get(2 * at), right: textures.get(2 * at + 1) };
  const leafOn = kind === "leaf" || warming;
  const leafMaps = kind === "leaf" ? { front: textures.get(leafFaces.front), back: textures.get(leafFaces.back) } : { front: undefined, back: undefined };

  return (
    <group ref={root}>
      <Zoom value={zoom}>
        <group ref={slide}>
          <CasebookBook
            palette={palette}
            headband={headband}
            open={1}
            front={front}
            spine={spine}
            spineEnds={spineEnds}
            spineHull={spineHull}
            pages={statics}
            cast
          />
          <group visible={leafOn}>
            <mesh geometry={leaf.front} castShadow>
              <meshToonMaterial map={leafMaps.front ?? unprinted()} gradientMap={paperRamp()} side={FrontSide} />
            </mesh>
            <mesh geometry={leaf.back} castShadow>
              <meshToonMaterial map={leafMaps.back ?? unprinted()} gradientMap={paperRamp()} side={BackSide} />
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
