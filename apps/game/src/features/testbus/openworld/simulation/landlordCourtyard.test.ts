// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { STORY_NPC_MAP } from "../../../../game/narrative/chapter1/storyCast";
import { LANDLORD_COFFEE, createSipTarget } from "./landlordCoffee";
import { createLandlordCourtyard } from "./landlordCourtyard";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { createLandlordMobility } from "./landlordMobility";
import { LANDLORD_KEY_FACING } from "./landlordKeys";
import { LANDLORD_STOREROOM, mountLandlordStoreroom } from "../world/landlordStoreroom";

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

it("seats Tuấn behind his desk and keeps the ledger still while the drawer and door move independently", async () => {
  const parent = new T.Group(), root = new T.Group(), model = await loadLandlord();
  root.position.set(anchor.x, anchor.y, anchor.z);
  root.rotation.y = anchor.yaw;
  root.add(model);
  parent.add(root);
  const scene = createLandlordCourtyard(root, model)!;
  const get = (name: string) => root.getObjectByName(name)!;
  const position = (name: string) => root.worldToLocal(get(name).getWorldPosition(new T.Vector3()));
  const chair = new T.Box3().setFromObject(get("Tuan_CourtyardChair"), true);
  const desk = get("Tuan_CourtyardDesk");
  const drawer = get("Tuan_DeskDrawer"), door = get("Tuan_CupboardDoor");
  const deskBox = new T.Box3().setFromObject(desk, true);
  expect(chair.min.y).toBeCloseTo(anchor.y, 3);
  expect(deskBox.max.y - anchor.y).toBeCloseTo(.777, 3);
  expect(deskBox.max.z).toBeLessThan(-7.05); // clear of the notice board
  expect(deskBox.max.x).toBeLessThan(19.975); // clear of the nearest scooter
  expect(scene.eyeHeight).toBeGreaterThan(1.1);
  expect(scene.eyeHeight).toBeLessThan(1.36);
  expect(position("thigh_l").y).toBeCloseTo(0.52, 1);
  const feet = ["foot_l", "foot_r"].map(position);
  for (const foot of feet) expect(foot.z).toBeGreaterThan(0.19);
  const alex = root.localToWorld(new T.Vector3(0.65, 1.57, 1.6));
  const ledger = get("Tuan_RentLedger"), ledgerPosition = ledger.position.clone();
  expect(ledgerPosition.y).toBeGreaterThan(.777);
  const drawerZ = drawer.position.z;

  // Use the same world-space aim path as the in-game interaction.
  const rayOrigin = (height: number) => desk.localToWorld(new T.Vector3(-.387, height, -.51));
  const direction = (height: number) => desk.localToWorld(new T.Vector3(-.387, height, 0)).sub(rayOrigin(height)).normalize();
  expect(scene.findPart(rayOrigin(.657), direction(.657))).toBe("drawer");
  expect(scene.findPart(rayOrigin(.27), direction(.27))).toBe("door");
  expect(scene.toggle("drawer")).toBe(true);
  for (let frame = 0; frame < 35; frame++) scene.update(.05, frame * .05, true, true, alex);
  expect(drawer.position.z).toBeLessThan(drawerZ - .3);
  expect(door.rotation.y).toBe(0);
  expect(scene.toggle("door")).toBe(true);
  for (let frame = 0; frame < 35; frame++) scene.update(.05, frame * .05, false, false);
  expect(door.rotation.y).toBeCloseTo(Math.PI / 2, 3);
  expect(desk.worldToLocal(ledger.getWorldPosition(new T.Vector3())).y).toBeGreaterThan(.777);
  expect(ledger.position).toEqual(ledgerPosition);
  expect(position("foot_l").distanceTo(feet[0])).toBeLessThan(.001);
  expect(position("foot_r").distanceTo(feet[1])).toBeLessThan(.001);
  // At rest he uses one hand at desk height, not a rigid cross-body reach.
  for (let frame = 0; frame < 50; frame++) scene.update(.04, 4.10, false, false);
  expect(position("Tuan_WhitePhone").distanceTo(position("hand_l"))).toBeLessThan(.105);
  expect(position("hand_r").y).toBeGreaterThan(.777);
  expect(position("hand_r").y).toBeLessThan(.86);
  expect(position("hand_r").x).toBeLessThan(-.10);
  expect(get("Tuan_RubberSandals").children).toHaveLength(2);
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
    for (const [station, y, z] of [[0.22, 0.115, 0.115], [0.35, 0.065, 0.065], [0.44, 0.055, 0.055], [0.56, 0.035, 0.036]]) {
      const box = new T.Box3();
      model.traverse((mesh) => {
        if (!(mesh instanceof T.SkinnedMesh)) return;
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
          if (Math.abs(side * point.x - station) < 0.014 && point.y > 1.21 && point.y < 1.5) box.expandByPoint(point);
        }
      });
      const size = box.getSize(point);
      expect(size.y).toBeGreaterThan(y);
      expect(size.z).toBeGreaterThan(z);
    }
  }
});

