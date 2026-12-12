// @vitest-environment node
import * as T from "three";
import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {FISH_PORTER_MODEL,liftPose,setFishSlipGrip} from "./fishDelivery";

describe("Scene 02 seafood porter",()=>{
  it("ships a distinct textured, skinned worker with the two-handed UE rig",()=>{
    expect(FISH_PORTER_MODEL).toBe("saigon/binh-tay/fixtures/fish-porter.optimized.glb");
    const bytes=readFileSync(`public/assets/${FISH_PORTER_MODEL}`);
    expect(bytes.length).toBeLessThan(750_000);
    const header=JSON.parse(bytes.toString("utf8",20,20+bytes.readUInt32LE(12)));
    const bones=new Set(header.skins[0].joints.map((id:number)=>header.nodes[id].name));
    for(const name of ["pelvis","spine_02","head","hand_l","hand_r","foot_l","foot_r"])expect(bones.has(name)).toBe(true);
    expect(header.materials[0].pbrMetallicRoughness.baseColorTexture.index).toBe(0);
    const prim=header.meshes[0].primitives[0];
    expect(prim.attributes.TEXCOORD_0).toBeTypeOf("number");
    expect(prim.attributes.JOINTS_0).toBeTypeOf("number");
    expect(header.accessors[prim.indices].count/3).toBe(28_500);
  });
  it("lifts and rotates the cargo between deck and stack, instead of teleporting it",()=>{
    const deck=liftPose(0), lift=liftPose(.85), half=liftPose(1.5), land=liftPose(4);
    expect(lift.base-deck.base).toBeGreaterThan(.10);
    expect(half.yaw).toBeGreaterThan(land.yaw);
    expect(land.zBox).toBeGreaterThan(deck.zBox);
    expect(land.base).toBeCloseTo(.56);
  });
});

it("keeps the seller's supporting palm flush beneath the slip through board turns", () => {
  const root = new T.Group();
  root.position.set(-47.5, .2, -147);
  const board = new T.Group();
  board.position.set(.2, 1, -.1);
  root.add(board);
  const wrist = new T.Vector3(), grip = new T.Quaternion();
  for (const yaw of [-.93, -3.57, -4.97]) {
    board.rotation.set(-.44, yaw, 0, "YXZ");
    setFishSlipGrip(board, wrist, grip);
    const onBoard = (x: number, y: number, z: number) =>
      board.worldToLocal(new T.Vector3(x, y, z).applyQuaternion(grip).add(wrist));
    // Highest knuckle and farthest fingertip of the loaded striped-boots rig.
    // Board underside is -.006 m; keep it within a few mm of the palm.
    const palm = onBoard(-.01, .055, -.0174);
    expect(palm.y).toBeLessThan(-.006);
    expect(palm.y).toBeGreaterThan(-.020);
    const finger = onBoard(-.013, .1192, .013);
    expect(Math.abs(finger.x)).toBeLessThan(.1095);
    expect(Math.abs(finger.z)).toBeLessThan(.1425);
    expect(finger.y).toBeLessThan(-.006);
    expect(finger.z).toBeGreaterThan(palm.z);
  }
});
