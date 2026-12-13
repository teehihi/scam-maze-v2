// @vitest-environment node
import * as T from "three";
import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mission03V6Voice } from "../../../chapter1/voice/mission03V6Voice.generated";
import { loadBinhTayFishWorker, wetStallWorker } from "../world/binhTayFishWorker";
import { BINH_TAY_WORKING_HALL_OFFSET } from "../world/binhTayWorkingHall";
import { streetClips } from "./streetClips";
import { bindPorter, FISH_PORTER_MODEL, liftPose, directSeller, deliveryTickPoint } from "./fishDelivery";
import { CURB_HEIGHT } from "./boarding";

// Decode both shipped rigs and their actual weighted triangles. Only texture
// decoding is bypassed: no DOM, image decoder or WebGL needed in this test.
afterEach(() => { vi.restoreAllMocks(); });
async function parseRig(url: string) {
  const file = readFileSync("public" + url);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({
    name: "geometry-only",
    loadMaterial: async () => new T.MeshStandardMaterial(),
  }));
  return loader.parseAsync(new Uint8Array(file).buffer, "");
}

it("clears the ledger even between sampled hand points during all S02 lines", async () => {
  const world = new T.Group(), workspace = new T.Group(), delivery = new T.Group();
  world.add(workspace,delivery);
  workspace.position.copy(BINH_TAY_WORKING_HALL_OFFSET);
  delivery.position.set(-47.50,CURB_HEIGHT+.011,-147);
  vi.spyOn(GLTFLoader.prototype,"loadAsync").mockImplementation(parseRig);
  const tick = await loadBinhTayFishWorker(workspace,new AbortController().signal);
  const rig = wetStallWorker(world)!;
  const board = new T.Group(), pen = new T.Group(), mark = new T.Group();
  const seller = directSeller(delivery,{board,pen,mark});
  const mesh = rig.holder.getObjectByProperty("isSkinnedMesh",true) as T.SkinnedMesh;
  const g = mesh.geometry, joints = g.getAttribute("skinIndex"), weights = g.getAttribute("skinWeight");
  const ids = Array.from({length:joints.count},(_,i)=>i);
  const owners = ids.map(i => {
    const slot = [0,1,2,3].reduce((a,b) => weights.getComponent(i,a)>weights.getComponent(i,b) ? a : b);
    return mesh.skeleton.bones[joints.getComponent(i,slot)].name;
  });
  const hand = ids.filter(i=>/Hand/.test(owners[i]));
  const torso = ids.filter(i=>/Spine|Hips/.test(owners[i]));
  const inside = ids.map(i=>/Hand|ForeArm|Arm|Spine|Hips/.test(owners[i]));
  const triangles: number[][] = [];
  for(let i=0;i<g.index!.count;i+=3) {
    const a=g.index!.getX(i), b=g.index!.getX(i+1), c=g.index!.getX(i+2);
    if (inside[a] || inside[b] || inside[c]) triangles.push([a,b,c]);
  }
  const sampled = [...new Set(triangles.flat())];
  const vertices = ids.map(()=>new T.Vector3());
  const bounds = new T.Box3(new T.Vector3(-.1095,-.006,-.1425),new T.Vector3(.1095,.011,.1425));
  const tri = new T.Triangle(), matrix = new T.Matrix4(), point = new T.Vector3(), target = new T.Vector3();
  let time=0, intersections=0, maxError=0, nibError=0, strokes=0, minGap=1, maxSupport=0;
  const lines = Object.keys(mission03V6Voice).filter(id=>id.startsWith("m02.s02."));
  expect(lines).toHaveLength(16);
  for (const id of lines) {
    const line = id.slice("m02.s02.".length);
    const dt = 1/30, duration = mission03V6Voice[id].vi! + 1;
    for (let f=1; f*dt<=duration; f++) {
      time+=dt;
      tick?.(11.5,time,-31.92,-81.23);
      seller.update(dt,time,line,f*dt,false);
      world.updateMatrixWorld(true);
      if (!board.visible || !pen.visible) throw Error("Missing delivery props");
      matrix.copy(board.matrixWorld).invert().multiply(mesh.matrixWorld);
      for (const i of sampled) mesh.getVertexPosition(i,vertices[i]).applyMatrix4(matrix);
      for (const [a,b,c] of triangles) {
        const p=vertices[a], q=vertices[b], r=vertices[c];
        if (p.y>.011 && q.y>.011 && r.y>.011 || p.y<-.006 && q.y<-.006 && r.y<-.006) continue;
        if (bounds.intersectsTriangle(tri.set(p,q,r))) intersections++;
      }
      for(const side of ["left","right"] as const) {
        const wrist = rig[side].hand.getWorldPosition(point);
        maxError=Math.max(maxError,wrist.distanceTo(rig.delivery![side]));
      }
      if (line==="fish_vendor.06" && f*dt>=.91 && f*dt<=1.24) {
        strokes++;
        const nib=board.worldToLocal(pen.getWorldPosition(point));
        nibError=Math.max(nibError,nib.distanceTo(deliveryTickPoint(target,f*dt)));
      }
      let support=1;
      // In body space compare each hand to the apron surface in its own
      // neighbourhood. Do not count the opposite shoulder as an obstruction.
      matrix.copy(rig.holder.matrixWorld).invert().multiply(board.matrixWorld);
      for (const i of torso) vertices[i].applyMatrix4(matrix);
      const apron = torso.filter(i=>vertices[i].z>.045 && vertices[i].y>.75 && vertices[i].y<1.28);
      for (const i of hand) {
        if (owners[i]==="LeftHand") support=Math.min(support,bounds.distanceToPoint(vertices[i]));
        const p=vertices[i].applyMatrix4(matrix);
        for (const j of apron) {
          const q=vertices[j];
          if (Math.abs(p.x-q.x)<.022 && Math.abs(p.y-q.y)<.022) minGap=Math.min(minGap,p.z-q.z);
        }
      }
      maxSupport=Math.max(maxSupport,support);
    }
  }
  seller.dispose();
  expect(rig.delivery).toBeUndefined();
  expect(intersections).toBe(0);
  expect(maxError).toBeLessThan(.001);
  expect(strokes).toBeGreaterThan(8);
  expect(nibError).toBeLessThan(.0001);
  expect(maxSupport).toBeLessThan(.002);
  expect(minGap).toBeGreaterThan(.02);
}, 60_000);

