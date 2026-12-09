import sharp from "sharp";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, prune, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer";

// Input: the Poly Haven 1K glTF and accompanying files. No source model changes required.
const [source, output = "apps/game/public/assets/saigon/binh-tay/fixtures/wholesale-worn-carton.glb"] = process.argv.slice(2);
if (!source) throw new Error("Pass a local cardboard_box_01_1k.gltf path.");
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder,
});
const doc = await io.read(source);
for (const material of doc.getRoot().listMaterials()) {
  material.setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null)
    .setMetallicFactor(0).setRoughnessFactor(.94);
}
await doc.transform(prune(), weld(),
  simplify({ simplifier:MeshoptSimplifier, ratio:.054, error:.032 }),
  textureCompress({ encoder:sharp, targetFormat:"jpeg", resize:[256,256], quality:80 }),
  meshopt({ encoder:MeshoptEncoder, level:"medium" }), prune());
const primitives = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives());
const triangles = primitives.reduce((n, p) => n+(p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount())/3, 0);
const bytes=await io.writeBinary(doc);
if (primitives.length !== 1 || triangles > 1100 || bytes.length > 50000) {
  throw new Error(`Carton outside budget: ${primitives.length} primitives, ${triangles} tris, ${bytes.length} bytes.`);
}
await io.write(output, doc);
console.log(`Carton: ${triangles} triangles, ${bytes.length} bytes.`);
