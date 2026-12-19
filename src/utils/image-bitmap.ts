const bitmaps = new Map<string, Promise<ImageBitmap>>();

/**
 * An image fetched and decoded off the main thread once a page, flipped as a WebGL texture's `flipY` would, for a
 * three.js `Texture` (T291). With no three.js in it, a page can start it before a scene's chunk arrives, so the image is
 * decoded by the time the scene asks for it. Its colours are left as stored, as three.js's own `ImageBitmapLoader` and
 * an image's upload leave them. A failed load is forgotten, so the next call tries again.
 */
export function imageBitmap(url: string) {
  let promise = bitmaps.get(url);
  if (!promise) {
    promise = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`${url} answered ${response.status}`);
        return response.blob();
      })
      .then((blob) => createImageBitmap(blob, { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }));
    promise.catch(() => bitmaps.delete(url));
    bitmaps.set(url, promise);
  }
  return promise;
}
