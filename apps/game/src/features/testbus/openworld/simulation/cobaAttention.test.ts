// @vitest-environment node
import * as T from "three";
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { createHumanRealismRig } from "./humanRealism";
import { streetClips } from "./streetClips";

async function parseRig(url: string) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({ name: "geometry-only", loadMaterial: async () => new T.MeshStandardMaterial() }));
  const bytes = readFileSync("public" + url);
  return loader.parseAsync(new Uint8Array(bytes).buffer, "");
}

it("keeps Ba's head steady with the actual idle mixer, while still turning toward Alex", async () => {
  const key = "npc-coba-market.optimized.glb";
  const asset = await parseRig("/assets/testbus/ow/models/" + key);
  const source = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(parseRig);
  try {
    const clips = await streetClips(key, asset.scene, asset.animations);
    expect(clips.idle).toBeDefined();
    const root = new T.Group();
    root.add(asset.scene);
    const actor = createHumanRealismRig(root, asset.scene, 102);
    const head = asset.scene.getObjectByName("head")!;
    const mixer = new T.AnimationMixer(asset.scene);
    mixer.clipAction(clips.idle!).setEffectiveTimeScale(.85).play();
    const alex = new T.Vector3(.8, 1.62, 1.7);
    const seller = new T.Vector3(-.8, 1.62, 1.7);
    const axis = new T.Vector3();
    const world = new T.Quaternion();
    let min=Infinity,max=-Infinity;
    const yaw: number[] = [];
    for (let i=0;i<420;i++) {
      const dt=1/60, time=i*dt;
      mixer.update(dt);
      actor.update({ dt, time, playerPos:alex, focusPoint:i<270?seller:alex,
        steadyHead:true, hasActiveMixer:true, activity:"idle" });
      axis.set(0,0,1).applyQuaternion(head.getWorldQuaternion(world));
      if(i>=90 && i<260) {
        const p=T.MathUtils.radToDeg(Math.asin(T.MathUtils.clamp(axis.y,-1,1)));
        min=Math.min(min,p); max=Math.max(max,p);
      }
      if(i===240||i===418) yaw.push(Math.atan2(axis.x,axis.z));
    }
    expect(max-min).toBeLessThan(3.8);
    expect(yaw[1]-yaw[0]).toBeGreaterThan(.38);
  } finally {
    source.mockRestore();
  }
});
