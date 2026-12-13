// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import * as T from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { loadLandlordEarbuds } from "./landlordPersonalProps";
import { createLandlordCourtyard } from "./landlordCourtyard";

async function loadActor(useDirectorClone = false) {
  // Only suppress image decode; the approved C mesh, joints and weights are unchanged.
  const bytes = readFileSync("public/assets/testbus/ow/models/npc-tuan.optimized.glb");
  const end = 20 + bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString("utf8", 20, end));
  gltf.materials = gltf.materials.map(() => ({}));
  bytes.fill(32, 20, end);
  Buffer.from(JSON.stringify(gltf)).copy(bytes, 20);
  const { scene: source } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(bytes).buffer, "");
  const scene = useDirectorClone ? cloneSkinned(source) : source;
  const head = scene.getObjectByName("head")!;
  const body = scene.getObjectsByProperty("isSkinnedMesh", true)
    .find(o => (o as T.SkinnedMesh).geometry.getAttribute("position").count === 19485) as T.SkinnedMesh;
  const release = loadLandlordEarbuds(head);
  const pair = head.getObjectByName("Tuan_InEarPair") as T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
  return { scene,head,body,pair,release };
}

it("keeps both earpieces on the actual ear skin through head turns without a separate asset", async () => {
  const { scene,head,body,pair,release } = await loadActor();
  expect(pair.skeleton).toBe(body.skeleton);
  expect(pair.material.emissive.getHex()).toBe(0);
  expect(pair.material.roughness).toBeGreaterThan(.3);
  expect(pair.geometry.index!.count / 3).toBeLessThan(2000);
  const at = (obj: T.SkinnedMesh, vertex: number) => obj.localToWorld(obj.getVertexPosition(vertex, new T.Vector3()));
  const pos = pair.geometry.getAttribute("position");
  for (const pitch of [0, .47, -.15]) {
    head.rotation.set(pitch, pitch * .8, pitch * .25);
    scene.updateMatrixWorld(true);
    for (const [sign, vertex] of [[1,9485],[-1,12991]]) {
      const canal = at(body, vertex);
      let tip = -1, end = -1, front = -1;
      for (let i=0; i<pos.count; i++) {
        const x = sign * pos.getX(i);
        if (x < 0) continue;
        if (tip === -1 || x < sign * pos.getX(tip)) tip = i;
        if (end === -1 || pos.getY(i) < pos.getY(end)) end = i;
        if (front === -1 || x > sign * pos.getX(front)) front = i;
      }
      const inlet = at(pair, tip);
      expect(inlet.distanceTo(canal)).toBeLessThan(.008);
      const ear = head.worldToLocal(canal);
      expect(sign * head.worldToLocal(inlet).x).toBeLessThan(sign * ear.x);
      expect(sign * head.worldToLocal(at(pair, front)).x).toBeGreaterThan(sign * ear.x);
      expect(pos.getY(end)).toBeLessThan(pos.getY(front) - .012);
      expect(pos.getZ(end)).toBeGreaterThan(pos.getZ(front) + .003);
      expect(sign * (pos.getX(end) - pos.getX(front))).toBeLessThan(0);
    }
  }
  release!();
  expect(head.getObjectByName("Tuan_Earbuds")).toBeUndefined();
  expect(scene.getObjectByName("head")).toBe(head);
});

it.each([false,true])("keeps the pinching hand visible and refits the bud before responding (story clone %s)", async useDirectorClone => {
  const { scene,pair,release } = await loadActor(useDirectorClone);
  const parts = (scene.getObjectsByProperty("isSkinnedMesh", true) as T.SkinnedMesh[]).filter(m=>m!==pair);
  // Warm the source at rest, like a cached draw before the hand reaches up.
  scene.updateMatrixWorld(true);
  for (const part of parts) part.computeBoundingSphere();
  const originalBounds = parts.map(p=>p.boundingSphere);
  const root=new T.Group();
  root.position.set(19.3,.21,-8.77);
  root.rotation.y=-2.38;
  root.add(scene);
  const courtyard=createLandlordCourtyard(root,scene,false)!;
  expect(parts).toHaveLength(5);
  parts.forEach((part,i)=>{
    expect(part.frustumCulled).toBe(true);
    expect(part.boundingSphere).not.toBe(originalBounds[i]);
  });
  const held=scene.getObjectByName("Tuan_RightEarbud_InGrip") as T.Mesh;
  const alex=root.localToWorld(new T.Vector3(.5,1.61,1.8));
  const tick=(t:number,conversation=false)=>{
    courtyard.update(1/60,t,conversation,conversation,alex,14,0,0,undefined,undefined,{kind:"call",seconds:t});
    root.updateMatrixWorld(true);
  };
  const at=(obj:T.Mesh,index:number)=>obj.localToWorld(obj.getVertexPosition(index,new T.Vector3()));
  const home=()=>at(pair,pair.userData.rightEar.a);
  const anchor=()=>at(held,0);
  const hand=scene.getObjectByName("hand_r")!;
  expect(held.parent).toBe(hand);
  expect(held.visible).toBe(false);
  // Simulate restoring a save while the bud is already in his fingers.
  tick(4.25);
  expect(held.visible).toBe(true);
  expect(pair.geometry.drawRange.count).toBe(pair.geometry.index!.count/2);
  expect(anchor().distanceTo(home())).toBeGreaterThan(.12);
  const points=Array.from({length:held.geometry.attributes.position.count},(_,i)=>at(held,i));
  for(const name of ["thumb","index"]) {
    const bone=hand.getObjectByName(`tuan_${name}_03_r`) as T.Bone;
    let nearest=Infinity;
    scene.traverse(mesh=>{
      if(!(mesh instanceof T.SkinnedMesh)||mesh===pair)return;
      const id=mesh.skeleton.bones.indexOf(bone);
      const {skinIndex,skinWeight}=mesh.geometry.attributes;
      for(let i=0;i<skinIndex.count;i++)for(let j=0;j<4;j++) {
        if(skinIndex.getComponent(i,j)!==id||skinWeight.getComponent(i,j)<.85)continue;
        // A desk-height cached bound used to cull the whole raised hand
        // in a close-up while the pinched object remained visible.
        const pad=mesh.getVertexPosition(i,new T.Vector3());
        expect(mesh.boundingSphere.containsPoint(pad)).toBe(true);
        mesh.localToWorld(pad);
        for(const point of points)nearest=Math.min(nearest,pad.distanceTo(point));
      }
    });
    expect(nearest,name).toBeLessThan(.0012);
  }
  const pinch=hand.worldToLocal(anchor());
  for(let i=256;i<370;i++) {
    tick(i/60);
    if(held.visible)expect(hand.worldToLocal(anchor()).distanceTo(pinch)).toBeLessThan(.00001);
  }
  expect(held.visible).toBe(false);
  expect(pair.geometry.drawRange.count).toBe(pair.geometry.index!.count);
  tick(9.1);
  expect(held.visible).toBe(false);
  tick(4.5);tick(4.52,true);
  expect(held.visible).toBe(true);
  for(let i=272;i<335;i++)tick(i/60,true);
  expect(held.visible).toBe(false);
  expect(pair.geometry.drawRange.count).toBe(pair.geometry.index!.count);
  courtyard.dispose(); release!();
  expect(held.parent).toBeNull();
  parts.forEach((part,i)=>expect(part.boundingSphere).toBe(originalBounds[i]));
});
