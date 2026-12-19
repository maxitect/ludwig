import { applyDeviceTier, deviceTierVerdict, type DeviceTier } from "./flat-desk";

/** The probe's per-frame cost, in ms, above which a device counts as weak (see SPEC section 6.3 for the measurements). */
export const PROBE_WEAK_MS = 8;
/** How long the probe may run in all. */
export const PROBE_BUDGET_MS = 60;

/**
 * The cheap signals, read once. "weak" is decisive (a software renderer, a context Chrome says would be slow, a small
 * texture limit, little memory or few cores; a renderer name that says the CPU does the GPU's work is one); anything else is left to the probe or accepted.
 */
export function weakBySignals() {
  const software = /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen|microsoft basic/i;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2");
  if (!gl) return true;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  const smallTextures = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) < 8192;
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  const slowContext =
    document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }) === null;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (
    software.test(renderer) ||
    slowContext ||
    smallTextures ||
    (memory !== undefined && memory <= 2) ||
    navigator.hardwareConcurrency <= 2
  );
}

/**
 * Draws a few frames of a fixed, shader-heavy quad into a 512 x 512 target and returns the median ms a frame takes the
 * GPU to finish, or null if it could not run. Stops after `PROBE_BUDGET_MS`. Self-contained so a script can run it in a page.
 */
export function gpuProbe(budget = 60) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const gl = canvas.getContext("webgl2");
  if (!gl) return null;
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, "#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=p;gl_Position=vec4(p,0.,1.);}"));
  gl.attachShader(
    program,
    compile(
      gl.FRAGMENT_SHADER,
      "#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;void main(){float a=0.;vec2 q=uv;for(int i=0;i<120;i++){q=vec2(sin(q.y*3.1+a),cos(q.x*2.7-a));a+=dot(q,uv)*.07;}o=vec4(vec3(a),1.);}",
    ),
  );
  gl.linkProgram(program);
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const pixel = new Uint8Array(4);
  const frame = () => {
    const at = performance.now();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    return performance.now() - at;
  };
  frame();
  const started = performance.now();
  const times: number[] = [];
  while (times.length < 5 && performance.now() - started < budget) times.push(frame());
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  times.sort((a, b) => a - b);
  return times.length ? times[Math.floor((times.length - 1) / 2)] : null;
}

/** Whether this device could not draw the scene well enough to be given it unasked: `weakBySignals` says so, or the probe is slow. */
function measure(): DeviceTier {
  if (weakBySignals()) return "weak";
  const ms = gpuProbe(PROBE_BUDGET_MS);
  return ms !== null && ms > PROBE_WEAK_MS ? "weak" : "capable";
}

const FORCED = /[?&]device-tier=(weak|capable)(?:&|$)/;

/**
 * This browser's verdict on whether it should be given the 3D scene unasked (T290), read from its cookie, or measured
 * once and stored. `?device-tier=weak|capable` forces and stores it, for tests; a browser driven by automation
 * (`navigator.webdriver`, whose headless GPU is always software) is capable and stores nothing unless forced.
 */
export function deviceTier(): DeviceTier {
  const forced = FORCED.exec(location.search)?.[1] as DeviceTier | undefined;
  if (forced) {
    applyDeviceTier(forced);
    return forced;
  }
  const known = deviceTierVerdict();
  if (known) return known;
  if (navigator.webdriver) return "capable";
  const tier = measure();
  applyDeviceTier(tier);
  return tier;
}
