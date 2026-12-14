// @vitest-environment node
import { expect, it, vi } from "vitest";
import * as T from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { activeSaigonMap } from "../../../citymap/draftCityView";
import { boardingAlleyLayout } from "../world/boardingAlleyLayout";
import { BOARDING_GATE } from "../world/boardingHouseGate";
import { buildBoardingHouse, FLOOR2_Y, STAIR } from "../world/boardingHouse";
import { CURB_HEIGHT, rect, toLocal } from "./boarding";
import { STORY_NPC_MAP } from "../../../../game/narrative/chapter1/storyCast";
import { createLandlordNavigation, landlordFootGroundAt, type LandlordPlace, type LandlordPoint } from "./landlordNavigation";

function mix(a:LandlordPoint,b:LandlordPoint,t:number) {
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
}

it.each([BOARDING_GATE, boardingAlleyLayout(activeSaigonMap(""))!.gate])(
  "reaches all 462/14 destinations both ways with gate z=$z", gate=>{
    const nav=createLandlordNavigation({gate});
    const places=Object.keys(nav.points) as LandlordPlace[];
    for (const from of places) for (const to of places) {
      const path=nav.route(from,to);
      expect(path,from+" → "+to).not.toBeNull();
      let p:LandlordPoint=nav.points[from];
      for (const next of path!) {
        expect(nav.clear(p,next)).toBe(true);
        expect(next.x).toBeGreaterThan(gate.x+.45);
        const half=mix(p,next,.45);
        expect(nav.route(half,to)?.[0]).toEqual(next);
        expect(nav.route(half,from)?.[0]).toEqual(p);
        p=next;
      }
      expect(p).toEqual(nav.points[to]);
    }
  });

it("clears the desk via its short side, not through the worktop",()=>{
  const {points,route,clear}=createLandlordNavigation();
  const anchor=STORY_NPC_MAP.landlord_q10.worldAnchor!;
  expect(points.desk).toEqual({x:anchor.x,y:anchor.y,z:anchor.z});
  expect(clear(points.desk,points.yard)).toBe(false);
  const path=route("desk","yard")!;
  const step=toLocal(path[0],anchor);
  expect(step.x).toBeGreaterThan(.70);
  expect(step.z).toBeLessThan(0);
  expect(path[0].z).toBeLessThan(-6.81-.27);
  expect(route("yard","desk")!.at(-2)).toEqual(path[0]);
});

it("uses the ramp to the upstairs hallway, and inspects 6.08 from outside",()=>{
  const {points,route,clear}=createLandlordNavigation();
  const path=route("parking","room")!;
  const foot=path.indexOf(points.stairs);
  expect(foot).toBeGreaterThan(0);
  expect(path[foot+1]).toBe(points.landing);
  expect(path[foot+2]).toBe(points.hall);
  expect(path.at(-1)).toEqual({x:26.2,y:3.2,z:-13.97});
  expect(clear(points.yard,points.hall)).toBe(false);
  for(let i=0;i<=STAIR.steps;i++) {
    const p=mix(points.stairs,points.landing,i/STAIR.steps);
    expect(p.y).toBeCloseTo(CURB_HEIGHT+(FLOOR2_Y-CURB_HEIGHT)*(p.x-STAIR.xBottom)/(STAIR.xTop-STAIR.xBottom));
    if (i<STAIR.steps) expect(route(p,"room")![0]).toBe(points.landing);
  }
  expect(route({x:26.2,y:.16,z:-13.97},"room")).toBeNull();
});

it("rejects a live gate sweep, waits without a shortcut, then resumes",()=>{
  let moving=false;
  const {route,points,clear}=createLandlordNavigation({gateOpen:()=>moving});
  const path=route("gate","stairs")!;
  moving=true;
  expect(clear(points.gate,path[0])).toBe(false);
  expect(route("desk","stairs")).toBeNull();
  expect(route("yard","gate")).not.toBeNull();
  moving=false;
  expect(route(points.gate,"stairs")).toEqual(path);
  expect(clear(points.gate,{...points.gate,x:12.9})).toBe(false);
});

it("routes around new ground props and never jumps to an unreachable goal",()=>{
  const blockers:ReturnType<typeof rect>[]=[];
  const {route,points}=createLandlordNavigation({blockers});
  const path=route("yard","parking")!;
  blockers.push(rect(21.4,-10.55,.25,.25));
  const alternate=route("yard","parking");
  expect(alternate).not.toBeNull();
  expect(alternate).not.toEqual(path);
  blockers.push(rect(points.parking.x,points.parking.z,.2,.2));
  expect(route("yard","parking")).toBeNull();
  expect(route("hall","room")).not.toBeNull();
});