it("moves the matching chair, shoes and seated actor before the cabinet swings into their space", async () => {
  const root = new T.Group(), model = await loadLandlord();
  root.add(model);
  const scene = createLandlordCourtyard(root, model, false, undefined, -.61)!;
  const chair = root.getObjectByName("Tuan_CourtyardChair")!;
  const door = root.getObjectByName("Tuan_CupboardDoor")!;
  const sandals = root.getObjectByName("Tuan_RubberSandals")!;
  const start = { chair: chair.position.z, model: model.position.z };
  scene.toggle("door");
  scene.update(.10, 0, false);
  expect(chair.position.z).toBeLessThan(start.chair - .04);
  expect(model.position.z - start.model).toBeCloseTo(chair.position.z - start.chair, 5);
  expect(sandals.position.z).toBeCloseTo(chair.position.z - start.chair, 5);
  expect(door.rotation.y).toBe(0);
  for (let frame = 0; frame < 55; frame++) scene.update(.05, frame * .05, false);
  expect(door.rotation.y).toBeCloseTo(Math.PI / 2, 3);
  expect(chair.position.z).toBeLessThan(start.chair - .29);
  scene.toggle("door");
  const moved = chair.position.z;
  scene.update(.1, 1, false);
  expect(chair.position.z).toBe(moved);
  for (let frame = 0; frame < 72; frame++) scene.update(.05, frame * .05, false);
  expect(door.rotation.y).toBe(0);
  expect(chair.position.z).toBeCloseTo(start.chair, 4);
  expect(model.position.z).toBeCloseTo(start.model, 4);
  scene.dispose();
});

it("supports both skinned heels and toes and keeps the molded straps outside the instep", async () => {
  const root = new T.Group(), model = await loadLandlord();
  root.add(model);
  const court = createLandlordCourtyard(root, model, false)!;
  root.updateMatrixWorld(true);
  const slides = root.getObjectByName("Tuan_RubberSandals")!;
  const ray = new T.Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const point = new T.Vector3(), local = new T.Vector3();
  for (const [i, shoe] of slides.children.entries()) {
    const [sole, strap] = shoe.children;
    const bounds = new T.Box3().setFromObject(sole, true);
    expect(bounds.min.y).toBeCloseTo(0, 5);
    expect(bounds.max.y).toBeLessThan(.013);
    let toe = -Infinity, heel = Infinity, underStrap = 0, nearestStrap = Infinity;
    model.traverse(node => {
      if (!(node instanceof T.SkinnedMesh)) return;
      for (let j = 0; j < node.geometry.attributes.position.count; j++) {
        node.getVertexPosition(j, point).applyMatrix4(node.matrixWorld);
        if (point.y > .09 || (point.x < 0) !== (i === 1)) continue;
        ray.ray.origin.set(point.x, .16, point.z);
        expect(ray.intersectObject(sole).length).toBeGreaterThan(0);
        shoe.worldToLocal(local.copy(point)); // millimetres, positive z towards toes
        toe = Math.max(toe, local.z);
        heel = Math.min(heel, local.z);
        if (local.z < 39 || local.z > 96 || point.y <= bounds.max.y) continue;
        const clearance = ray.intersectObject(strap)[0].point.y - point.y;
        nearestStrap = Math.min(nearestStrap, clearance);
        underStrap++;
      }
    });
    expect(underStrap).toBeGreaterThan(40);
    expect(nearestStrap).toBeGreaterThan(.0005);
    expect(nearestStrap).toBeLessThan(.006);
    const shape = new T.Box3().setFromBufferAttribute((sole as T.Mesh).geometry.attributes.position as T.BufferAttribute);
    expect(shape.max.z - toe).toBeLessThan(16);
    expect(heel - shape.min.z).toBeLessThan(16);
  }
  court.dispose();
});

