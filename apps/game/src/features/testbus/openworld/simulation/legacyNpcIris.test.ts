import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer";
import { restoreLegacyNpcIrises } from "./legacyNpcIris";
import { upgradeHumanMaterials } from "./humanRealism";

const legacy = ["alan", "alice", "archetype", "arthur", "blackguy", "freya",
  "linmei", "napole", "nguoigia", "sofia", "yoshida"];

async function load(asset: string) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register((parser) => ({
    name: "eye-material-fixture",
    async loadMaterial(index) {
      // Load shipped geometry and source material flags without needing a GPU
      // or decoding unrelated hair, skin, and costume image textures.
      const pbr = parser.json.materials[index].pbrMetallicRoughness;
      const factor = pbr?.baseColorFactor ?? [1, 1, 1];
      return new T.MeshStandardMaterial({
        color: new T.Color(factor[0], factor[1], factor[2]),
        metalness: pbr?.metallicFactor ?? 1,
        map: pbr?.baseColorTexture ? new T.Texture() : null,
      });
    },
  }));
  const bytes = readFileSync("public/assets/testbus/ow/models/npc-" + asset + ".optimized.glb");
  return loader.parseAsync(Uint8Array.from(bytes).buffer, "");
}

it.each(legacy)("restores both irises on the shipped %s rig without changing animation data", async (asset) => {
  const { scene } = await load(asset);
  const mesh = scene.getObjectByName("Asset_eyes_eyes_highpoly") as T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
  const before = mesh.geometry, original = mesh.material, skeleton = mesh.skeleton;
  expect(original.map).toBeNull();
  upgradeHumanMaterials(scene);
  expect(mesh.material).not.toBe(original);
  expect(mesh.material.map?.name).toBe("Legacy NPC brown iris");
  expect(mesh.material.roughness).toBe(0.36);
  expect(mesh.geometry.getAttribute("position").array).toEqual(before.getAttribute("position").array);
  expect(mesh.geometry.getAttribute("skinWeight").array).toEqual(before.getAttribute("skinWeight").array);
  expect(mesh.skeleton).toBe(skeleton);
  const pos = mesh.geometry.getAttribute("position"), uv = mesh.geometry.getAttribute("uv");
  const closest = [Infinity, Infinity];
  for (let i = 0; i < uv.count; i++) {
    const side = Number(pos.getX(i) > 0);
    closest[side] = Math.min(closest[side], Math.hypot(uv.getX(i) - 0.5, uv.getY(i) - 0.5));
  }
  expect(Math.max(...closest)).toBeLessThan(0.055);
  const fixed = mesh.material;
  restoreLegacyNpcIrises(scene);
  expect(mesh.material).toBe(fixed);
});

it("leaves authored GoGi eyes and unrelated stock textures intact", async () => {
  const { scene } = await load("gogi-runner");
  // Hậu v4 bakes his eyes into the fitted body atlas rather than using
  // the stock legacy eye-pair mesh.
  expect(scene.getObjectByName("Asset_eyes_eyes_highpoly")).toBeUndefined();
  let fitted: T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial> | undefined;
  scene.traverse((node) => {
    if (node instanceof T.SkinnedMesh && /^GoGi.*fitted.*uniform.*and.*skin/i.test(node.name)) fitted = node;
  });
  expect(fitted).toBeDefined();
  const bodyMesh = fitted!;
  const mat = bodyMesh.material, body = bodyMesh.geometry;
  expect(mat.map).toBeTruthy();
  restoreLegacyNpcIrises(scene);
  expect(bodyMesh.material).toBe(mat);
  expect(bodyMesh.geometry).toBe(body);
  const existing = await load("coba");
  const snapshots = new Map<T.Mesh, T.Material | T.Material[]>();
  existing.scene.traverse((o) => { if (o instanceof T.Mesh) snapshots.set(o, o.material); });
  restoreLegacyNpcIrises(existing.scene);
  for (const [m, material] of snapshots) expect(m.material).toBe(material);
});
