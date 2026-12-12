import * as T from "three";
import { describe,expect,it } from "vitest";
import { buildFishSortingBench,FISH_SORT_BENCH } from "./binhTayFishBench";
import { BINH_TAY_FISH_STATIONS,fishWorkerActive,installFishWorker } from "./binhTayFishWorker";
import { BINH_TAY_EXPANSION_WINGS } from "./binhTayExpansionPlan";

describe("Bình Tây fish work area",()=>{
  it("keeps the batched station inside the working row, off the public path",()=>{
    const bench=buildFishSortingBench();
    const b=new T.Box3().setFromObject(bench);
    expect(b.min.x).toBeGreaterThan(-34);
    expect(b.max.x).toBeLessThan(BINH_TAY_EXPANSION_WINGS.canopy.x1);
    expect(b.min.z).toBeGreaterThan(BINH_TAY_EXPANSION_WINGS.canopy.z0);
    expect(b.max.z).toBeLessThan(BINH_TAY_EXPANSION_WINGS.canopy.z1);
    expect(b.max.y).toBeLessThan(0.82);
    expect(bench.children.length).toBeLessThanOrEqual(8);
  });

  it("only animates when open and within the immediate stalls",()=>{
    const {x,z}=FISH_SORT_BENCH;
    expect(fishWorkerActive(10,x,z)).toBe(true);
    expect(fishWorkerActive(6.99,x,z)).toBe(false);
    expect(fishWorkerActive(16.5,x,z)).toBe(false);
    expect(fishWorkerActive(10,x-25,z)).toBe(false);
  });

  it("places the second seller by a different part of the bench and culls her independently",()=>{
    const [sorter,weigher]=BINH_TAY_FISH_STATIONS;
    expect(weigher.model).not.toBe(sorter.model);
    expect(weigher.z).toBeLessThan(sorter.z-3);
    expect(BINH_TAY_FISH_STATIONS.every(s=>s.x> -34.4 && s.x<BINH_TAY_EXPANSION_WINGS.canopy.x1)).toBe(true);
    expect(fishWorkerActive(9,weigher.x,weigher.z,weigher)).toBe(true);
    expect(fishWorkerActive(9,weigher.x,weigher.z-15,weigher)).toBe(false);
    expect(fishWorkerActive(16.5,weigher.x,weigher.z,weigher)).toBe(false);
  });

  it("supports the alternate vendor's bones and attaches clothing to her local spine",()=>{
    const scene=new T.Group();
    const body=new T.Mesh(new T.BoxGeometry(.4,1.2,.32),new T.MeshStandardMaterial());
    body.position.y=.6;
    scene.add(body);
    for(const name of ["spine_01","head","upperarm_l","lowerarm_l","hand_l","upperarm_r","lowerarm_r","hand_r"]){
      const b=new T.Bone();
      b.name=name;
      scene.add(b);
    }
    const rig=installFishWorker(scene,BINH_TAY_FISH_STATIONS[1]);
    expect(rig?.holder.name).toBe("BinhTay-fish-weigher");
    expect(rig?.spine.getObjectByName("BinhTay-fish-canvas-apron")?.parent).toBe(rig?.spine);
    expect(new T.Box3().setFromObject(rig!.holder).min.y).toBeCloseTo(.171,4);
  });

  it("drops the original bread prop and grounds a compatible rig",()=>{
    const scene=new T.Group();
    const body=new T.Mesh(new T.BoxGeometry(.4,1.2,.32),new T.MeshStandardMaterial());
    body.position.y=.6;
    const bones=new T.Bone();
    for(const name of ["Spine","Head","LeftArm","LeftForeArm","LeftHand","RightArm","RightForeArm","RightHand"]){
      const b=new T.Bone();
      b.name=name;
      bones.add(b);
    }
    const bread=new T.Group();
    bread.name="BaguetteProp";
    scene.add(body,bones,bread);
    const rig=installFishWorker(scene);
    expect(rig).toBeTruthy();
    expect(rig!.holder.name).toBe("BinhTay-fish-sorter");
    expect(scene.getObjectByName(bread.name)).toBeUndefined();
    expect(new T.Box3().setFromObject(rig!.holder).min.y).toBeCloseTo(.171,4);
    expect(body.castShadow).toBe(false);
  });
});
