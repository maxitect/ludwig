"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BoxGeometry,
  CanvasTexture,
  AddEquation,
  CustomBlending,
  ZeroFactor,
  DataTexture,
  NearestFilter,
  RedFormat,
} from "three";
import { CSS3DObject, CSS3DRenderer } from "three/addons/renderers/CSS3DRenderer.js";
import { Block } from "@/components/three/solid";
import { usePalette } from "@/components/three/use-palette";
import { Button } from "@/components/ui/button";
import { FIXTURES, type Fixture } from "./preview-fixtures";
import { rasterise, textureOf, type RasterTiming } from "./rasterise";
import { DeskBase, SpikeCanvas } from "./scene-kit";

const SHEET = { width: 2.4, depth: 1.8, thickness: 0.03 } as const;
/** CSS pixels of a sheet at 1x; the textures are drawn at 2x. */
const CSS = { width: 256, height: 192, pad: 8, title: 34 } as const;
const SCALE = 2;

const SLOTS = [
  { x: -1.5, z: -1.15, yaw: 0.06 },
  { x: 1.5, z: -1.15, yaw: -0.05 },
  { x: -1.5, z: 1.15, yaw: -0.04 },
  { x: 1.5, z: 1.15, yaw: 0.07 },
] as const;
const KINDS = FIXTURES.slice(0, 4);

let paperGradient: DataTexture | null = null;
/** A toon ramp for paper: three hard bands, all light enough that printed text stays readable in shadow. */
export function paperRamp() {
  if (!paperGradient) {
    paperGradient = new DataTexture(new Uint8Array([200, 228, 255]), 3, 1, RedFormat);
    paperGradient.minFilter = NearestFilter;
    paperGradient.magFilter = NearestFilter;
    paperGradient.needsUpdate = true;
  }
  return paperGradient;
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

function Frame({ fixture }: { fixture: Fixture }) {
  return (
    <div
      className="paper-sheet flex flex-col bg-paper text-ink"
      style={{ width: CSS.width, height: CSS.height, padding: CSS.pad }}
    >
      <div className="font-display font-bold uppercase leading-none" style={{ height: CSS.title - CSS.pad, fontSize: 18 }}>
        {fixture.title}
      </div>
      <div className="min-h-0 flex-1">{fixture.preview()}</div>
    </div>
  );
}

function Props() {
  const palette = usePalette();
  if (!palette) return null;
  return (
    <>
      <Block size={[1.7, 0.1, 0.1]} colour={palette.red} line={palette.line} position={[0.9, 0.09, -0.6]} rotation={[0, 0.5, 0]} />
      <Block size={[0.5, 0.5, 0.5]} colour={palette.sheet} line={palette.line} position={[1.9, 0.28, 1.2]} rotation={[0, 0.5, 0]} />
    </>
  );
}

/** Method 1: each sheet's top face is a plane textured with the rasterised preview. */
function RasterSheets({ textures }: { textures: Record<string, CanvasTexture> }) {
  const palette = usePalette();
  if (!palette) return null;
  return (
    <>
      {KINDS.map(({ key }, index) => {
        const { x, z, yaw } = SLOTS[index];
        return (
          <group key={key} position={[x, 0, z]} rotation={[0, yaw, 0]}>
            <Block size={[SHEET.width, SHEET.thickness, SHEET.depth]} colour={palette.sheet} line={palette.line} position={[0, SHEET.thickness / 2, 0]} />
            {textures[key] && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SHEET.thickness + 0.001, 0]} receiveShadow>
                <planeGeometry args={[SHEET.width, SHEET.depth]} />
                <meshToonMaterial map={textures[key]} gradientMap={paperRamp()} />
              </mesh>
            )}
          </group>
        );
      })}
    </>
  );
}

