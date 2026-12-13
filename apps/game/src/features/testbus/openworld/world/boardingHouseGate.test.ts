import {describe,expect,it} from "vitest";
import * as T from "three";
import {BOARDING_GATE, constrainBoardingGateX, initialBoardingGateState, mountBoardingHouseGate, stepBoardingGate} from "./boardingHouseGate";
import {freezeStaticMatrices,mergeStaticMeshesByMaterial} from "./meshBatcher";

const x = BOARDING_GATE.x;
const z = BOARDING_GATE.z;
const ground = {y:0.16,z};

describe("boarding house gate",()=>{
  it.each([-1,1])("opens ahead of a sprint from side %s and never blocks the normal path",side=>{
    const root=new T.Group();
    const gate=mountBoardingHouseGate(root);
    let px=x+side*4.2;
    for(let i=0;i<60;i++){
      gate.step(1/60,{...ground,x:px});
      const next=px-side*8.8/60;
      const actual=gate.constrainX(px,next,z,ground.y,0.26);
      expect(actual).toBe(next);
      px=actual;
    }
    expect(Math.sign(px-x)).toBe(-side);
    gate.dispose();
  });

  it("holds for Alex in the doorway/sweep and only closes after delay and clear",()=>{
    const state=initialBoardingGateState();
    stepBoardingGate(state,1/60,{...ground,x:x+1});
    expect(state.openness).toBe(1);
    for(let i=0;i<600;i++)stepBoardingGate(state,1/60,{...ground,x:x+0.6});
    expect(state.openness).toBe(1);
    for(let i=0;i<30;i++)stepBoardingGate(state,1/60,{...ground,x:x+6});
    expect(state.openness).toBe(1);
    for(let i=0;i<80;i++)stepBoardingGate(state,1/60,{...ground,x:x+6});
    expect(state.openness).toBe(0);
  });

  it("does not open for an upstairs player or unrelated walking behind the wall",()=>{
    const state=initialBoardingGateState();
    for(let i=0;i<50;i++){
      stepBoardingGate(state,1/60,{y:3.2,z,x:x+0.3});
      stepBoardingGate(state,1/60,{...ground,z:z+2.8,x:x+0.3});
    }
    expect(state.openness).toBe(0);
  });

  it("prevents a closed threshold sweep from either side without obstructing other passages",()=>{
    const r=0.26;
    expect(constrainBoardingGateX(0,x-1,x+1,z,0.16,r)).toBeCloseTo(x-.285);
    expect(constrainBoardingGateX(0,x+1,x-1,z,0.16,r)).toBeCloseTo(x+.285);
    expect(constrainBoardingGateX(0,x+1,x-1,z,3.2,r)).toBe(x-1);
    expect(constrainBoardingGateX(0,x+1,x-1,z+2,0.16,r)).toBe(x-1);
    expect(constrainBoardingGateX(1,x+1,x-1,z,0.16,r)).toBe(x-1);
  });

  it("retains live separate inward pivots through boarding-house static batching",()=>{
    const site=new T.Group();
    const gate=mountBoardingHouseGate(site);
    const skip=(obj:T.Object3D)=>obj===gate.group;
    mergeStaticMeshesByMaterial(site,skip);
    freezeStaticMatrices(site,skip);
    const [left,right]=gate.group.children;
    const closed=[left,right].map(o=>o.localToWorld(new T.Vector3(0,1,o===left?1:-1)));
    gate.step(1/60,{...ground,x});
    expect(left.rotation.y).toBeCloseTo(Math.PI/2);
    expect(right.rotation.y).toBeCloseTo(-Math.PI/2);
    expect(left.matrixAutoUpdate&&right.matrixAutoUpdate).toBe(true);
    for(const [i,leaf] of [left,right].entries()){
      expect((leaf as T.Mesh).castShadow).toBe(false);
      const open=leaf.localToWorld(new T.Vector3(0,1,i===0?1:-1));
      expect(open.x-closed[i].x).toBeCloseTo(1);
      expect(Math.abs(open.z-z)).toBeCloseTo(BOARDING_GATE.halfOpening);
    }
    gate.dispose();
    expect(site.children).not.toContain(gate.group);
  });
});

it("allows a live operator to open the same physical gate without overriding Alex's sweep safety",()=>{
  const state=initialBoardingGateState();
  const far={x:18,y:.16,z:BOARDING_GATE.z+5};
  for(let i=0;i<20;i++)stepBoardingGate(state,.05,far,BOARDING_GATE,true);
  expect(state.openness).toBe(1);
  const inSweep={x:BOARDING_GATE.x+.1,y:.16,z:BOARDING_GATE.z};
  for(let i=0;i<40;i++)stepBoardingGate(state,.05,inSweep,BOARDING_GATE,false);
  expect(state.openness).toBe(1);
  for(let i=0;i<40;i++)stepBoardingGate(state,.05,far,BOARDING_GATE,false);
  expect(state.openness).toBe(0);
});