it("clears the physical iPhone glass while tapping, hovering, and returning from the smoking gesture", async () => {
  const root = new T.Group(), model = await loadLandlord();
  root.position.set(anchor.x,anchor.y,anchor.z);
  root.rotation.y = anchor.yaw;
  root.add(model);
  const court = createLandlordCourtyard(root, model, false)!;
  const mount = root.getObjectByName("Tuan_PhoneGrip")!;
  const phone = root.getObjectByName("Tuan_WhitePhone")!;
  // Normalize the real phone mesh exactly as the renderer does; omit only
  // textures in the test. Checking a proxy plane would miss asset changes.
  const bytes = readFileSync("public/assets/3d/optimized/call-phone.optimized.glb");
  const end = 20 + bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString("utf8", 20, end));
  json.materials = json.materials.map(() => ({}));
  const metadata = Buffer.from(JSON.stringify(json));
  bytes.fill(32, 20, end);
  metadata.copy(bytes, 20);
  const { scene: handset } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer, "");
  const bbox = new T.Box3().setFromObject(handset, true);
  const ratio = .150 / (bbox.max.y - bbox.min.y);
  handset.scale.multiplyScalar(ratio);
  handset.position.addScaledVector(bbox.getCenter(new T.Vector3()), -ratio);
  const axis = new T.Group();
  axis.rotation.y = Math.PI;
  axis.add(handset);
  axis.updateWorldMatrix(true, true);
  const glass = new T.Box3().setFromObject(handset.getObjectByName("CallPhoneFront")!, true);
  phone.userData.tapGlass = {front: glass.max.z, minX: glass.min.x, maxX: glass.max.x, minY: glass.min.y, maxY: glass.max.y};
  const probes: Array<[T.SkinnedMesh, Array<[number, boolean]>]> = [];
  model.traverse(object => {
    if (!(object instanceof T.SkinnedMesh)) return;
    const names = object.skeleton.bones.map(bone => bone.name);
    const ids = object.geometry.getAttribute("skinIndex");
    const weight = object.geometry.getAttribute("skinWeight");
    const vertices: Array<[number, boolean]> = [];
    for (let i=0; i<ids.count; i++) {
      let digit=0, index=0;
      for (let k=0; k<4; k++) {
        const name=names[ids.getComponent(i,k)];
        const w=weight.getComponent(i,k);
        if (/^tuan_(thumb|index|middle|ring|pinky)_0[123]_[lr]$/.test(name)) digit+=w;
        if (/^tuan_index_0[123]_r$/.test(name)) index+=w;
      }
      if (digit > .20) vertices.push([i,index > .20]);
    }
    if (vertices.length) probes.push([object,vertices]);
  });
  expect(probes.reduce((n,[,p])=>n+p.length,0)).toBeGreaterThan(3000);
  const into = new T.Matrix4(), view = new T.Matrix4(), point = new T.Vector3();
  let closest=Infinity;
  const penetration: [number, number, number][] = [];
  // 60 samples/s, including the two times when the right hand travels
  // between mouth and lap. Index must approach but not enter the housing.
  for (let i=0; i<52*60; i++) {
    court.update(1/60,i/60,false,false);
    // SkinnedMesh.updateMatrixWorld refreshes attached-mode inverse binds.
    root.updateMatrixWorld(true);
    view.copy(phone.matrixWorld).invert();
    for (const [mesh,verts] of probes) {
      into.multiplyMatrices(view,mesh.matrixWorld);
      for (const [j,index] of verts) {
        mesh.getVertexPosition(j,point).applyMatrix4(into);
        if (Math.abs(point.x)>.034 || Math.abs(point.y)>.073 ||
            Math.hypot(Math.max(0,Math.abs(point.x)-.029),Math.max(0,Math.abs(point.y)-.068))>.005) continue;
        const depth=point.z-glass.max.z;
        if (index && depth>-.02) closest=Math.min(closest,depth);
        if (depth<-.0009 && point.z>-.0015 && penetration.length<8) penetration.push([i,j,depth]);
      }
    }
    expect(mount.getWorldPosition(point).distanceTo(phone.getWorldPosition(new T.Vector3()))).toBeLessThan(1e-6);
  }
  expect(penetration).toEqual([]);
  expect(closest).toBeGreaterThanOrEqual(0);
  expect(closest).toBeLessThan(.00020);
  court.dispose();
}, 20000);

