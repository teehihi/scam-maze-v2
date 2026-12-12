// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { CURB_HEIGHT } from "../simulation/boarding";
import { bindCookService, bindCourierCall, courierApronClear, fitSaigonStreetPerson, planSaigonStreetPeople, SAIGON_STREET_PEOPLE } from "./saigonStreetPeople";

async function actualGeometry(file:Buffer) {
  const n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20,20+n).toString().trimEnd());
  for(const k of ["materials","textures","images","samplers"]) delete j[k];
  for (const mesh of j.meshes) for(const prim of mesh.primitives) delete prim.material;
  for(const key of ["extensionsUsed","extensionsRequired"]){
    if(j[key]) j[key] = j[key].filter((ext:string) => ext !== "EXT_texture_webp");
  }
  const json = Buffer.from(JSON.stringify(j)), d = Math.ceil(json.length/4) * 4;
  const bin = file.subarray(20+n), out = Buffer.alloc(20+d+bin.length,32);
  file.copy(out,0,0,20); out.writeUInt32LE(out.length,8); out.writeUInt32LE(d,12);
  json.copy(out,20); bin.copy(out,20+d);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(out).buffer, "");
}

describe("local Saigon people", () => {
  it("only registers the two approved textured HY3D people, not the placeholder pack", () => {
    expect(SAIGON_STREET_PEOPLE.map(p => p.model)).toEqual(["hy3d-courier", "hy3d-hu-tieu"]);
    expect(SAIGON_STREET_PEOPLE.every(person => !person.model.includes("ca-phe"))).toBe(true);
  });

  it("uses only authored secondary pads or rejects placement if both are obstructed", () => {
    const [actor] = SAIGON_STREET_PEOPLE, wall = (pad:readonly number[]) =>
      ({ x0:pad[0]-.1,x1:pad[0]+.1,z0:pad[1]-.1,z1:pad[1]+.1 });
    const [first,second] = actor.pads;
    const leftTip = wall([first[0] - actor.reserve[0] - .04, first[1]]);
    expect(planSaigonStreetPeople([leftTip]).find(s=>s.person.key===actor.key)?.pad).toBe(second);
    const place = planSaigonStreetPeople([]).find(s=>s.person.key===actor.key);
    expect(place?.pad).toBe(first);
    expect(planSaigonStreetPeople([wall(first),wall(second)]).find(s=>s.person.key===actor.key)).toBeUndefined();
  });

  it("decodes all exact game GLBs with grounded bind poses", async () => {
    const root = new URL("../../../../../public/assets/saigon/local-people/", import.meta.url);
    for (const person of SAIGON_STREET_PEOPLE) {
      const bytes=readFileSync(new URL(person.model+".glb",root));
      expect(bytes.length).toBeLessThan(1_100_000);
      const { scene,animations } = await actualGeometry(bytes);
      expect(animations.map(clip => clip.name)).toEqual(person.model === "hy3d-courier" ? ["CheckAndCall","PaceOnApron"] : ["CheckAndPresentBowl"]);
      const actor=fitSaigonStreetPerson(scene,person,person.pads[0])!;
      expect(actor,person.model).toBeDefined();
      const shape=new T.Box3().setFromObject(actor,true);
      const floor = CURB_HEIGHT + ("sheltered" in person ? .011 : .004);
      expect(shape.min.y,person.model).toBeCloseTo(floor, 4);
      expect(shape.max.y,person.model).toBeCloseTo(floor + person.height, 4);
      const shapeSize=shape.getSize(new T.Vector3());
      expect(shapeSize.x,person.model).toBeLessThanOrEqual(person.reserve[0]*2 + .01);
      expect(shapeSize.z,person.model).toBeLessThanOrEqual(person.reserve[1]*2 + .01);
      let draws=0;
      actor.traverse(n => { if (n instanceof T.Mesh) { draws++; expect(n.receiveShadow).toBe(true); expect(n.castShadow).toBe(false); } });
      expect(draws,person.model).toBeLessThanOrEqual(5);
    }
  });
});