it("keeps both porter gloves against the outside of the cooler during the lift and turn", async () => {
  const root = new T.Group(), actor = new T.Group(), crate = new T.Group();
  root.add(actor,crate);
  vi.spyOn(GLTFLoader.prototype,"loadAsync").mockImplementation(parseRig);
  const {scene,animations} = await parseRig("/assets/" + FISH_PORTER_MODEL);
  const clips = await streetClips(FISH_PORTER_MODEL,scene,animations);
  const porter = bindPorter(actor,scene,clips,crate);
  const mesh = scene.getObjectByProperty("isSkinnedMesh",true) as T.SkinnedMesh;
  const g = mesh.geometry, w = g.getAttribute("skinWeight"), j = g.getAttribute("skinIndex");
  const owners = Array.from({length:w.count},(_,i) => {
    const slot = [0,1,2,3].reduce((a,b) => w.getComponent(i,a)>w.getComponent(i,b)?a:b);
    return mesh.skeleton.bones[j.getComponent(i,slot)].name;
  });
  const sample = owners.map((_,i)=>i).filter(i=>/hand|spine|pelvis|lowerarm/.test(owners[i]));
  const v = new T.Vector3(), m = new T.Matrix4();
  const bounds = new T.Box3(new T.Vector3(-.28,0,-.185),new T.Vector3(.28,.255,.185));
  let hits = 0, worst = 0;
  // The player's approach changes the phase of the underlying idle/walk mixer.
  for(let trial=0;trial<9;trial++) for(let f=0;f<=140;f++){
    const t = f / 30, pose = liftPose(t);
    crate.position.set(pose.xBox,pose.base,pose.zBox);
    crate.rotation.y = pose.yaw;
    porter.update(1/30,t+trial*4.7,pose,"fish_vendor.01",false,null);
    root.updateMatrixWorld(true);
    m.copy(crate.matrixWorld).invert().multiply(mesh.matrixWorld);
    let left = 1, right = 1;
    for (const i of sample) {
      mesh.getVertexPosition(i,v).applyMatrix4(m);
      if(bounds.containsPoint(v)) hits++;
      if(owners[i]==="hand_l") left = Math.min(left,bounds.distanceToPoint(v));
      if(owners[i]==="hand_r") right = Math.min(right,bounds.distanceToPoint(v));
    }
    if (!pose.release) worst = Math.max(worst,left,right);
  }
  porter.dispose();
  expect(hits).toBe(0);
  expect(worst).toBeLessThan(.012);
},30_000);