it("keeps a real belly-to-desk gap through the seated routine and Alex engagement", async () => {
  const root = new T.Group(), model = await loadLandlord();
  root.position.set(anchor.x,anchor.y,anchor.z);
  root.rotation.y = anchor.yaw;
  root.add(model);
  const court = createLandlordCourtyard(root, model, false)!;
  const desk = root.getObjectByName("Tuan_CourtyardDesk")!;
  const front = desk.position.z - .30;
  const body = model.getObjectsByProperty("isSkinnedMesh",true) as T.SkinnedMesh[];
  const positions = body.map(mesh => {
    const ids=mesh.geometry.getAttribute("skinIndex"),w=mesh.geometry.getAttribute("skinWeight");
    const verts: number[] = [];
    for(let i=0;i<ids.count;i++){
      let major=0;
      for(let k=1;k<4;k++)if(w.getComponent(i,k)>w.getComponent(i,major))major=k;
      if (/^(pelvis|spine_0[123])$/.test(mesh.skeleton.bones[ids.getComponent(i,major)].name)) verts.push(i);
    }
    return {mesh,verts};
  });
  expect(positions.reduce((sum,{verts})=>sum+verts.length,0)).toBeGreaterThan(300);
  const p=new T.Vector3();
  const player=root.localToWorld(new T.Vector3(-.6,1.6,1.35));
  for(const t of [0,.95,2.8,4,6.65,14,25.5,35,41])for(const engaged of [false,true]){
    for(let i=0;i<40;i++)court.update(1/30,t,engaged,engaged,engaged?player:undefined);
    root.updateMatrixWorld(true);
    let gap=Infinity;
    for(const {mesh,verts} of positions)for(const i of verts){
      mesh.getVertexPosition(i,p);mesh.localToWorld(p);root.worldToLocal(p);
      if(p.y>.61&&p.y<.87&&Math.abs(p.x-desk.position.x)<.615)gap=Math.min(gap,front-p.z);
    }
    expect(gap).toBeGreaterThan(.08);
    expect(gap).toBeLessThan(.12);
  }
  court.dispose();
}, 20000);

