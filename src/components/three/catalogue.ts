import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  PlaneGeometry,
  PointLight,
  ShadowMaterial,
} from "three";

/**
 * The three.js classes the scenes write as JSX (`<mesh>`, `<meshToonMaterial>` …), and no others. `<Canvas>` registers
 * the whole `THREE` namespace, which keeps all of three.js in the bundle; `SceneCanvas` registers only these, so the
 * build drops what no scene uses (T291). A new element needs its class here.
 */
export const CATALOGUE = {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  PlaneGeometry,
  PointLight,
  ShadowMaterial,
};