it("turns the porter's real head toward each speaker after he releases the crate", async () => {
  vi.spyOn(GLTFLoader.prototype,"loadAsync").mockImplementation(parseRig);
  const world = new T.Group(), hall = new T.Group(), stall = new T.Group();
  world.add(hall,stall);
  hall.position.copy(BINH_TAY_WORKING_HALL_OFFSET);
  stall.position.set(-47.5,CURB_HEIGHT+.011,-147);
  const tick = await loadBinhTayFishWorker(hall,new AbortController().signal);
  const seller = directSeller(stall,{board:new T.Group(),pen:new T.Group(),mark:new T.Group()});
  const actor = new T.Group(), crate = new T.Group();
  stall.add(actor,crate);
  const {scene,animations} = await parseRig("/assets/" + FISH_PORTER_MODEL);
  const porter = bindPorter(actor,scene,await streetClips(FISH_PORTER_MODEL,scene,animations),crate);
  const mesh = scene.getObjectByProperty("isSkinnedMesh",true) as T.SkinnedMesh;
  const head = scene.getObjectByName("head") as T.Bone;
  const bind = mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(head)].clone().multiply(mesh.bindMatrix);
  const alex = stall.localToWorld(new T.Vector3(1.5,1.50,1.30));
  const ba = new T.Vector3(-46,CURB_HEIGHT,-144.42);
  const pose = liftPose(4);
  crate.position.set(pose.xBox,pose.base,pose.zBox);
  const eyes = new T.Vector3(), forward = new T.Vector3(), target = new T.Vector3();
  const matrix = new T.Matrix4(), previous = new T.Vector3();
  let time = 0, peak = 0;
  for (const line of ["coba.02","alex.01","fish_vendor.05","delivery.01","fish_vendor.06","alex.03"]) {
    for (let frame=0; frame<60; frame++) {
      time += 1/30;
      tick?.(11.5,time,-31.92,-81.23);
      seller.update(1/30,time,line,frame/30,false,null,alex,ba);
      const vendor = seller.eyeTarget(target);
      expect(vendor).toBeDefined();
      porter.update(1/30,time,pose,line,false,null,alex,ba,vendor);
      head.updateWorldMatrix(true,false);
      matrix.multiplyMatrices(head.matrixWorld,bind);
      forward.set(0,0,1).transformDirection(matrix);
      if (previous.lengthSq()) peak = Math.max(peak,previous.angleTo(forward));
      previous.copy(forward);
    }
    // Measure the actual face axis, not the requested target or head quaternion.
    eyes.set(.002,.84,.10).applyMatrix4(matrix);
    if (line.startsWith("alex.")) target.copy(alex);
    if (line.startsWith("coba.")) target.copy(ba).y += 1.47;
    if (line === "fish_vendor.05") crate.localToWorld(target.set(0,.25,0));
    const degrees = T.MathUtils.radToDeg(forward.angleTo(target.sub(eyes)));
    expect(degrees,line).toBeLessThan(line === "fish_vendor.05" ? 30 : 12);
  }
  expect(T.MathUtils.radToDeg(peak)).toBeLessThan(12);
  seller.dispose();
  porter.dispose();
});