it("brings the right forearm within tabletop tolerance without going through it", async () => {
  const root = new T.Group(), model = await loadLandlord();
  root.position.set(anchor.x,anchor.y,anchor.z);
  root.rotation.y = anchor.yaw;
  root.add(model);
  const court = createLandlordCourtyard(root, model, false)!;
  const desk = root.getObjectByName("Tuan_CourtyardDesk")!;
  const top = new T.Box3().setFromObject(desk,true).max.y-anchor.y;
  const probes: Array<[T.SkinnedMesh, number[]]> = [];
  model.traverse(node=>{
    if(!(node instanceof T.SkinnedMesh))return;
    const joints=node.geometry.getAttribute("skinIndex"),weights=node.geometry.getAttribute("skinWeight"),ids:number[]=[];
    for(let i=0;i<joints.count;i++){
      let fore=0;
      for(let j=0;j<4;j++){
        const name=node.skeleton.bones[joints.getComponent(i,j)].name;
        if(name==="lowerarm_r"||/^tuan_fore_twist_[123]_r$/.test(name))fore+=weights.getComponent(i,j);
      }
      if(fore>.6)ids.push(i);
    }
    if(ids.length)probes.push([node,ids]);
  });
  expect(probes.reduce((a,[,ids])=>a+ids.length,0)).toBeGreaterThan(250);
  const p=new T.Vector3();
  let closest=Infinity;
  for(const t of [.3,.95,1.8,4,4.8,6.65,12.2]) {
    for(let i=0;i<40;i++)court.update(1/30,t,false,false);
    root.updateMatrixWorld(true);
    for(const [node,ids] of probes)for(const i of ids){
      node.getVertexPosition(i,p);node.localToWorld(p);root.worldToLocal(p);
      if(Math.abs(p.x-desk.position.x)>.62||Math.abs(p.z-desk.position.z)>.30)continue;
      closest=Math.min(closest,p.y-top);
    }
  }
  expect(closest).toBeGreaterThan(-.0007);
  expect(closest).toBeLessThan(.003);
  court.dispose();
},20000);

it("turns only one blade in the lock and keeps the spare keys outside the door",async()=>{
  const root=new T.Group(), model=await loadLandlord(), rest=cloneSkinned(model);
  root.add(model);
  const scene=createLandlordCourtyard(root,model,false)!;
  const body=createLandlordMobility(model,rest,{walkSpeedAt:()=>1});
  const storage=mountLandlordStoreroom(new T.Scene());
  root.position.set(...LANDLORD_STOREROOM.approach);
  root.rotation.y=LANDLORD_KEY_FACING;
  const spare=root.getObjectByName("Tuan_LooseKeys")!;
  const stem=root.getObjectByName("Tuan_ActiveKeyBlade")!;
  const observer=new T.Vector3(20.73,1.71,-11.89);
  const keyhole=storage.keyholeWorld();
  for(const lockBeat of [1.08,1.25,1.45,5.33,5.45,5.64]){
    body.apply({mode:"idle",quiet:true,groundY:root.position.y});
    scene.animateAway("idle",1,1/30,lockBeat,false,false,observer,1,0,undefined,undefined,
      {carrying:true,keyhole,seatBeat:0,lowering:false,lockBeat});
    root.updateWorldMatrix(true,true);
    const tip=stem.localToWorld(new T.Vector3(0,-.026,0)).sub(keyhole);
    expect(stem.visible).toBe(true);
    expect(tip.x).toBeCloseTo(-.006,2);
    expect(Math.hypot(tip.y,tip.z)).toBeLessThan(.004);
    const box=new T.Box3().setFromObject(spare,true);
    expect(box.min.x).toBeGreaterThan(keyhole.x);
    expect(box.min.y).toBeLessThan(keyhole.y-.10);
  }
  storage.dispose();body.dispose();scene.dispose();
});

