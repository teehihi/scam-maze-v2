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

/** The same 512 px budget for embedded images on other rigid city models.
 * WebP stores the dimensions differently in each of its three encodings. */
export function cityImageBounds(bytes: Uint8Array) {
  if (bytes[0] === 0xff) return fleetJpegBounds(bytes);
  if (bytes.length < 24) return;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (at: number) => view.getUint32(at);
  let width = 0, height = 0;
  if (tag(0) === 0x89504e47 && tag(4) === 0x0d0a1a0a && tag(12) === 0x49484452) {
    width = tag(16);
    height = tag(20);
  } else if (tag(0) === 0x52494646 && tag(8) === 0x57454250) {
    if (tag(12) === 0x56503858 && bytes.length >= 30) { // VP8X
      width = 1 + bytes[24] + 256 * bytes[25] + 65536 * bytes[26];
      height = 1 + bytes[27] + 256 * bytes[28] + 65536 * bytes[29];
    } else if (tag(12) === 0x5650384c && bytes[20] === 0x2f && bytes.length >= 25) { // VP8L
      const bits = view.getUint32(21, true);
      width = 1 + (bits & 0x3fff);
      height = 1 + ((bits >>> 14) & 0x3fff);
    } else if (tag(12) === 0x56503820 && bytes.length >= 30) { // VP8
      width = view.getUint16(26, true) & 0x3fff;
      height = view.getUint16(28, true) & 0x3fff;
    }
  }
  if (!width || !height || Math.max(width, height) <= 512) return;
  return width >= height ? {resizeWidth: 512} : {resizeHeight: 512};
}

/**
 * Low-tier street assets only. Let GLTFParser handle URL lifetime, source/sampler
 * sharing, color-space and all PBR slots as usual. Do not create a second
 * full-size texture or round-trip normals/packed material data via a canvas.
 */
export function fleetTextureLOD(parser: GLTFParser) {
  const standard = parser.textureLoader;
  if (standard instanceof ImageBitmapLoader) {
    const load = parser.loadImageSource.bind(parser);
    parser.loadImageSource = async (index, loader) => {
      const image = parser.json.images[index];
      if (loader !== standard || image.bufferView === undefined)
        return load(index, loader);
      const data = await parser.getDependency("bufferView", image.bufferView);
      const bounds = cityImageBounds(new Uint8Array(data));
      if (!bounds) return load(index, loader);
      const lod = new ImageBitmapLoader(standard.manager).setOptions({
        ...standard.options, ...bounds, resizeQuality: "high",
      });
      return load(index, lod);
    };
  }
  return {name: "SCAMMAZE_street_fleet_texture_lod"};
}
