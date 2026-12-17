import { describe, expect, it } from "vitest";
import { activeSaigonMap } from "./draftCityView";
import { approvedDraftPropUsage, draftPropEdits, resolveDraftProp } from "./draftGameProps";
import { boardingAlleyLayout } from "../testbus/openworld/world/boardingAlleyLayout";
import { BOARDING_GATE, initialBoardingGateState, stepBoardingGate, constrainBoardingGateX } from "../testbus/openworld/world/boardingHouseGate";

describe("approved authored props and Alex entrance",()=>{
  const map=activeSaigonMap("");
  const edits=draftPropEdits(map);
  it("preserves typed props, explicit removes, and the exact moved walls, trees and signs",()=>{
    const list=[...edits.values()];
    expect(list).toHaveLength(54);
    expect(list.filter(approvedDraftPropUsage)).toHaveLength(54);
    expect(list.filter(e=>e.after?.propKind==="street-light")).toHaveLength(35);
    expect(resolveDraftProp(map,"boulevard","bin",538,118.97910039163503)?.after?.points[0]).toEqual([538,119.07321828653212]);
    expect(list.filter(e=>!e.before&&e.after?.propKind==="tree")).toHaveLength(9);
    expect(list.filter(e=>e.after?.propKind==="sign")).toHaveLength(2);
    expect(list.find(e=>e.after?.propKind==="bench")?.after).toMatchObject({points:[[-15.61,-19.21]],propAngle:90});
    expect(resolveDraftProp(map,"alex-alley","alley-wall",8.85,-12.475)?.after?.points[0]).toEqual([10.837674298467038,-12.58858460335041]);
    expect(resolveDraftProp(map,"alex-alley","alley-wall",8.85,-10.025)?.after?.points[0]).toEqual([11.105313555166921,-9.204568738602147]);
    expect(resolveDraftProp(map,"street-mesh","tree",51.19070,-.57126)?.after?.points[0]).toEqual([30.818299563559414,-4.998990559854522]);
    expect(resolveDraftProp(map,"street-mesh","tree",29,29)).toBeDefined();
    expect(resolveDraftProp(map,"street-mesh","tree",29,29)?.after).toBeUndefined();
  });
  it("centers the gate and clips its tiled access to the inner faces without touching the base map",()=>{
    const entrance=boardingAlleyLayout(map)!;
    expect(entrance.z).toBeCloseTo(-10.896576670976279,12);
    expect(entrance.width).toBeCloseTo(3.2440158647482638,12);
    expect(entrance.includes(8,entrance.z0)).toBe(true);
    expect(entrance.includes(8,entrance.z1)).toBe(true);
    expect(entrance.includes(8,entrance.z0-.001)).toBe(false);
    expect(entrance.includes(8,entrance.z1+.001)).toBe(false);
    expect(entrance.gate.z).toBe(entrance.z);
    expect(entrance.gate.x).toBe(BOARDING_GATE.x);
    expect(boardingAlleyLayout(activeSaigonMap("?map=base"))).toBeUndefined();
    const gate=entrance.gate,state=initialBoardingGateState();
    expect(constrainBoardingGateX(state.openness,gate.x-1,gate.x+1,gate.z,.16,.26,gate)).toBeLessThan(gate.x);
    for(let i=0;i<24;i++)stepBoardingGate(state,1/60,{x:gate.x-2,z:gate.z,y:.16},gate);
    expect(constrainBoardingGateX(state.openness,gate.x-1,gate.x+1,gate.z,.16,.26,gate)).toBe(gate.x+1);
  });
});
