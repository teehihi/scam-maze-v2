// Recreate the 20 added game GLBs from the owner-reviewed, extracted Sài Gòn pack.
// Usage from apps/game: node scripts/optimizeMorningHouses.mjs /path/to/extracted-pack
import { mkdirSync, readdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { dedup, flatten, join as joinMeshes, meshopt, prune, simplify, textureCompress } from "@gltf-transform/functions";
import sharp from "sharp";

if (!process.argv[2]) throw new Error("Pass the extracted source pack directory");
const source = resolve(process.argv[2]);
const target = fileURLToPath(new URL("../map-editor-assets/houses/morning", import.meta.url));
const alreadyShipped = new Set([
  "house1/02-chung-cu-cu.glb", "house1/04-nha-hem-tap-hoa.glb",
  "house1/08-nha-pho-kinh-doanh.glb", "house2/H2-02.glb",
]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
mkdirSync(target, { recursive: true });
for (const series of ["house1", "house2", "house3"]) {
  for (const file of readdirSync(join(source, series)).filter(name => name.endsWith(".glb")).sort()) {
    if (alreadyShipped.has(`${series}/${file}`)) continue;
    const name = basename(file, ".glb");
    const output = series === "house2" ? name.toLowerCase() : name.slice(3);
    const document = await io.read(join(source, series, file));
    await document.transform(flatten(), dedup(), joinMeshes(), prune());
    if (series === "house3") await document.transform(simplify({ simplifier: MeshoptSimplifier, ratio: .78, error: .0008 }));
    if (document.getRoot().listTextures().length) {
      await document.transform(textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024], quality: 89 }));
    }
    await document.transform(meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 16 }));
    await io.write(join(target, `${output}.glb`), document);
  }
}
