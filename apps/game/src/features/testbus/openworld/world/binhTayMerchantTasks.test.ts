// @vitest-environment node
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import * as T from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { binhTayMerchantRole } from "./binhTayMerchantRoster";
import { counterBeat, counterJob, mountCounterTask } from "./binhTayMerchantTasks";
import { makeIndoorStall } from "./binhTayIndoorStalls";

describe("Bình Tây trade-specific counter tasks", () => {
  it("uses distinct actions that lift, operate and settle, with no looping snap", () => {
    const ware = counterJob("housewares")!, food = counterJob("dry-goods")!, order = counterJob("wholesale")!;
    expect(counterJob("backstock")).toBeNull();
    expect(new Set([ware, food, order]).size).toBe(3);
    for (const job of [ware, food, order]) {
      expect(counterBeat(job, 0)).toEqual({ lift: 0, touch: 0, turn: 0 });
      expect(counterBeat(job, 1)).toEqual({ lift: 0, touch: 0, turn: 0 });
      expect(counterBeat(job, .48).lift).toBeGreaterThan(.95);
      expect(counterBeat(job, .48).touch).toBeGreaterThan(.4);
    }
    expect(counterBeat(food, .48)).not.toEqual(counterBeat(ware, .48));
    expect(counterBeat(order, .48)).not.toEqual(counterBeat(food, .48));
  });

  it.each([["E03", "housewares", 1, "inspect-ware"], ["E07", "dry-goods", -1, "check-seal"],
    ["D10", "wholesale", -1, "tally-order"]] as const)(
    "%s moves a role-specific sample with its own wrist while keeping both shoes planted",
    async (id, category, side, job) => {
      const art = binhTayMerchantRole(id)!.art!;
      const file = await readFile(resolve("public/assets/saigon/binh-tay/merchants", art.model));
      const {scene, animations} = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(file).buffer, "");
      const bounds=new T.Box3().setFromObject(scene,true);
      const actor = new T.Group();
      const stall = makeIndoorStall(id,category,0,side,-57,-65,3.2);
      actor.position.set(-58,.171,-65);
      actor.rotation.y=side*Math.PI/2;
      actor.add(scene);
      const skins: T.SkinnedMesh[] = [];
      scene.traverse(o => { if (o instanceof T.SkinnedMesh) skins.push(o); });
      const skin=skins[0];
      expect(skin).toBeDefined();
      const task=mountCounterTask(actor,skin,stall,bounds.max.y-bounds.min.y)!;
      expect(task.job).toBe(job);
      const mixer=new T.AnimationMixer(scene);
      const action=mixer.clipAction(T.AnimationClip.findByName(animations,art.stock)!).play();
      const footL=skin.skeleton.getBoneByName("Foot_L")!;
      const footR=skin.skeleton.getBoneByName("Foot_R")!;
      const rightWrist=skin.skeleton.getBoneByName("Hand_R")!;
      const worldFoot=()=>[footL,footR].map(o=>o.getWorldPosition(new T.Vector3()));
      let pos0: T.Vector3 | undefined;
      let foot0: T.Vector3[] | undefined;
      let maxLift=0;
      for(let i=0;i<31;i++){
        const fraction=i/31;
        mixer.setTime(action.getClip().duration*fraction);
        task.apply(fraction,true,true,1);
        expect(task.prop.visible).toBe(true);
        const foot=worldFoot();
        const at=task.prop.getWorldPosition(new T.Vector3());
        pos0??=at;
        foot0??=foot;
        maxLift=Math.max(maxLift,at.y-pos0.y);
        expect(at.distanceTo(rightWrist.getWorldPosition(new T.Vector3()))).toBeLessThan(.105);
        expect(foot[0].distanceTo(foot0[0])).toBeLessThan(.002);
        expect(foot[1].distanceTo(foot0[1])).toBeLessThan(.002);
      }
      expect(maxLift).toBeGreaterThan(.17);
      task.apply(.5,true,false,1);
      expect(task.prop.visible).toBe(false);
    });
});
