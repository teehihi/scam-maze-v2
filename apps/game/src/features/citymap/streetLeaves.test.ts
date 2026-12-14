import { Matrix4 } from "three";
import { expect, it } from "vitest";
import { StreetLeaves } from "./streetLeaves";
import { CURB_HEIGHT } from "../testbus/openworld/simulation/boarding";

const oak = { x:0, z:0, rx:2, rz:2 };
const breeze = { windX:1, windZ:0, windStrength:.95, cloudCover:.55, rainIntensity:0 };
function positions(leaves: StreetLeaves) {
  const m = new Matrix4();
  return Array.from({ length: leaves.mesh.count }, (_,i) => {
    leaves.mesh.getMatrixAt(i,m);
    return m.elements.slice(12,15);
  });
}
function dispose(leaves: StreetLeaves) {
  leaves.mesh.geometry.dispose();
  leaves.mesh.material.dispose();
  leaves.mesh.dispose();
}

it("lets dry leaves move downwind and holds saturated leaves on the same pavers", () => {
  const dry = new StreetLeaves([oak], () => true);
  const wet = new StreetLeaves([oak], () => true);
  dry.update(0,0,0,0,breeze);
  wet.update(0,0,0,1,breeze);
  const start = positions(wet);
  expect(start).toHaveLength(6);
  expect(positions(dry)).toEqual(start);
  for(let i=1; i<=100; i++) {
    dry.update(0,0,i*.05,0,breeze);
    wet.update(0,0,i*.05,1,breeze);
  }
  expect(positions(wet)).toEqual(start);
  const moved = positions(dry);
  expect(moved.some(([x],i)=>x>start[i][0]+.3)).toBe(true);
  expect(moved.every(([x,y,z],i)=>x>=start[i][0] && z===start[i][2] && y>CURB_HEIGHT)).toBe(true);
  dispose(dry);
  dispose(wet);
});

it("rejects gaps, uses a bounded pool and stops drawing on leaving the block", () => {
  const trees=Array.from({length:40},(_,i)=>({...oak,z:i*.1}));
  const leaves=new StreetLeaves(trees, x=>x<=0);
  leaves.update(0,0,0,0,breeze);
  expect(leaves.mesh.count).toBe(64);
  expect(leaves.mesh.visible).toBe(true);
  for(let i=1; i<=100; i++) leaves.update(0,0,i*.05,0,breeze);
  expect(positions(leaves).every(([x])=>x<=.06)).toBe(true);
  leaves.update(100,100,6,0,breeze);
  expect(leaves.mesh.count).toBe(0);
  expect(leaves.mesh.visible).toBe(false);
  dispose(leaves);
});
