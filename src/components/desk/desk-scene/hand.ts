import { type PerspectiveCamera, Quaternion, Vector3 } from "three";
import { EASEL } from "@/components/three/easel";

const { card: C } = EASEL;

/**
 * The held card (T217, measured): 0.7 m in front of the camera, square to it, 0.9 of the canvas wide, lifted 7 % to
 * clear the controls, with a 4 px hard cast. 260 ms ease-out cubic after a 60 ms lead.
 */
export const HAND = { distance: 0.7, share: 0.9, lift: 0.07, duration: 260, lead: 60, cast: 4 } as const;

export type Pose = { position: Vector3; quaternion: Quaternion; scale: number };
export const newPose = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 });
export const copyPose = (from: Pose): Pose => ({ position: from.position.clone(), quaternion: from.quaternion.clone(), scale: from.scale });
export const ease = (u: number) => 1 - (1 - u) ** 3;

const forward = new Vector3();
const up = new Vector3();
export const visibleHeight = (camera: PerspectiveCamera) => 2 * HAND.distance * Math.tan((camera.fov * Math.PI) / 360);

/** The held card: square to the camera, `HAND.share` of the canvas wide, a little above centre; `scale` is of a board card. */
export function heldPose(camera: PerspectiveCamera, aspect: number, out: Pose) {
  const height = visibleHeight(camera);
  forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  out.position.copy(camera.position).addScaledVector(forward, HAND.distance).addScaledVector(up, height * HAND.lift);
  out.quaternion.copy(camera.quaternion);
  out.scale = Math.min((HAND.share * height * aspect) / C.width, (0.6 * height) / C.height);
}

/** The held card's hard cast, `HAND.cast` px down and right, in the card's own (scaled) units. */
export function castOffset(camera: PerspectiveCamera, canvasHeight: number, scale: number) {
  const perMetre = (camera.view?.enabled ? camera.view.fullHeight : canvasHeight) / visibleHeight(camera);
  return HAND.cast / (perMetre * scale);
}
