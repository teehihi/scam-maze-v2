// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { STORY_NPC_MAP } from "../../../../game/narrative/chapter1/storyCast";
import { createLandlordCourtyard } from "./landlordCourtyard";

const anchor = STORY_NPC_MAP.landlord_q10.worldAnchor!;

async function loadLandlord() {
  // Exercise the actual shipped mesh, hierarchy and skin. Omit only image decoding in Node.
  const bytes = readFileSync(`public/assets/testbus/ow/models/${anchor.modelFile}`);
  const end = 20 + bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString("utf8", 20, end));
  json.materials = json.materials.map(() => ({}));
  const metadata = Buffer.from(JSON.stringify(json));
  expect(metadata.length).toBeLessThanOrEqual(end - 20);
  bytes.fill(32, 20, end);
  metadata.copy(bytes, 20);
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer, "");
  const box = new T.Box3().setFromObject(scene, true);
  expect(anchor.modelFile).toBe("npc-tuan.optimized.glb");
  expect(box.min.y).toBeCloseTo(0, 2);
  expect(box.max.y - box.min.y).toBeCloseTo(1.75, 2);
  expect(scene.getObjectByName("pelvis")).toBeDefined();
  const scale = anchor.height / (box.max.y - box.min.y);
  scene.scale.setScalar(scale);
  scene.position.set(-(box.max.x + box.min.x) * scale / 2, -box.min.y * scale, -(box.max.z + box.min.z) * scale / 2);
  return scene;
}

it("seats Tuấn facing the gate, keeps his feet planted and moves both props with his hands", async () => {
  const parent = new T.Group(), root = new T.Group(), model = await loadLandlord();
  root.position.set(anchor.x, anchor.y, anchor.z);
  root.rotation.y = anchor.yaw;
  root.add(model);
  parent.add(root);
  const scene = createLandlordCourtyard(root, model)!;
  const get = (name: string) => root.getObjectByName(name)!;
  const position = (name: string) => root.worldToLocal(get(name).getWorldPosition(new T.Vector3()));
  const chair = new T.Box3().setFromObject(get("Tuan_CourtyardChair"), true);
  expect(chair.min.y).toBeCloseTo(anchor.y, 3);
  expect(chair.max.z).toBeLessThan(-6.84); // clear of the notice board
  expect(chair.max.x).toBeLessThan(19.975); // clear of the nearest scooter
  expect(scene.eyeHeight).toBeGreaterThan(1.1);
  expect(scene.eyeHeight).toBeLessThan(1.36);
  expect(position("thigh_l").y).toBeCloseTo(0.52, 1);
  const feet = ["foot_l", "foot_r"].map(position);
  for (const foot of feet) expect(foot.z).toBeGreaterThan(0.19);
  const heights: number[] = [];
  const alex = root.localToWorld(new T.Vector3(0.65, 1.57, 1.6));
  for (let frame = 0; frame < 160; frame++) {
    scene.update(0.05, frame * 0.05, frame >= 120, frame >= 100, frame >= 100 ? alex : undefined);
    const keys = position("Tuan_RoomKeys");
    heights.push(keys.y);
    if (frame === 30 || frame === 145) {
      // In both reading and conversation, the palm meets the 15 mm-deep
      // cover from below. No skin should reach the printed page.
      root.updateMatrixWorld(true);
      const inverse = get("Tuan_RentLedger").matrixWorld.clone().invert();
      const point = new T.Vector3();
      let highest = -Infinity;
      model.traverse((mesh) => {
        if (!(mesh instanceof T.SkinnedMesh)) return;
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
          if (Math.abs(point.y) < 0.1 && Math.abs(point.x) < 0.153 && Math.abs(point.z) < 0.103) highest = Math.max(highest, point.y);
        }
      });
      expect(highest).toBeGreaterThan(-0.022);
      expect(highest).toBeLessThan(-0.012);
    }
    expect(keys.distanceTo(position("hand_r"))).toBeLessThan(0.14);
    expect(position("Tuan_RentLedger").distanceTo(position("hand_l"))).toBeLessThan(0.2);
  }
  expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.1);
  expect(position("foot_l").distanceTo(feet[0])).toBeLessThan(0.001);
  expect(position("foot_r").distanceTo(feet[1])).toBeLessThan(0.001);
  const beforePause = position("Tuan_RoomKeys");
  scene.update(0, 20, false);
  expect(position("Tuan_RoomKeys")).toEqual(beforePause);
  scene.dispose();
  expect(root.children).toEqual([model]);
});

it("keeps both scanned sleeves, forearms and palms proportionate in the 1.75 m bind pose", async () => {
  const model = await loadLandlord();
  model.updateWorldMatrix(true, true);
  const point = new T.Vector3();
  // Measure the actual silhouette instead of the bone transforms: scaling a
  // wrist alone leaves the shirt and forearm as thin as the original scan.
  for (const side of [-1, 1]) {
    for (const [station, y, z] of [[0.31, 0.166, 0.171], [0.49, 0.123, 0.111], [0.58, 0.092, 0.083], [0.68, 0.071, 0.111]]) {
      const box = new T.Box3();
      model.traverse((mesh) => {
        if (!(mesh instanceof T.SkinnedMesh)) return;
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
          if (Math.abs(side * point.x - station) < 0.014 && point.y > 1.21 && point.y < 1.5) box.expandByPoint(point);
        }
      });
      const size = box.getSize(point);
      expect(Math.abs(size.y - y)).toBeLessThan(0.009);
      expect(Math.abs(size.z - z)).toBeLessThan(0.009);
    }
  }
});