it("keeps the parked coffee outside Tuấn’s actual skin while listening, answering, browsing and reaching for the keys", async () => {
  const root = new T.Group(), model = await loadLandlord();
  root.add(model);
  const scene = createLandlordCourtyard(root, model)!;
  const alex = new T.Vector3(0, 1.55, 1.6);
  const cup = root.getObjectByName("Tuan_CaPheSuaDa")!;
  const home = cup.position.clone();
  // Conservative bounds include the protruding straw, rim, lid and droplets.
  // Bone/prop origins were clear even when the posed palm passed through the drink.
  const bounds = new T.Box3().setFromObject(cup, true).expandByScalar(.002);
  for (const name of ["Tuan_RentLedger", "Tuan_RoomKeys"]) {
    const prop = root.getObjectByName(name)!;
    expect(bounds.intersectsBox(new T.Box3().setFromObject(prop, true)), name).toBe(false);
  }
  const vertex = new T.Vector3(), centre = new T.Vector3();
  const phone = root.getObjectByName("Tuan_WhitePhone")!;
  const skins: T.SkinnedMesh[] = [];
  model.traverse(child => { if (child instanceof T.SkinnedMesh) skins.push(child); });
  expect(skins.length).toBeGreaterThan(0);
  for (let frame = 0; frame <= 168; frame++) {
    const speaking = frame >= 24 && frame < 80;
    const engaged = frame < 80;
    scene.update(1/24, frame/24, speaking, engaged, engaged ? alex : undefined, 12, 0, 0,
      speaking ? (frame-24)/24 : undefined, speaking ? "m03.s03.landlord.03" : undefined,
      undefined, frame > 144 ? { carrying:false, lowering:false, seatBeat:(frame-144)/24, lockBeat:-1 } : undefined);
    if (frame % (frame > 144 ? 2 : 8) !== 0) continue;
    root.updateMatrixWorld(true);
    expect(cup.position).toEqual(home);
    expect(bounds.distanceToPoint(phone.getWorldPosition(centre))).toBeGreaterThan(.090);
    for (const skin of skins) {
      for (let v = 0; v < skin.geometry.attributes.position.count; v++) {
        skin.getVertexPosition(v, vertex).applyMatrix4(skin.matrixWorld);
        if (bounds.containsPoint(vertex)) throw Error(`Coffee intersects ${skin.name} at frame ${frame}`);
      }
    }
  }
  scene.dispose();
});

function contactSkin(model: T.Object3D) {
  const skins: { mesh: T.SkinnedMesh; hand: number[]; region: number[] }[] = [];
  const gripRegions = ["hand_r", "thumb", "index", "middle", "ring", "pinky"];
  model.traverse(mesh => {
    if (!(mesh instanceof T.SkinnedMesh)) return;
    const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
    const hand: number[] = [], region: number[] = [];
    for (let i=0;i<position.count;i++) {
      let best = 0;
      for (let j=1;j<4;j++) {
        if (skinWeight.getComponent(i,j)>skinWeight.getComponent(i,best)) best=j;
      }
      const bone = mesh.skeleton.bones[skinIndex.getComponent(i,best)].name;
      if (/^(tuan_(thumb|index|middle|ring|pinky)|hand_|lowerarm_|tuan_fore_twist_)/.test(bone)) {
        hand.push(i);
        region.push(bone.endsWith("_r") ? gripRegions.findIndex(k=>bone.includes(k)) : -1);
      }
    }
    if (hand.length) skins.push({mesh,hand,region});
  });
  expect(skins.length).toBeGreaterThan(0);
  return { skins, gripRegions };
}

function cupGap(point:T.Vector3) {
  // Conservative tapered envelope including the narrower base and raised lip.
  const radius = point.y>.100 ? .0398 : .029+T.MathUtils.clamp((point.y-.002)*.0088/.099,0,.0088);
  return Math.max(Math.hypot(point.x,point.z)-radius,-point.y,point.y-.109);
}

