// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { BOARDING_GATE, mountBoardingHouseGate } from "./boardingHouseGate";
import { HY3D_BOARDING_GATE } from "./boardingHouseGateHy3d";

const center = BOARDING_GATE.z;
const x = BOARDING_GATE.x;
// Browser loads the complete original atlas. For Node geometry tests remove
// only image references from GLTF JSON, not any mesh, UVs or original transforms.
async function loadActualMeshes() {
  const data = readFileSync("public/assets/saigon/props/boarding-house-gate-hy3d.glb");
  const jsonBytes = data.readUInt32LE(12);
  const json = JSON.parse(data.toString("utf8",20,20+jsonBytes).trim());
  expect(json.images).toHaveLength(3);
  delete json.images; delete json.textures; delete json.samplers;
  for (const mat of json.materials) {
    delete mat.normalTexture;
    delete mat.pbrMetallicRoughness?.baseColorTexture;
    delete mat.pbrMetallicRoughness?.metallicRoughnessTexture;
  }
  const jsonBuf = Buffer.from(JSON.stringify(json));
  const padded = (jsonBuf.length+3)&~3;
  const tail = data.subarray(20+jsonBytes);
  const out = Buffer.alloc(20+padded+tail.length,0x20);
  data.copy(out,0,0,20);
  out.writeUInt32LE(out.length,8); out.writeUInt32LE(padded,12);
  jsonBuf.copy(out,20); tail.copy(out,20+padded);
  const gltf = await new GLTFLoader().parseAsync(out.buffer,"");
  return gltf.scene;
}

function raysAt(model: T.Object3D, y: number, dz: number) {
  model.updateMatrixWorld(true);
  const from = new T.Vector3(x-2.0,y,center+dz);
  const to = new T.Vector3(1,0,0);
  return new T.Raycaster(from,to,0,4).intersectObject(model,true).filter(hit => hit.object.visible);
}

