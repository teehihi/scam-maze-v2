import { ImageBitmapLoader } from "three";
import type { GLTFParser } from "three/addons/loaders/GLTFLoader.js";

// JPEG SOF0/1/2 (baseline, extended or progressive). Only read dimensions;
// unfamiliar/truncated sources and non-JPEGs keep the stock Three loader.
export function fleetJpegBounds(bytes: Uint8Array) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return;
  for (let i = 2; i + 9 <= bytes.length && bytes[i] === 0xff;) {
    const marker = bytes[i + 1];
    const length = bytes[i + 2] * 256 + bytes[i + 3];
    if (length < 2 || i + 2 + length > bytes.length || marker === 0xda) return;
    if (marker >= 0xc0 && marker <= 0xc2) {
      const width = bytes[i + 7] * 256 + bytes[i + 8];
      const height = bytes[i + 5] * 256 + bytes[i + 6];
      if (!width || !height || Math.max(width, height) <= 512) return;
      // Supply one dimension: the bitmap decoder preserves the aspect ratio.
      return width >= height ? {resizeWidth: 512} : {resizeHeight: 512};
    }
    i += length + 2;
  }
}

/**
 * Low-tier fleet only. Let GLTFParser handle URL lifetime, source/sampler
 * sharing, color-space and all PBR slots as usual. Do not create a second
 * full-size texture or round-trip normals/packed material data via a canvas.
 */
export function fleetTextureLOD(parser: GLTFParser) {
  const standard = parser.textureLoader;
  if (standard instanceof ImageBitmapLoader) {
    const load = parser.loadImageSource.bind(parser);
    parser.loadImageSource = async (index, loader) => {
      const image = parser.json.images[index];
      if (loader !== standard || image.mimeType !== "image/jpeg" || image.bufferView === undefined)
        return load(index, loader);
      const data = await parser.getDependency("bufferView", image.bufferView);
      const bounds = fleetJpegBounds(new Uint8Array(data));
      if (!bounds) return load(index, loader);
      const lod = new ImageBitmapLoader(standard.manager).setOptions({
        ...standard.options, ...bounds, resizeQuality: "high",
      });
      return load(index, lod);
    };
  }
  return {name: "SCAMMAZE_street_fleet_texture_lod"};
}