it("leaves from the withdrawn seat and resumes a saved sidestep without restarting at the seated pose",()=>{
  const nav=createLandlordNavigation();
  const {yaw}=STORY_NPC_MAP.landlord_q10.worldAnchor!;
  const home=nav.points.desk;
  const side=nav.route("desk","parking")![0];
  for(const offset of [-.30,-.20,-.095,-.01]){
    const lead={...home,x:home.x+Math.sin(yaw)*offset,z:home.z+Math.cos(yaw)*offset};
    for (let i=0;i<10;i++){
      const at=mix(lead,side,i/10);
      expect(nav.route(at,"parking")?.[0]).toBe(side);
      expect(nav.route(at,"desk")).toEqual([home]);
      expect(nav.clear(at,lead)).toBe(true);
    }
  }
});

// Build the actual Chapter 1 collider arrays. Skip canvas/texture and plant
// rendering, and stub only GLB visuals, not the placement or collider code.
vi.mock("../world/pbrTextures",()=> {
  const paint=()=>new T.MeshStandardMaterial();
  return {createCeramicTilePBR:paint,createCorrugatedTinPBR:paint,
    createWorldFacadePBR:paint,createWeatheredStuccoPBR:paint};
});
vi.mock("../world/exteriorFinishes", () => ({
  enamelledSteel: (m: T.MeshStandardMaterial) => m,
  stainedOak: () => new T.MeshStandardMaterial(),
}));
vi.mock("../world/foliageAndProps",()=>({buildRealisticPottedPlants:()=>{}}));
vi.mock("./scene-kit",async original=>{
  const paint=()=>new T.MeshBasicMaterial();
  return {...await original<typeof import("./scene-kit")>(),label:paint,textLabel:paint,contactMaterial:paint};
});

it("keeps every route valid after 462/14's live ground solids receive the parked GLBs",async()=>{
  const load=vi.spyOn(GLTFLoader.prototype,"loadAsync").mockImplementation(async url=>{
    if(String(url).includes("boarding-house-gate"))throw Error("use legacy gate visual");
    const scene=new T.Group();
    scene.add(new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()));
    return {scene} as GLTF;
  });
  try {
    const house=buildBoardingHouse(new T.Scene(),undefined,true);
    const initial=house.solidsGround.length;
    const nav=createLandlordNavigation({gate:house.entrance?.gate,blockers:house.solidsGround});
    await vi.waitFor(()=>expect(house.solidsGround.length).toBe(initial+7));
    const places=Object.keys(nav.points) as LandlordPlace[];
    for(const from of places) for(const to of places) {
      expect(nav.route(from,to),from+" → "+to).not.toBeNull();
    }
    let a:LandlordPoint=nav.points.desk;
    for(const b of nav.route("desk","room")!) {
      for (let frame=0;frame<100;frame++) {
        if(!nav.clear(mix(a,b,frame/100),mix(a,b,(frame+1)/100))) {
          throw Error("Small walk step rejected on "+JSON.stringify([a,b,frame]));
        }
      }
      a=b;
    }
    house.dispose();
  } finally {
    load.mockRestore();
  }
});


it("keeps standing turn behind the desktop and samples all 18 physical step blocks",()=>{
  const nav=createLandlordNavigation();
  const anchor=STORY_NPC_MAP.landlord_q10.worldAnchor!;
  const corner=toLocal(nav.route("desk","yard")![0],anchor);
  expect(corner.z).toBeLessThan(-.19);
  const mid=(STAIR.z0+STAIR.z1)/2, run=(STAIR.xTop-STAIR.xBottom)/STAIR.steps;
  expect(landlordFootGroundAt(STAIR.xBottom-.24,mid)).toBe(CURB_HEIGHT);
  for(let i=0;i<STAIR.steps;i++){
    expect(landlordFootGroundAt(STAIR.xBottom+(i+.5)*run,mid))
      .toBeCloseTo(CURB_HEIGHT+(FLOOR2_Y-CURB_HEIGHT)*(i+1)/STAIR.steps,7);
  }
  expect(landlordFootGroundAt(STAIR.xTop+.24,mid)).toBe(FLOOR2_Y);
  expect(landlordFootGroundAt(STAIR.xTop,mid+2)).toBeUndefined();
});

it("separates the landing from the storeroom directly beneath it, including the approach",()=>{
  const nav=createLandlordNavigation();
  const p=nav.points.storage;
  // Same sandal X/Z, two different walkable surfaces.
  expect(landlordFootGroundAt(p.x,p.z)).toBe(FLOOR2_Y);
  expect(landlordFootGroundAt(p.x,p.z,FLOOR2_Y)).toBe(FLOOR2_Y);
  expect(landlordFootGroundAt(p.x,p.z,p.y)).toBeUndefined();
  for(const sample of nav.route("desk","storage")!) {
    expect(landlordFootGroundAt(sample.x,sample.z,sample.y)??sample.y).toBe(sample.y);
  }
});