/** Reports how long the GPU upload of a texture takes, once per texture, with a finish() so the cost is not deferred. */
function UploadProbe({ textures, onTime }: { textures: CanvasTexture[]; onTime: (texture: CanvasTexture, ms: number) => void }) {
  const gl = useThree((state) => state.gl);
  const report = useRef(onTime);
  useEffect(() => {
    for (const texture of textures) {
      const start = performance.now();
      gl.initTexture(texture);
      gl.getContext().finish();
      report.current(texture, performance.now() - start);
    }
  }, [gl, textures]);
  return null;
}

export function PreviewRaster() {
  const host = useRef<HTMLDivElement>(null);
  const palette = usePalette();
  const [embed, setEmbed] = useState(true);
  const [textures, setTextures] = useState<Record<string, CanvasTexture>>({});
  const [report, setReport] = useState<string[]>([]);
  const [strip, setStrip] = useState<HTMLCanvasElement[]>([]);
  const [probes, setProbes] = useState<CanvasTexture[]>([]);
  const stripRef = useRef<HTMLDivElement>(null);
  const log = (line: string) => setReport((lines) => [...lines, line]);

  async function sheet(fixture: Fixture, embedFonts: boolean, scale: number) {
    const svg = host.current?.querySelector<SVGSVGElement>(`[data-key="${fixture.key}"] svg`);
    if (!svg || !palette) throw new Error("not mounted");
    const display = getComputedStyle(host.current!.querySelector("[data-title]")!).fontFamily;
    await document.fonts.load(`700 ${18 * scale}px ${display}`);
    const paper = `#${palette.sheet.getHexString()}`;
    const ink = `#${palette.line.getHexString()}`;
    const innerW = (CSS.width - 2 * CSS.pad - 4) * scale;
    const innerH = (CSS.height - CSS.pad - CSS.title - 2) * scale;
    const { canvas: art, timing } = await rasterise(svg, { width: innerW, height: innerH, embedFonts, paper });
    const out = document.createElement("canvas");
    out.width = CSS.width * scale;
    out.height = CSS.height * scale;
    const c = out.getContext("2d")!;
    c.fillStyle = paper;
    c.fillRect(0, 0, out.width, out.height);
    c.strokeStyle = ink;
    c.lineWidth = 2 * scale;
    c.strokeRect(scale, scale, out.width - 2 * scale, out.height - 2 * scale);
    c.fillStyle = ink;
    c.font = `700 ${18 * scale}px ${display}`;
    c.textBaseline = "top";
    c.fillText(fixture.title.toUpperCase(), (CSS.pad + 2) * scale, (CSS.pad + 2) * scale);
    c.drawImage(art, (CSS.pad + 2) * scale, (CSS.title + 2) * scale);
    return { canvas: out, timing };
  }

  useEffect(() => {
    if (!palette) return;
    let live = true;
    (async () => {
      const next: Record<string, CanvasTexture> = {};
      for (const fixture of KINDS) {
        const { canvas } = await sheet(fixture, embed, SCALE);
        next[fixture.key] = textureOf(canvas);
      }
      if (live) setTextures(next);
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette, embed]);

  async function measure() {
    setReport([]);
    for (const scale of [SCALE, 4]) {
      for (const embedFonts of [false, true]) {
        const rows: RasterTiming[] = [];
        for (const fixture of KINDS) {
          await sheet(fixture, embedFonts, scale);
          for (let run = 0; run < 7; run++) rows.push((await sheet(fixture, embedFonts, scale)).timing);
        }
        const total = rows.map((row) => row.inline + row.decode + row.draw);
        log(
          `${CSS.width * scale}x${CSS.height * scale} embedFonts=${embedFonts}: median inline ${median(rows.map((r) => r.inline)).toFixed(2)} ms, decode ${median(rows.map((r) => r.decode)).toFixed(2)} ms, draw ${median(rows.map((r) => r.draw)).toFixed(2)} ms, total ${median(total).toFixed(2)} ms (n=${rows.length})`,
        );
      }
      const bytes = CSS.width * scale * CSS.height * scale * 4;
      log(`  texture ${(bytes / 1048576).toFixed(2)} MB, ${((bytes * 4) / 3 / 1048576).toFixed(2)} MB with mipmaps`);
    }
    const heap = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    if (heap) log(`JS heap now ${(heap.usedJSHeapSize / 1048576).toFixed(1)} MB`);
    const small = textureOf((await sheet(KINDS[0], true, SCALE)).canvas);
    const large = textureOf((await sheet(KINDS[0], true, 4)).canvas);
    setProbes([small, large]);
  }

  async function themeCheck() {
    const root = document.documentElement;
    const before = root.dataset.theme;
    const hash = async () => (await sheet(KINDS[1], true, SCALE)).canvas.toDataURL();
    const a = await hash();
    root.dataset.theme = before === "ink" ? "paper" : "ink";
    await new Promise((resolve) => setTimeout(resolve, 100));
    const b = await hash();
    root.dataset.theme = before;
    log(`theme change: sudoku texture identical in Paper and Ink = ${a === b}`);
  }

  async function compareFonts() {
    const canvases = [(await sheet(KINDS[1], false, 4)).canvas, (await sheet(KINDS[1], true, 4)).canvas];
    setStrip(canvases);
    log(`fonts: embedded and unembedded textures differ = ${canvases[0].toDataURL() !== canvases[1].toDataURL()}`);
  }

  useEffect(() => {
    const holder = stripRef.current;
    if (!holder) return;
    holder.replaceChildren(...strip.map((canvas) => {
      canvas.style.width = "384px";
      canvas.style.height = "288px";
      return canvas;
    }));
  }, [strip]);

  return (
    <div className="flex flex-col gap-2" data-dev="preview-raster">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setEmbed((on) => !on)}>
          Embedded fonts: {embed ? "on" : "off"}
        </Button>
        <Button variant="secondary" onClick={measure}>Measure</Button>
        <Button variant="secondary" onClick={themeCheck}>Theme check</Button>
        <Button variant="secondary" onClick={compareFonts}>Compare fonts</Button>
      </div>
      <div ref={host} aria-hidden="true" style={{ position: "fixed", left: -9999, top: 0 }}>
        <span data-title className="font-display font-bold">x</span>
        {KINDS.map((fixture) => (
          <div key={fixture.key} data-key={fixture.key} style={{ width: 240, height: 140 }}>
            {fixture.preview()}
          </div>
        ))}
      </div>
      <div className="relative h-[560px] w-full overflow-hidden border-2 border-border">
        {palette && (
          <SpikeCanvas aria-label="Four sheets on a desk, previews drawn as textures">
            <DeskBase palette={palette} shadowY={SHEET.thickness + 0.004} />
            <RasterSheets textures={textures} />
            <Props />
            <UploadProbe
              textures={probes}
              onTime={(texture, ms) => log(`GPU upload of one ${texture.image.width}x${texture.image.height} texture (initTexture + finish): ${ms.toFixed(2)} ms`)}
            />
          </SpikeCanvas>
        )}
      </div>
      <div ref={stripRef} className="flex gap-4" data-testid="font-strip" />
      <pre data-stat className="whitespace-pre-wrap text-xs">{report.join("\n")}</pre>
    </div>
  );
}

/** Method 2: the real DOM node of each sheet under a transparent WebGL canvas; the sheet tops punch holes through it. */
function Css3dLayer({ layer, onFrame, wake }: { layer: HTMLDivElement; onFrame: (ms: number) => void; wake: { current: () => void } }) {
  const { scene, camera, size, invalidate } = useThree();
  useEffect(() => {
    wake.current = invalidate;
  }, [wake, invalidate]);
  const renderer = useMemo(() => new CSS3DRenderer({ element: layer }), [layer]);
  const objects = useRef<CSS3DObject[]>([]);

  useEffect(() => {
    const roots = KINDS.map((fixture, index) => {
      const element = document.createElement("div");
      const root = createRoot(element);
      root.render(<Frame fixture={fixture} />);
      const object = new CSS3DObject(element);
      const { x, z, yaw } = SLOTS[index];
      const pixel = SHEET.width / CSS.width;
      object.scale.setScalar(pixel);
      requestAnimationFrame(() => requestAnimationFrame(() => wake.current()));
      object.position.set(x, SHEET.thickness + 0.002, z);
      object.rotation.set(-Math.PI / 2, 0, yaw, "YXZ");
      scene.add(object);
      return { root, object };
    });
    objects.current = roots.map(({ object }) => object);
    return () => {
      for (const { root, object } of roots) {
        scene.remove(object);
        queueMicrotask(() => root.unmount());
      }
    };
  }, [scene, wake]);

  useEffect(() => renderer.setSize(size.width, size.height), [renderer, size.width, size.height]);

  useFrame(() => {
    const start = performance.now();
    renderer.render(scene, camera);
    onFrame(performance.now() - start);
  });
  return null;
}

function HoleSheets() {
  const palette = usePalette();
  if (!palette) return null;
  return (
    <>
      {SLOTS.map(({ x, z, yaw }, index) => (
        <group key={KINDS[index].key} position={[x, 0, z]} rotation={[0, yaw, 0]}>
          <mesh position={[0, SHEET.thickness / 2, 0]} castShadow receiveShadow renderOrder={1}>
            <boxGeometry args={[SHEET.width, SHEET.thickness, SHEET.depth]} />
            {[0, 1, 3, 4, 5].map((face) => (
              <meshToonMaterial key={face} attach={`material-${face}`} color={palette.sheet} gradientMap={paperRamp()} />
            ))}
            <meshBasicMaterial attach="material-2" transparent blending={CustomBlending} blendEquation={AddEquation} blendSrc={ZeroFactor} blendDst={ZeroFactor} blendSrcAlpha={ZeroFactor} blendDstAlpha={ZeroFactor} />
          </mesh>
          <lineSegments position={[0, SHEET.thickness / 2, 0]}>
            <edgesGeometry args={[new BoxGeometry(SHEET.width, SHEET.thickness, SHEET.depth), 25]} />
            <lineBasicMaterial color={palette.line} />
          </lineSegments>
        </group>
      ))}
    </>
  );
}

export function PreviewCss3d() {
  const palette = usePalette();
  const [layer, setLayer] = useState<HTMLDivElement | null>(null);
  const [report, setReport] = useState<string[]>([]);
  const [props, setProps] = useState(true);
  const samples = useRef<number[]>([]);
  const wake = useRef<() => void>(() => {});

  async function report30() {
    samples.current = [];
    for (let frame = 0; frame < 40; frame++) {
      wake.current();
      await new Promise(requestAnimationFrame);
    }
    const heap = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    const sample = samples.current.slice(-30);
    setReport([
      `CSS3DRenderer.render: median ${median(sample).toFixed(2)} ms over ${sample.length} frames (4 sheets)`,
      `DOM nodes under the layer: ${layer?.querySelectorAll("*").length ?? 0}`,
      heap ? `JS heap ${(heap.usedJSHeapSize / 1048576).toFixed(1)} MB` : "",
    ]);
  }

  return (
    <div className="flex flex-col gap-2" data-dev="preview-css3d">
      <div className="flex gap-2">
        <Button variant="secondary" onClick={report30}>Report</Button>
        <Button variant="secondary" onClick={() => setProps((on) => !on)}>Props: {props ? "on" : "off"}</Button>
      </div>
      <div className="relative h-[560px] w-full overflow-hidden border-2 border-border">
        <div ref={setLayer} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />
        {palette && layer && (
          <SpikeCanvas aria-label="Four sheets on a desk, previews as live DOM">
            <DeskBase palette={palette} shadowY={SHEET.thickness + 0.004} />
            <HoleSheets />
            {props && <Props />}
            <Css3dLayer layer={layer} wake={wake} onFrame={(ms) => samples.current.push(ms)} />
          </SpikeCanvas>
        )}
      </div>
      <pre data-stat className="whitespace-pre-wrap text-xs">{report.join("\n")}</pre>
    </div>
  );
}
