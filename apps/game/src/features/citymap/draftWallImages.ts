import type { Texture } from "three";
import type { GLTFParser } from "three/addons/loaders/GLTFLoader.js";

// Only the two shared wall finishes. Imported atlases, authored glass,
// normal maps and external images stay entirely on the stock loading path.
const finishes = new Set(["concrete_wall_007-map", "painted_plaster_wall-map"]);
type Entry = { bytes: Uint8Array; decoded: Promise<Texture> };

function sameBytes(a: Uint8Array, b: Uint8Array) {
  if (a.byteLength !== b.byteLength) return false;
  for (let i = 0; i < a.byteLength; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** One pool per map mount. Keep only the underlying Three.Source shared:
 * GLTFParser still configures each texture's own sampler, UVs and colour space.
 * Never retain a parser or decoded artwork in a process-wide cache. */
export function draftWallImages() {
  const entries = new Set<Entry>();
  let closed = false;
  return {
    register(parser: GLTFParser) {
      const decode = parser.loadImageSource.bind(parser);
      parser.loadImageSource = async (index, loader) => {
        const image = parser.json.images[index];
        if (closed || loader !== parser.textureLoader || image.mimeType !== "image/jpeg" ||
            image.bufferView === undefined || !finishes.has(image.name) || image.extras || image.extensions) {
          return decode(index, loader);
        }
        const bytes = new Uint8Array(await parser.getDependency("bufferView", image.bufferView));
        if (closed) return decode(index, loader);
        for (const entry of entries) {
          if (sameBytes(bytes, entry.bytes)) return (await entry.decoded).clone();
        }
        const entry = { bytes, decoded: decode(index, loader) };
        entries.add(entry);
        // Never expose the source texture to parser-specific material edits.
        // A failed decode must not poison later loads of this wall.
        try {
          return (await entry.decoded).clone();
        } catch (error) {
          entries.delete(entry);
          throw error;
        }
      };
      return { name: "SCAMMAZE_draft_wall_sources" };
    },
    release() {
      closed = true;
      entries.clear(); // live materials own their Sources; do not close their bitmaps.
    },
  };
}