it("holds the cup clear of palm and forearm, targets the straw and returns to its dock", async () => {
  const root = new T.Group(), model = await loadLandlord();
  root.add(model);
  const thumbChain = [1, 2, 3].map(j => model.getObjectByName(`tuan_thumb_0${j}_r`)!);
  const thumbFlex = thumbChain.slice(1).map((bone, i) => ({
    bone,
    inverseBind: bone.quaternion.clone().invert(),
    inwardAxis: new T.Vector3().crossVectors(
      (thumbChain[i + 2]?.position ?? bone.position).clone().normalize(),
      new T.Vector3(-.21, -.73, -.64),
    ).normalize(),
  }));
  const jointDelta = new T.Quaternion(), imaginary = new T.Vector3();

  const scene = createLandlordCourtyard(root, model)!;
  const cup = root.getObjectByName("Tuan_CaPheSuaDa")!;
  const phone = root.getObjectByName("Tuan_WhitePhone")!;
  const head = model.getObjectByName("head")!;
  const target = createSipTarget(model,head);
  const home = cup.position.clone(), previous = home.clone();
  const point = new T.Vector3(), tip = new T.Vector3(), mouth = new T.Vector3();
  const glass = new T.Box3(new T.Vector3(-.040,0,-.040),new T.Vector3(.040,.190,.040));
  const { skins, gripRegions } = contactSkin(model);
  const desk = root.getObjectByName("Tuan_CourtyardDesk")!;
  const right = model.getObjectByName("hand_r")!;
  const prevWrist=new T.Vector3(), wrist=new T.Vector3(), inverse=new T.Matrix4();
  const ledger=root.getObjectByName("Tuan_RentLedger")!;
  ledger.updateWorldMatrix(true,false);
  const toBook=ledger.matrixWorld.clone().invert();
  const ledgerBounds=new T.Box3(new T.Vector3(-.153,-.018,-.104),new T.Vector3(.153,.009,.104));
  const mid = new T.Vector3(), digitClearance=new Float64Array(gripRegions.length);
  const wristInCup=new T.Vector3();
  const fps=60;
  for (let frame = 0; frame <= Math.ceil(LANDLORD_COFFEE.duration*fps); frame++) {
    const t = frame/fps;
    scene.update(1/fps,t,false,false,undefined,12,0,0,undefined,undefined,{ kind:"coffee", seconds:t });
    root.updateMatrixWorld(true);
    expect(cup.position.distanceTo(previous)*fps).toBeLessThan(.80);
    previous.copy(cup.position);
    expect(cup.position.y).toBeGreaterThanOrEqual(home.y);
    expect(glass.distanceToPoint(cup.worldToLocal(phone.getWorldPosition(point)))).toBeGreaterThan(.090);
    if (t>=2.34 && t<=3.46) {
      target(mouth);
      cup.localToWorld(tip.set(...LANDLORD_COFFEE.straw));
      expect(tip.distanceTo(mouth)).toBeLessThan(.001);
    }
    let nearest=1, aboveDesk=1, ledgerGap=1;
    inverse.copy(cup.matrixWorld).invert();
    right.getWorldPosition(wrist);
    if(frame) expect(prevWrist.distanceTo(wrist)*fps).toBeLessThan(.80);
    prevWrist.copy(wrist);
    wrist.applyMatrix4(inverse);
    digitClearance.fill(1);
    for (const {mesh,hand,region} of skins) {
      for (let k=0; k<hand.length; k++) {
        mesh.getVertexPosition(hand[k],point).applyMatrix4(mesh.matrixWorld);
        mid.copy(point).sub(desk.position);
        aboveDesk=Math.min(aboveDesk,Math.max(Math.abs(mid.z)-.30,Math.abs(mid.x)-.62,point.y-home.y));
        ledgerGap=Math.min(ledgerGap,ledgerBounds.distanceToPoint(mid.copy(point).applyMatrix4(toBook)));
        point.applyMatrix4(inverse);
        const gap=cupGap(point);
        nearest=Math.min(nearest,gap);
        if(region[k]>=0) digitClearance[region[k]]=Math.min(digitClearance[region[k]],gap);
      }
    }
    expect(nearest, `hand / cup at ${t}`).toBeGreaterThan(0);
    expect(aboveDesk, `hand / desk at ${t}`).toBeGreaterThan(0);
    expect(ledgerGap, `hand / ledger at ${t}`).toBeGreaterThan(0);
    if (t>=1.16 && t<=4.64) {
      const tipJoint = thumbChain[2].getWorldPosition(mid).applyMatrix4(inverse);
      expect(tipJoint.y, "thumb lies beside the upper wall").toBeGreaterThan(.070);
      expect(tipJoint.y, "thumb stays below the rim").toBeLessThan(.091);
      expect(tipJoint.z, "thumb opposes the index across the cup").toBeLessThan(-.025);
      if(t<1.16+1/fps) wristInCup.copy(wrist);
      expect(wrist.distanceTo(wristInCup)).toBeLessThan(.0001);
      // Test direction in the bind-local hinge plane, not the absolute
      // Euler angle (which can report a backwards curl for a mirrored rig).
      for (const [i, { bone, inwardAxis, inverseBind }] of thumbFlex.entries()) {
        jointDelta.copy(inverseBind).multiply(bone.quaternion);
        const bend = 2 * Math.atan2(imaginary.set(jointDelta.x, jointDelta.y, jointDelta.z).dot(inwardAxis), jointDelta.w);
        expect(bend, `${bone.name} inward at ${t}`).toBeGreaterThan(.14);
        expect(bend, `${bone.name} hinge limit at ${t}`).toBeLessThan(i === 0 ? .45 : .34);
      }
      for(const [i,name] of gripRegions.entries()) {
        expect(digitClearance[i], `${name} grip at ${t}`).toBeLessThan(.001);
      }
    }
  }
  expect(cup.position).toEqual(home);
  scene.dispose();
},15000);

