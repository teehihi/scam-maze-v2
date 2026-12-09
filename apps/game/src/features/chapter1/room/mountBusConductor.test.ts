// @vitest-environment node
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountBusConductor } from "./mountBusConductor";
import { ROOM_ANCHOR } from "../../testbus/openworld/world/boardingHouse";

// Decode the existing production rig, not an approximate test skeleton.
// Only remove image/material references so this geometry test can run in Node.
async function loadConductorRig() {
  const glb = readFileSync(new URL("../../../../public/assets/saigon/bus06/conductor.glb", import.meta.url));
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.toString("utf8", 20, 20 + jsonLength));
  json.meshes.forEach((mesh: { primitives: { material?: number }[] }) => mesh.primitives.forEach(p => delete p.material));
  delete json.materials; delete json.textures; delete json.images;
  const chunk = Buffer.from(JSON.stringify(json));
  const padded = Buffer.alloc((chunk.length + 3) & ~3, 0x20);
  chunk.copy(padded);
  const header = Buffer.from(glb.subarray(0,20));
  const bin = glb.subarray(20 + jsonLength);
  const assembled = Buffer.concat([header,padded,bin]);
  assembled.writeUInt32LE(assembled.length,8);
  assembled.writeUInt32LE(padded.length,12);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(assembled.buffer.slice(assembled.byteOffset,assembled.byteOffset + assembled.byteLength) as ArrayBuffer, "");
}

afterEach(() => vi.restoreAllMocks());

describe("Chapter 1 Bus 06 onboard ticket", () => {
  it("passes the original rig’s ticket to Alex across the nonzero room/street scene origins after one fare", async () => {
    const rig = await loadConductorRig();
    vi.spyOn(GLTFLoader.prototype, "loadAsync").mockResolvedValue(rig);
    const bus = new T.Group();
    bus.position.set(48,.4,15); bus.rotation.y = .91;
    const fare = vi.fn(() => true), take = vi.fn();
    const hand=new T.Bone(), thumb=new T.Bone(), index=new T.Bone();
    thumb.position.set(0,.008,.074); index.position.set(0,-.008,.074);
    const roomScene = new T.Scene();
    const roomCamera = new T.PerspectiveCamera();
    roomScene.add(roomCamera); roomCamera.add(hand);
    hand.add(thumb,index);
    let accepting = false;
    const actor = mountBusConductor(bus,fare,{
      worldOrigin: ROOM_ANCHOR,
      begin: take,
      grip: () => accepting ? {hand,thumb,index} : null,
    });
    const passenger = {x: .65,z: -.34,seated: true};
    actor.update(.02,true,passenger);
    await Promise.resolve();
    for (let i=0; i<300; i++) actor.update(.02,true,passenger);
    expect(actor.view).toBe("offer");
    const stack = bus.getObjectByName("Bus 06 ticket stack")!;
    const sheet = bus.getObjectByName("Bus 06 ticket")!;
    expect(stack.visible).toBe(true);
    expect(sheet.visible).toBe(false);
    expect(actor.pay()).toBe(true);
    expect(actor.pay()).toBe(false);
    for (let i=0;i<21;i++) actor.update(.02,true,passenger);
    expect(sheet.visible).toBe(true);
    expect(sheet.position.distanceTo(stack.position)).toBeLessThan(.01);
    for (let i=0;i<39;i++) actor.update(.02,true,passenger);
    expect(sheet.visible).toBe(true);
    expect(sheet.position.distanceTo(stack.position)).toBeGreaterThan(.04);
    const offered = sheet.getWorldPosition(new T.Vector3());
    roomCamera.position.copy(offered).sub(ROOM_ANCHOR);
    roomCamera.rotation.y = .37;
    hand.position.set(.14,0,-.074);
    accepting=true;
    for (let i=0;i<25;i++) actor.update(.02,true,passenger);
    const rawPlayerEdge = thumb.getWorldPosition(new T.Vector3()).lerp(index.getWorldPosition(new T.Vector3()),.5);
    expect(rawPlayerEdge.distanceTo(offered)).toBeGreaterThan(20);
    const playerEdge = rawPlayerEdge.add(ROOM_ANCHOR);
    const ticketEdge = sheet.localToWorld(new T.Vector3(.058,0,0));
    expect(ticketEdge.distanceTo(playerEdge)).toBeLessThan(.011);
    expect(take).toHaveBeenCalledTimes(1);
    expect(fare).toHaveBeenCalledTimes(1);
    for (let i=0;i<30;i++) actor.update(.02,true,passenger);
    expect(sheet.visible).toBe(false);
    actor.update(.02,true,null);
    expect(actor.view).toBe(null);
    actor.dispose();
    expect(bus.children).toHaveLength(0);
    expect(roomCamera.children).toEqual([hand]);
  });
});