describe("courier at the Bình Tây delivery bike", () => {
  const [person] = SAIGON_STREET_PEOPLE;
  const pad = person.pads[0];
  const file = new URL("../../../../../public/assets/saigon/local-people/hy3d-courier.glb",import.meta.url);
  async function fixture(clear:boolean) {
    const {scene,animations} = await actualGeometry(readFileSync(file));
    const actor = fitSaigonStreetPerson(scene,person,pad)!;
    const motion = bindCourierCall(scene,actor,animations,clear)!;
    const mesh = actor.getObjectByName("CourierMesh") as T.SkinnedMesh;
    expect(mesh.isSkinnedMesh).toBe(true);
    expect(mesh.skeleton.bones).toHaveLength(13);
    function at(t:number) {
      motion.mixer.setTime(t);
      actor.updateMatrixWorld(true);
    }
    const joint = (name:string) => mesh.skeleton.getBoneByName(name)!.getWorldPosition(new T.Vector3());
    return {actor,motion,mesh,at,joint};
  }

  it("actually raises the weighted phone to the helmet, then lowers it, even with the path blocked", async () => {
    expect(courierApronClear(person.pads[1],[])).toBe(false);
    expect(courierApronClear(pad,[{x0:-17.6,x1:-17.4,z0:-140.7,z1:-140.5}])).toBe(false);
    const {motion,mesh,at,joint} = await fixture(false);
    const {position} = mesh.geometry.attributes;
    const top = Array.from({length:position.count},(_,i)=>i)
      .filter(i=>position.getY(i)>1.22 && position.getZ(i)>.25);
    expect(top.length).toBeGreaterThan(4);
    const phoneToHead = () => {
      const target = joint("HelmetAndHead");
      const p = new T.Vector3();
      for (const i of top) p.add(mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld));
      return p.divideScalar(top.length).distanceTo(target);
    };
    at(0);
    expect(phoneToHead()).toBeGreaterThan(.35);
    const foot = joint("FootR");
    at(7);
    expect(phoneToHead()).toBeLessThan(.21);
    expect(joint("FootR").distanceTo(foot)).toBeLessThan(.001);
    at(17);
    expect(phoneToHead()).toBeGreaterThan(.35);
    motion.dispose();
  });

  it("keeps the planted shoe fixed and the full out-and-back inside the apron", async () => {
    const {motion,mesh,at,joint} = await fixture(true);
    at(0);
    const initial = joint("Pelvis");
    let previous = [joint("FootL"),joint("FootR")];
    const high = [0,0];
    let stride=0, slip=0, floorError=0;
    const swept = new T.Box3();
    for (let frame=1;frame<=540;frame++) {
      at(frame/30);
      const feet = [joint("FootL"),joint("FootR")];
      feet.forEach((p,i) => {high[i]=Math.max(high[i],p.y);});
      const lower = feet[0].y < feet[1].y ? 0 : 1;
      floorError = Math.max(floorError, Math.abs(feet[lower].y - (CURB_HEIGHT + .004 + .103)));
      slip = Math.max(slip,Math.min(...feet.map((p,i)=>p.distanceTo(previous[i]))));
      stride = Math.max(stride,initial.z-joint("Pelvis").z);
      previous=feet;
      swept.expandByObject(mesh,true);
    }
    expect(stride).toBeGreaterThan(1.32);
    expect(joint("Pelvis").distanceTo(initial)).toBeLessThan(.001);
    expect(Math.min(...high)).toBeGreaterThan(CURB_HEIGHT + .004 + .16);
    expect(slip).toBeLessThan(.002);
    expect(floorError).toBeLessThan(.002);
    expect(swept.min.x).toBeGreaterThan(pad[0]-.62);
    expect(swept.max.x).toBeLessThan(pad[0]+.62);
    expect(swept.min.z).toBeGreaterThan(pad[1]-1.95);
    expect(swept.max.z).toBeLessThan(pad[1]+.65);
    expect(swept.min.y).toBeCloseTo(CURB_HEIGHT + .004,2);
    motion.dispose();
  });
});

describe("Bình Tây hủ tiếu cook", () => {
  it("presents the bowl level, nods, then settles without moving either foot or the pot", async () => {
    const file = new URL("../../../../../public/assets/saigon/local-people/hy3d-hu-tieu.glb",import.meta.url);
    const {scene,animations} = await actualGeometry(readFileSync(file));
    const person = SAIGON_STREET_PEOPLE[1], pad = person.pads[0];
    const actor = fitSaigonStreetPerson(scene,person,pad)!;
    expect(bindCookService(scene,[])).toBeUndefined();
    const motion = bindCookService(scene,animations)!;
    const body = scene.getObjectByName("NoodleCookMesh") as T.SkinnedMesh;
    expect(body.skeleton.bones).toHaveLength(7);
    const p = body.geometry.attributes.position;
    const indices = Array.from({length:p.count},(_,i)=>i);
    const ground = indices.filter(i=>p.getY(i)<.22);
    const bowl = indices.filter(i=>p.getY(i)<.886 && p.getX(i)>.11 && p.getX(i)<.288 && p.getZ(i)>0);
    const spoon = indices.filter(i=>p.getY(i)<.64 && p.getZ(i)>.22);
    expect(ground.length).toBeGreaterThan(2000);
    expect(bowl.length).toBeGreaterThan(400);
    expect(spoon.length).toBeGreaterThan(100);
    const at = (time:number) => {
      motion.mixer.setTime(time);
      actor.updateMatrixWorld(true);
    };
    const read = (i:number) => body.getVertexPosition(i,new T.Vector3()).applyMatrix4(body.matrixWorld);
    const center = (vertices:number[]) => vertices.reduce((sum,i)=>sum.add(read(i)),new T.Vector3()).divideScalar(vertices.length);
    const head = body.skeleton.getBoneByName("CookHead")!;
    at(0);
    const rest = center(bowl), utensil = center(spoon), standing = ground.map(read);
    const rim = bowl.map(i=>read(i).sub(rest));
    let drift=0, tilt=0;
    for (let f=0;f<=312;f+=4) {
      at(f/24);
      const current = center(bowl);
      ground.forEach((i,n)=>{ drift = Math.max(drift,read(i).distanceTo(standing[n])); });
      bowl.forEach((i,n)=>{ tilt = Math.max(tilt,read(i).sub(current).distanceTo(rim[n])); });
    }
    expect(drift).toBeLessThan(.0001);
    expect(tilt).toBeLessThan(.0002);
    at(3.82);
    expect(center(bowl).y-rest.y).toBeGreaterThan(.025);
    expect(center(bowl).distanceTo(rest)).toBeGreaterThan(.05);
    expect(center(spoon).distanceTo(utensil)).toBeGreaterThan(.035);
    const upright = head.quaternion.clone();
    at(4.47);
    expect(head.quaternion.angleTo(upright)).toBeGreaterThan(.12);
    at(12.999);
    expect(center(bowl).distanceTo(rest)).toBeLessThan(.0001);
    motion.dispose();
  });
});
