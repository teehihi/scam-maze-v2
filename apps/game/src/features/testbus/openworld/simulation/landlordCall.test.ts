// @vitest-environment node
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { expect, it } from "vitest";
import { STORY_NPC_MAP } from "../../../../game/narrative/chapter1/storyCast";
import { parseLandlordCheckpoint } from "../../../../game/saves/landlordCheckpoint";
import { landlordCallPose } from "./landlordCall";
import { createLandlordCourtyard } from "./landlordCourtyard";
import { createBoardingObjects, createTuanLife } from "./npcLife";

it("answers and ends through two distinct taps, relaxing while listening", () => {
  expect(landlordCallPose("browse", 1.15).active).toBe(false);
  expect(landlordCallPose("call", 1.15, true).active).toBe(false);
  expect(landlordCallPose("call", .2)).toMatchObject({phase:"incoming", touch:0, reach:0});
  expect(landlordCallPose("call", 1.15)).toMatchObject({phase:"listening", touch:1, reach:1});
  expect(landlordCallPose("call", 5)).toMatchObject({phase:"listening", touch:0, reach:0, seconds:3});
  expect(landlordCallPose("call", 9.1)).toMatchObject({phase:"ended", touch:1, reach:1});
  expect(landlordCallPose("call", 9.95)).toMatchObject({phase:"ended", touch:0, reach:0, pitch:0});
});

it("resumes a saved call, but ends it when Alex interrupts without hijacking dialogue or resuming the call", () => {
  const registry = createBoardingObjects();
  const life = createTuanLife(46214, { registry, ledger:true, calls:true });
  const input = {hour: 14, at: "desk" as const};
  life.update({ ...input, dt:25 });
  const listen = life.update({ ...input, dt:3 });
  expect(listen.action).toBe("call");
  expect(registry.status("airpods")).toMatchObject({state:"using"});
  const parsed = parseLandlordCheckpoint(JSON.parse(JSON.stringify({
    version:1,pose:[18.5,.16,-7.7,-2.5],mode:"seat",arrived:"desk",life:life.snapshot(),furniture:{drawer:false,door:false},
  })));
  const restored = createTuanLife(1, { ledger:true, calls:true });
  expect(restored.restore(parsed!.life)).toBe(true);
  expect(restored.update({...input,dt:0})).toEqual(listen);
  expect(life.update({...input,dt:.1,dialogue:true}).priority).toBe("dialogue");
  expect(registry.status("airpods")).toBeUndefined();
  expect(life.update({...input,dt:.1}).action).not.toBe("call");
  expect(life.snapshot().cooldowns.call).toBeGreaterThan(130);
});

async function load(path: string, height: number) {
  // Decode GLB geometry and skeleton, skipping texture decode in the Node test.
  const bytes = readFileSync("public/assets/" + path);
  const end = 20 + bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString("utf8", 20, end));
  json.materials = json.materials.map(() => ({}));
  bytes.fill(32, 20, end);
  Buffer.from(JSON.stringify(json)).copy(bytes, 20);
  const {scene} = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer, "");
  const box = new T.Box3().setFromObject(scene, true);
  const scale = height / (box.max.y - box.min.y);
  scene.scale.setScalar(scale);
  scene.position.addScaledVector(box.getCenter(new T.Vector3()), -scale);
  return scene;
}

it("puts Tuấn’s actual skinned index pad on both call controls without passing through the OLED", async () => {
  const anchor = STORY_NPC_MAP.landlord_q10.worldAnchor!;
  const actor = await load("testbus/ow/models/" + anchor.modelFile, anchor.height);
  actor.position.y += anchor.height / 2;
  const root = new T.Group();
  root.position.set(anchor.x, anchor.y, anchor.z);
  root.rotation.y = anchor.yaw;
  root.add(actor);
  const courtyard = createLandlordCourtyard(root, actor, false)!;
  const phone = root.getObjectByName("Tuan_WhitePhone")!;
  const axis = new T.Group();
  axis.rotation.y = Math.PI;
  axis.add(await load("3d/optimized/call-phone.optimized.glb", .150));
  axis.updateWorldMatrix(true, true);
  const glass = new T.Box3().setFromObject(axis.getObjectByName("CallPhoneFront")!, true);
  phone.userData.tapGlass = {front:glass.max.z,minX:glass.min.x,maxX:glass.max.x,minY:glass.min.y,maxY:glass.max.y};
  const probes: [T.SkinnedMesh, number][] = [];
  actor.traverse(mesh => {
    if (!(mesh instanceof T.SkinnedMesh)) return;
    const names = mesh.skeleton.bones.map(b => b.name);
    const indices = mesh.geometry.getAttribute("skinIndex");
    const weights = mesh.geometry.getAttribute("skinWeight");
    for (let j = 0; j < indices.count; j++) {
      for (let k = 0; k < 4; k++) {
        if (weights.getComponent(j,k) > .2 && /^tuan_index_0[123]_r$/.test(names[indices.getComponent(j,k)])) {
          probes.push([mesh,j]); break;
        }
      }
    }
  });
  expect(probes.length).toBeGreaterThan(60);
  const p = new T.Vector3(), closest = new T.Vector3(), inverse = new T.Matrix4();
  for (const seconds of [1.15, 9.1]) {
    courtyard.update(1/60, 13.8+seconds, false, false, undefined, 14, 0, 0, undefined, undefined, {kind:"call", seconds});
    root.updateMatrixWorld(true);
    inverse.copy(phone.matrixWorld).invert();
    closest.z = Infinity;
    for (const [mesh, i] of probes) {
      mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
      if (p.x > glass.min.x && p.x < glass.max.x && p.y > glass.min.y && p.y < glass.max.y && p.z < closest.z) closest.copy(p);
    }
    expect(closest.z - glass.max.z).toBeGreaterThanOrEqual(0);
    expect(closest.z - glass.max.z).toBeLessThan(.00020);
    expect(Math.hypot(closest.x-.013,closest.y+.016)).toBeLessThan(.007);
  }
  courtyard.dispose();
});
