// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { CURB_HEIGHT } from "../simulation/boarding";
import { fitSaigonStreetPerson, planSaigonStreetPeople, SAIGON_STREET_PEOPLE } from "./saigonStreetPeople";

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
  it("never uses the explicitly excluded coffee-vendor model", () => {
    expect(SAIGON_STREET_PEOPLE).toHaveLength(11);
    expect(SAIGON_STREET_PEOPLE.every(person => !person.model.includes("ca-phe"))).toBe(true);
  });

  it("uses only authored secondary pads or rejects placement if both are obstructed", () => {
    const [actor] = SAIGON_STREET_PEOPLE, wall = (pad:readonly number[]) =>
      ({ x0:pad[0]-.1,x1:pad[0]+.1,z0:pad[1]-.1,z1:pad[1]+.1 });
    const [first,second] = actor.pads;
    const leftTip = wall([first[0]-.66, first[1]]);
    expect(planSaigonStreetPeople([leftTip]).find(s=>s.person.key===actor.key)?.pad).toBe(second);
    const place = planSaigonStreetPeople([]).find(s=>s.person.key===actor.key);
    expect(place?.pad).toBe(first);
    expect(planSaigonStreetPeople([wall(first),wall(second)]).find(s=>s.person.key===actor.key)).toBeUndefined();
  });

  it("decodes all exact game GLBs with grounded, non-skating stationary poses", async () => {
    const root = new URL("../../../../../public/assets/saigon/local-people/", import.meta.url);
    for (const person of SAIGON_STREET_PEOPLE) {
      const bytes=readFileSync(new URL(person.model+".glb",root));
      expect(bytes.length).toBeLessThan(1_100_000);
      const { scene,animations } = await actualGeometry(bytes);
      expect(animations).toHaveLength(0);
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