it.each([-1,1])("keeps the actual hands off the desk and out of the cup when Alex approaches on side %i", async flank => {
  const root = new T.Group(), model = await loadLandlord();
  root.add(model);
  const scene = createLandlordCourtyard(root, model)!;
  const { skins } = contactSkin(model);
  const alex = new T.Vector3(flank*1.3,1.55,.78);
  const cup = root.getObjectByName("Tuan_CaPheSuaDa")!;
  const desk = root.getObjectByName("Tuan_CourtyardDesk")!;
  const home = cup.position.clone();
  const inverse = new T.Matrix4(), point = new T.Vector3(), prev = new T.Vector3();
  const wrist = model.getObjectByName("hand_r")!, pos = new T.Vector3();
  const straw = new T.Line3(new T.Vector3(0,.109,0),new T.Vector3(...LANDLORD_COFFEE.straw));
  const nearest = new T.Vector3();
  const fps = 30;
  for (const [kind, arrival, end] of [
    ["coffee",0,7], ["coffee",3.7,7], ["interrupt",2.7,5],
    ["idle",0,3], ["call",0,2], ["ledger",2.1,5], ["dialogue",0,5],
  ] as const) {
    for (let j=0;j<90;j++) scene.update(1/fps,0,false,false);
    const drinking = kind==="coffee" || kind==="interrupt";
    for (let frame=0;frame<=fps*end;frame++) {
      const t=frame/fps, nearby=t>arrival, talking=(kind==="interrupt" || kind==="dialogue") && nearby;
      const action = drinking && t<LANDLORD_COFFEE.duration && !talking
        ? {kind:"coffee",seconds:t} : kind==="call" || kind==="ledger" ? {kind,seconds:t} : undefined;
      scene.update(1/fps,t,talking,talking,nearby ? alex : undefined,12,0,0,
        talking?t:undefined, talking?"m03.s03.landlord.03":undefined,action);
      root.updateMatrixWorld(true);
      wrist.getWorldPosition(pos);
      if (frame && drinking) expect(pos.distanceTo(prev)*fps,`${kind} wrist speed at ${t}`).toBeLessThan(1.1);
      prev.copy(pos);
      inverse.copy(cup.matrixWorld).invert();
      let gap=1, aboveDesk=1, strawGap=1;
      for (const {mesh,hand} of skins) for (const vertex of hand) {
        mesh.getVertexPosition(vertex,point).applyMatrix4(mesh.matrixWorld);
        aboveDesk=Math.min(aboveDesk,Math.max(Math.abs(point.z-desk.position.z)-.30,
          Math.abs(point.x-desk.position.x)-.62,point.y-home.y));
        point.applyMatrix4(inverse);
        gap=Math.min(gap,cupGap(point));
        if (point.y>.105) strawGap=Math.min(strawGap,straw.closestPointToPoint(point,true,nearest).distanceTo(point)-.0028);
      }
      expect(gap,`${kind} cup at ${t}`).toBeGreaterThan(0);
      expect(aboveDesk,`${kind} desktop at ${t}`).toBeGreaterThan(0);
      expect(strawGap,`${kind} straw at ${t}`).toBeGreaterThan(0);
    }
    expect(cup.position).toEqual(home);
  }
  scene.dispose();
},20000);
