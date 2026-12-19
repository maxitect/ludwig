import type { Camera, Object3D } from "three";

/**
 * Tells a frame loop whether the camera and some objects stand where they stood on its last call, by their matrices,
 * number by number, into buffers it keeps: so a scene can tell rest from motion every frame without building anything.
 * `begin` with the camera, `add` each object (or `addAll` a map of them), then `still()`.
 */
export class Stillness {
  private last = new Float64Array(256);
  private next = new Float64Array(256);
  private size = -1;
  private count = 0;
  private readonly put = (object: Object3D) => this.add(object);

  begin(camera: Camera) {
    this.count = 0;
    camera.updateMatrixWorld();
    this.push(camera.matrixWorld.elements);
    this.push(camera.projectionMatrix.elements);
    return this;
  }

  add(object: Object3D | null | undefined) {
    if (!object) return this;
    object.updateWorldMatrix(true, false);
    this.push(object.matrixWorld.elements);
    return this;
  }

  addAll(objects: Map<unknown, Object3D>) {
    objects.forEach(this.put);
    return this;
  }

  /** Forgets the last call, so the next one reads as moved. */
  reset() {
    this.size = -1;
  }

  still() {
    let same = this.count === this.size;
    for (let i = 0; same && i < this.count; i++) same = this.next[i] === this.last[i];
    const swap = this.last;
    this.last = this.next;
    this.next = swap;
    this.size = this.count;
    return same;
  }

  private push(elements: ArrayLike<number>) {
    if (this.count + 16 > this.next.length) {
      const grown = new Float64Array(this.next.length * 2);
      grown.set(this.next);
      this.next = grown;
      const kept = new Float64Array(grown.length);
      kept.set(this.last);
      this.last = kept;
    }
    for (let i = 0; i < 16; i++) this.next[this.count++] = elements[i];
  }
}
