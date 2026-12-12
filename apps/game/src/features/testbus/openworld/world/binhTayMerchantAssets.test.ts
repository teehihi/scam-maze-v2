// @vitest-environment node
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { Box3, type SkinnedMesh } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { BINH_TAY_MERCHANT_ROSTER } from "./binhTayMerchantRoster";

it("ships a separate skinned, animated model for every operating shutter bay", async () => {
  const distinctShapes = new Set<string>();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(BINH_TAY_MERCHANT_ROSTER.map(async ({ id, art }) => {
    expect(art, id).toBeDefined();
    const spec = art!;
    const bytes = await readFile(resolve("public/assets/saigon/binh-tay/merchants", spec.model));
    if (id !== "E07") expect(bytes.length, id).toBeLessThan(275_000);
    const { scene, animations } = await loader.parseAsync(new Uint8Array(bytes).buffer, "");
    const actors: SkinnedMesh[] = [];
    scene.traverse(o => { if ((o as SkinnedMesh).isSkinnedMesh) actors.push(o as SkinnedMesh); });
    expect(actors, id).toHaveLength(1);
    expect(actors[0].skeleton.bones, id).toHaveLength(20);
    expect(actors[0].geometry.hasAttribute("color"), id).toBe(true);
    const box = new Box3().setFromObject(scene, true);
    expect(box.max.y - box.min.y, id).toBeGreaterThan(1.45);
    expect(box.max.y - box.min.y, id).toBeLessThan(1.8);
    expect(animations.map(a => a.name).sort(), id).toEqual([spec.idle, spec.stock].sort());
    const pos = actors[0].geometry.getAttribute("position");
    const signature = createHash("sha256");
    const encoded = Buffer.alloc(6);
    for (let i = 0; i < pos.count; i++) {
      encoded.writeInt16LE(Math.round(pos.getX(i) * 1000), 0);
      encoded.writeInt16LE(Math.round(pos.getY(i) * 1000), 2);
      encoded.writeInt16LE(Math.round(pos.getZ(i) * 1000), 4);
      signature.update(encoded);
    }
    distinctShapes.add(signature.digest("hex"));
  }));
  expect(distinctShapes.size).toBe(17);
});