describe("exact morning HY3D full gate visual prototype", () => {
  it("swaps full frame and both leaves only after load; seam and passable sweep stay aligned", async () => {
    const asset = await loadActualMeshes();
    const root = new T.Group(), fallback = new T.Group();
    const dispose = vi.fn();
    const gate = mountBoardingHouseGate(root,{ legacyFrame:fallback, loadHy3d:async () => ({model:asset,dispose})});
    expect(fallback.visible).toBe(true);
    expect(gate.group.getObjectByName("HY3D_Frame")).toBeUndefined();
    expect(await gate.visualReady).toBe(true);
    expect(fallback.visible).toBe(false);
    const frame = gate.group.getObjectByName("HY3D_Frame") as T.Mesh;
    const a = gate.group.getObjectByName("Leaf_L")!, b = gate.group.getObjectByName("Leaf_R")!;
    expect(a).toBeInstanceOf(T.Mesh); expect(b).toBeInstanceOf(T.Mesh);
    root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(frame);
    expect(box.max.y).toBeCloseTo(HY3D_BOARDING_GATE.topY,3);
    const signClearance = HY3D_BOARDING_GATE.signCenterY - 0.46/2 - box.max.y;
    expect(signClearance).toBeGreaterThan(0.025);
    expect(signClearance).toBeLessThan(0.045);
    // The original GLB's lower edge now projects toward Alex in the
    // courtyard. It must not present the high rear lintel from that side.
    const vertices = frame.geometry.getAttribute("position");
    const courtyardEave = [], alleyEave = [];
    for (let i=0;i<vertices.count;i++) {
      const v = frame.localToWorld(new T.Vector3().fromBufferAttribute(vertices,i));
      if (v.y < 2.4 || Math.abs(v.z-center) > 1.15) continue;
      if (v.x > x+0.32) courtyardEave.push(v.y);
      if (v.x < x-0.32) alleyEave.push(v.y);
    }
    expect(courtyardEave.length).toBeGreaterThan(0);
    expect(alleyEave.length).toBeGreaterThan(0);
    expect(Math.max(...courtyardEave)).toBeLessThan(Math.max(...alleyEave)-0.12);
    // Reference is the 3.05m courtyard wall to the right of the gate,
    // not the taller neighboring building on the opposite side.
    courtyardEave.sort((a,b)=>a-b);
    expect(courtyardEave[Math.floor(courtyardEave.length/2)]).toBeCloseTo(3.05,1);
    expect(a.parent?.position.y).toBeCloseTo(0.187,5);
    expect(b.parent?.position.y).toBeCloseTo(0.187,5);
    // Check both sides of the gate at Alex's standing eye level, including
    // the bottom line of lettering and the sides of the blue sign.
    for (const side of [-1,1]) for (const distance of [1.7,2.6,4.1]) {
      const viewer = new T.Vector3(x+side*distance,1.81,center);
      for(const dy of [-0.175,-0.10,0,0.15]) for(const dz of [-1.04,0,1.04]) {
        const target = new T.Vector3(x+side*(HY3D_BOARDING_GATE.signEdgeOffsetX+HY3D_BOARDING_GATE.signFaceOffsetX),HY3D_BOARDING_GATE.signCenterY+(side<0?HY3D_BOARDING_GATE.signExteriorRise:0)+dy,center+dz);
        const dir = target.clone().sub(viewer);
        const panelDistance = dir.length();
        const roofHits = new T.Raycaster(viewer,dir.normalize(),0,panelDistance-0.01).intersectObject(frame);
        expect(roofHits,`sign side=${side} distance=${distance} y=${target.y} z=${dz}`).toHaveLength(0);
      }
    }
    const leftBounds = new T.Box3().setFromObject(a), rightBounds = new T.Box3().setFromObject(b);
    expect(leftBounds.max.z).toBeCloseTo(center,4);
    expect(rightBounds.min.z).toBeCloseTo(center,4);
    expect(box.min.y).toBeGreaterThanOrEqual(0.159);
    // Board-height body is blocked while closed, including a closed sweep.
    expect(raysAt(gate.group,0.8,0)).not.toHaveLength(0);
    expect(gate.constrainX(x-1,x+1,center,0.16,0.235)).toBeCloseTo(x-0.26);
    // Under the actual collision release point the 1.5m center corridor is
    // physically clear across both directions and feet / torso / head heights.
    for (let i=0;i<14;i++) gate.step(1/60,{x:x-2.7,z:center,y:0.16});
    expect(gate.constrainX(x-1,x+1,center,0.16,0.235)).toBeCloseTo(x-0.26);
    gate.step((0.86001-14*3.65/60)/3.65,{x:x-2.7,z:center,y:0.16});
    expect(gate.constrainX(x-1,x+1,center,0.16,0.235)).toBe(x+1);
    for (const z of [-0.75,-0.50,0,0.50,0.75]) {
      for (const y of [0.204,0.32,0.78,1.35,1.81,2.2]) {
        expect(raysAt(gate.group,y,z)).toHaveLength(0);
      }
    }
    gate.dispose(); expect(dispose).toHaveBeenCalledOnce();
  });

  it("does not snap shut on late visual arrival, and keeps fallback on missing artist data", async () => {
    const fresh = await loadActualMeshes();
    const root = new T.Group(), legacy = new T.Group();
    const gate = mountBoardingHouseGate(root,{legacyFrame:legacy,loadHy3d:async () => ({model:fresh,dispose(){}})});
    gate.step(1/60,{x,z:center,y:0.16});
    expect(await gate.visualReady).toBe(true);
    expect(gate.group.getObjectByName("Leaf_L")?.parent?.rotation.y).toBeCloseTo(Math.PI/2);
    expect(gate.group.getObjectByName("Leaf_R")?.parent?.rotation.y).toBeCloseTo(-Math.PI/2);
    gate.dispose();
    const safe = mountBoardingHouseGate(root,{legacyFrame:legacy,loadHy3d:async () => { throw new Error("offline"); }});
    legacy.visible=true;
    expect(await safe.visualReady).toBe(false);
    expect(legacy.visible).toBe(true);
    expect(safe.group.getObjectByName("BoardingGate: left leaf")).toBeDefined();
    safe.dispose();
  });
});
