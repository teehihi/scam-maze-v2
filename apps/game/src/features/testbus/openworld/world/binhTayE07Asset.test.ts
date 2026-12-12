// @vitest-environment node
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { AnimationMixer, SkinnedMesh, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

it("ships a unique E07 GLB with the real rig and both motions", async () => {
  const bytes = await readFile(resolve(process.cwd(), "public/assets/saigon/binh-tay/merchants/e07-banh-mut.glb"));
  const { scene, animations } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    new Uint8Array(bytes).buffer, "",
  );
  const meshes: SkinnedMesh[] = [];
  scene.traverse(o => { if (o instanceof SkinnedMesh) meshes.push(o); });
  expect(meshes).toHaveLength(1);
  expect(meshes[0].skeleton.bones).toHaveLength(20);
  expect(meshes[0].geometry.hasAttribute("color")).toBe(true);
  expect(animations.map(a => a.name)).toEqual(["E07Idle", "E07CheckStock"]);
  const mixer = new AnimationMixer(scene);
  const leftFoot = meshes[0].skeleton.getBoneByName("Foot_L")!;
  const leftHand = meshes[0].skeleton.getBoneByName("Hand_L")!;
  mixer.clipAction(animations[1]).play();
  mixer.setTime(0);
  const startFoot = leftFoot.getWorldPosition(new Vector3());
  const startHand = leftHand.getWorldPosition(new Vector3());
  let handTravel = 0;
  for (let n = 1; n < 30; n++) {
    mixer.setTime(animations[1].duration * n / 30);
    expect(leftFoot.getWorldPosition(new Vector3()).distanceTo(startFoot)).toBeLessThan(.002);
    handTravel = Math.max(handTravel, leftHand.getWorldPosition(new Vector3()).distanceTo(startHand));
  }
  expect(handTravel).toBeGreaterThan(.10);
});
