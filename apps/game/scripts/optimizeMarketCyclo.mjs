// node scripts/optimizeMarketCyclo.mjs /path/to/original-HY3D-texture-export.glb
// Asset-specific correction. Refuse another export rather than deform the wrong model.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, simplify, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const input = readFileSync(process.argv[2]);
if (createHash("sha256").update(input).digest("hex") !==
  "b72fce95079429acbfe97636f32799f78d68ab97f8c42d778811f6d5d4e0cd48")
  throw new Error("Expected the original 50k textured HY3D cyclo export");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const doc = await io.readBinary(input);
const mesh = doc.getRoot().listMeshes()[0];
mesh.setName("BinhTay-HY3D-Cyclo");
const primitive = mesh.listPrimitives()[0];
const vertices = primitive.getAttribute("POSITION").getArray();
const normals = primitive.getAttribute("NORMAL").getArray();
// The asset's native axes are +X forward, +Y lateral and -Z up. The back
// tire is 0.054 units off the front axle's centre, and sits .002 lower.
// Move the back assembly rigidly, taper only through the connecting frame.
// Transform its normals by the inverse transpose of the same shear.
const dy = .05425, dz = -.002;
for (let i = 0; i < vertices.length; i += 3) {
  const t = Math.max(0, Math.min(1, (-.03 - vertices[i]) / .245));
  const amount = t * t * (3 - 2 * t);
  vertices[i + 1] += dy * amount;
  vertices[i + 2] += dz * amount;
  normals[i] += 6 * t * (1 - t) / .245 * (dy * normals[i + 1] + dz * normals[i + 2]);
  const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
  if (length) for (let j = 0; j < 3; ++j) normals[i + j] /= length;
}
// Preserve the three painted maps and the original UV seams. Do not bake
// lighting into the base colour, or merge spokes from different wheels.
const material = primitive.getMaterial();
doc.createExtension(EXTTextureWebP).setRequired(true);
for (const [texture, side, quality] of [
  [material.getBaseColorTexture(), 1024, 86],
  [material.getNormalTexture(), 512, 89],
  [material.getMetallicRoughnessTexture(), 512, 82],
]) {
  const pixels = await sharp(texture.getImage()).resize(side, side).webp({ quality }).toBuffer();
  texture.setImage(pixels).setMimeType("image/webp");
}
await doc.transform(weld(), dedup(), simplify({ simplifier: MeshoptSimplifier, ratio: .55, error: .0006 }), prune(),
  meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 16 }));
const output = fileURLToPath(new URL("../public/assets/saigon/local-props/cyclo-hy3d.glb", import.meta.url));
await io.write(output, doc);
