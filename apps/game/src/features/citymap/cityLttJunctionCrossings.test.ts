import { collectNativeRainCovers } from "../testbus/openworld/world/cityRainShelterField";
import { parkedBinhTayColliderKind } from "../testbus/openworld/world/binhTayIndoorStalls";
import { overlapsBinhTayExpansion } from "../testbus/openworld/world/binhTayExpansionPlan";
import { BINH_TAY_WORKING_HALL_SOLIDS } from "../testbus/openworld/world/binhTayWorkingHall";
import { writeFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { buildStreet } from "../testbus/openworld/simulation/street";
import { buildSaigonDistricts } from "../testbus/openworld/world/saigonDistricts";
import { WorldStreamer } from "../testbus/openworld/world/WorldStreamer";
import { CURB_HEIGHT } from "../testbus/openworld/simulation/boarding";
import { LTT_EAST_LANDING, LTT_EAST_RAMP_HALF, LTT_EAST_ZEBRAS, lttEastJunctionHeightFraction } from "../testbus/openworld/simulation/lttMidblockCrossing";
import { SaigonTrafficManager } from "../testbus/openworld/traffic";
import { OpenWorldEngine } from "../testbus/openworld/world/OpenWorldEngine";
import { BUS06_ROUTE_EDGES } from "../testbus/openworld/traffic/busCircuit";
import { buildSaigonLayout } from "./cityLayoutData";
import { buildCitySurface, q10ApronUV } from "./citySurface";
import { BINH_TAY_KEEP_CLEAR } from "../testbus/openworld/world/binhTaySite";
import { maskDraftNativePaving } from "./draftNativePaving";
import { crosswalkStripes } from "../map-editor/crosswalk";
import { activeSaigonMap, editDraftNativeHouses, mountDraftDetails } from "./draftCityView";

const noop = () => {};
const makeCanvasContext = () => ({
  canvas: { width: 1, height: 1 },
  createRadialGradient: () => ({ addColorStop: noop }),
  createLinearGradient: () => ({ addColorStop: noop }),
  createPattern: () => null,
  fillRect: noop, strokeRect: noop, clearRect: noop, beginPath: noop, closePath: noop,
  moveTo: noop, lineTo: noop, arc: noop, rect: noop, roundRect: noop, ellipse: noop,
  quadraticCurveTo: noop, bezierCurveTo: noop, setLineDash: noop, clip: noop, arcTo: noop,
  transform: noop, setTransform: noop, fill: noop, stroke: noop, save: noop, restore: noop,
  translate: noop, rotate: noop, scale: noop, drawImage: noop, putImageData: noop,
  fillText: noop, strokeText: noop, measureText: () => ({ width: 0 }),
  getImageData: (_x: number, _y: number, width: number, height: number) => ({
    data: new Uint8ClampedArray(Math.max(1, width * height * 4)), width, height,
  }),
  createImageData: (width: number, height: number) => ({
    data: new Uint8ClampedArray(Math.max(1, width * height * 4)), width, height,
  }),
}) as unknown as CanvasRenderingContext2D;


const specs=[
  {crosswalk:"CW_LTT_32_EW",intersection:"J_LTT_32",incoming:"D32_W_WB",outgoing:"D32_W_EB",groundZ:-79},
  {crosswalk:"CW_LTT_DBP_EW",intersection:"J_LTT_DBP",incoming:"DBP_W_WB",outgoing:"DBP_W_EB",groundZ:-150},
] as const;
const build=(junctionCrossingRamps:boolean)=>{
  const scene=new THREE.Scene();
  const traffic=new SaigonTrafficManager();
  const street=buildStreet(scene,true,undefined,noop,traffic,{lttSouthSetback:true,thdLink:true,missionHouses:true,junctionCrossingRamps});
  const district=buildSaigonDistricts(scene,new WorldStreamer(),true,noop,traffic,undefined,{cityExpansion:true,horizon:false,deferOptionalLife:true,junctionCrossingRamps});
  scene.updateMatrixWorld(true);
  return {scene,street,district,traffic};
};
type Fixture=ReturnType<typeof build>;
const cast=(root:THREE.Object3D,x:number,z:number,y=.25)=>new THREE.Raycaster(
  new THREE.Vector3(x,y,z),new THREE.Vector3(0,-1,0),
).intersectObject(root,true);
const solver=Object.getOwnPropertyDescriptor(OpenWorldEngine.prototype,"getFloorHeight")!.value as
  (this:{cityExpansion:boolean;districts:Fixture["district"];cityPedestrianGround?:()=>undefined},x:number,z:number,curY:number)=>number;
const newFloor=(fixture:Fixture,x:number,z:number)=>solver.call({cityExpansion:true,districts:fixture.district},x,z,0);
const safeRound=(n:number)=>Math.round(n*100000)/100000;
const p=LTT_EAST_LANDING;

describe("native Lý Thái Tổ east T-junction landings",()=>{
  let before:Fixture, after:Fixture;
  beforeAll(()=>{
    vi.spyOn(THREE.FileLoader.prototype,"load").mockImplementation(function(this:THREE.FileLoader){return this;});
    vi.spyOn(HTMLCanvasElement.prototype,"getContext").mockImplementation(((kind:string)=>kind==="2d"?makeCanvasContext():null) as typeof HTMLCanvasElement.prototype.getContext);
    before=build(false);after=build(true);
  },60_000);
  afterAll(()=>{
    for(const f of [before,after]){f?.district.dispose();f?.street.dispose();}
    vi.restoreAllMocks();
  });
  it("replaces only the four curb lip pockets and matches real game feet and east-branch asphalt",()=>{
    const old=before.scene.getObjectByName("ltt-native-pavement")!;
    const live=after.scene.getObjectByName("ltt-native-pavement")!;
    const meshes=(root:THREE.Object3D)=>{let count=0;root.traverse(o=>{if(o instanceof THREE.Mesh)count++;});return count;};
    expect(meshes(live)).toBe(meshes(old));
    expect(meshes(after.scene.getObjectByName("SaigonOpenWorldDistricts")!)).toBe(meshes(before.scene.getObjectByName("SaigonOpenWorldDistricts")!));
    for(const j of LTT_EAST_ZEBRAS){
      for(const side of [-1,1])for(const lateral of [-.55,-.18,0,.18,.55])for(const inset of [.07,.44,1.13,1.61]){
        const x=p.x+lateral,z=j.z+side*(p.roadHalfWidth+inset);
        expect(cast(old,x,z)[0]?.point.y).toBeCloseTo(CURB_HEIGHT,4);
        expect(cast(live,x,z)[0]?.point.y).toBeCloseTo(newFloor(after,x,z),4);
      }
      for(const side of [-1,1]){
        const face=j.z+side*p.roadHalfWidth;
        expect(cast(live,p.x,face+side*.01)[0]?.point.y).toBeLessThan(.002);
        for(const x of [p.x-.53,p.x+.53]){
          const from=new THREE.Vector3(x,.04,face-side*.35);
          const faceRay=new THREE.Raycaster(from,new THREE.Vector3(0,0,side),0,.5);
          expect(faceRay.intersectObject(live,true).some(h=>Math.abs(h.point.z-face)<.0001)).toBe(true);
        }
        const lipRay=new THREE.Raycaster(new THREE.Vector3(p.x,.04,face-side*.35),new THREE.Vector3(0,0,side),0,.36);
        expect(lipRay.intersectObject(live,true)).toHaveLength(0);
        for(const x of [4.83,6.24]){
          const z=face+side*1.19;
          expect(cast(live,x,z)[0]?.point.y).toBeCloseTo(CURB_HEIGHT,4);
          expect(newFloor(after,x,z)).toBeCloseTo(CURB_HEIGHT,4);
        }
      }
      for(const x of [p.x,18,80,j.endX-.25])for(const d of [-5.7,-2.6,2.6,5.7]){
        expect(cast(after.scene,x,j.z+d,.007).some(hit=>Math.abs(hit.point.y-.002)<.00001)).toBe(true);
        expect(newFloor(after,x,j.z+d)).toBe(0);
      }
      expect(lttEastJunctionHeightFraction(j.endX+.01,j.z)).toBeUndefined();
    }
  },30_000);
  it("keeps a swept avatar clear on the 0.8m passage and preserves buildings, signals, bus lines and approach limits",()=>{
    expect(after.street.solids).toEqual(before.street.solids);
    expect(after.street.layoutSolids).toEqual(before.street.layoutSolids);
    expect(after.district.solids).toEqual(before.district.solids);
    const broad=after.street.layoutSolids.concat(after.district.solids).filter(b=>b.x1-b.x0>=3.5&&b.z1-b.z0>=3.5);
    const city=buildSaigonLayout(broad);
    const solids=[...after.street.solids,...after.district.solids,...city.buildings.filter(b=>!b.walkable)];
    const a=after.traffic.graph,b=before.traffic.graph;
    expect(Array.from(a.edges.values())).toEqual(Array.from(b.edges.values()));
    expect(Array.from(a.crosswalks.values())).toEqual(Array.from(b.crosswalks.values()));
    for (const id of BUS06_ROUTE_EDGES) expect(a.edges.get(id)).toEqual(b.edges.get(id));
    for(const [i,j] of LTT_EAST_ZEBRAS.entries()){
      const spec=specs[i],blockers=solids.filter(q=>q.x0<p.x+.45&&q.x1>p.x-.45&&q.z0<j.z+8&&q.z1>j.z-8);
      const stops=a.intersections.get(spec.intersection)!;
      expect(stops).toEqual(b.intersections.get(spec.intersection));
      const incoming=a.edges.get(spec.incoming)!.end,outgoing=a.edges.get(spec.outgoing)!.start;
      expect(incoming).toEqual({x:8.6,z:spec.groundZ});
      expect(incoming.x-(p.x+p.stripeHalfWidth)).toBeGreaterThan(1.3);
      expect(outgoing.x).toBe(8.6);
      expect(a.crosswalks.get(spec.crosswalk)).toMatchObject({a:{x:p.x,z:j.z+6.2},b:{x:p.x,z:j.z-6.2},halfWidth:1.6});
      const poles=(f:Fixture)=>f.scene.getObjectByName("signals-"+spec.intersection)!.children.map(o=>[o.name,o.position.toArray(),o.rotation.y]);
      expect(poles(after)).toEqual(poles(before));
      for(const x of [p.x-.12,p.x,p.x+.12])for(let k=0;k<=308;k++){
        const z=j.z+(k-154)*.05;
        expect(blockers.some(q=>q.x0<x+.26&&q.x1>x-.26&&q.z0<z+.26&&q.z1>z-.26),`avatar at ${x}, ${z}`).toBe(false);
        const y=newFloor(after,x,z);
        if(k>0)expect(Math.abs(y-newFloor(after,x,z-.05))).toBeLessThan(.006);
      }
    }
  });
  it("extends just the existing two crossings on verified asphalt, below the incoming vehicle stop",()=>{
    function trace(f:Fixture,j:typeof LTT_EAST_ZEBRAS[number],extended:boolean){
      const stripes:number[][]=[];
      for(let k=-5;k<=5;k++){
        const center=j.z+k*p.stripeSpacing;
        const dx=p.stripeHalfWidth;
        const [lo,hi]=[center-p.stripeDepth/2,center+p.stripeDepth/2];
        // Probe both long ends and the full width of the separately drawn stripe.
        for(const x of [p.x-dx+.015,p.x,p.x+dx-.015])for(const z of [lo+.01,center,hi-.01]){
          const hits=cast(f.scene,x,z,.010);
          expect(hits.some(h=>Math.abs(h.point.y-.002)<.00002)).toBe(true);
          expect(hits.some(h=>Math.abs(h.point.y-.009)<.00002)).toBe(extended||Math.abs(k)<=4);
        }
        if(extended||Math.abs(k)<=4)stripes.push([p.x-dx,p.x+dx,lo,hi]);
      }
      return stripes;
    }
    const audit=LTT_EAST_ZEBRAS.map((j,i)=>({
      ...j, x:p.x, incomingX:after.traffic.graph.edges.get(specs[i].incoming)!.end.x,
      pavement:[j.z-p.roadHalfWidth,j.z+p.roadHalfWidth],
      beforeStripes:trace(before,j,false),afterStripes:trace(after,j,true),
      oldAtFace:[-1,1].map(side=>cast(before.scene.getObjectByName("ltt-native-pavement")!,p.x,j.z+side*6.01)[0].point.y),
      afterAtFace:[-1,1].map(side=>cast(after.scene.getObjectByName("ltt-native-pavement")!,p.x,j.z+side*6.01)[0].point.y),
      landingX:[p.x-LTT_EAST_RAMP_HALF,p.x+LTT_EAST_RAMP_HALF],
      landingDepth:p.rampDepth, curb:CURB_HEIGHT, sweepingSamples:927,
      heightProfile:Array.from({length:309},(_,k)=>{
        const z=j.z+(k-154)*.05;
        return [safeRound(z),Math.abs(k*.05-7.7)<p.roadHalfWidth?0:CURB_HEIGHT,safeRound(newFloor(after,p.x,z))];
      }),
    }));
    if(process.env.SCAMMAZE_LTT_JUNCTION_JSON)writeFileSync(process.env.SCAMMAZE_LTT_JUNCTION_JSON,JSON.stringify(audit,null,2));
  },30_000);
});


it("does not retain district infill triangles in the edited alley beside the curved glass house", () => {
  const scene = new THREE.Scene();
  const file = vi.spyOn(THREE.FileLoader.prototype,"load").mockImplementation(function(this:THREE.FileLoader){return this;});
  const canvas = vi.spyOn(HTMLCanvasElement.prototype,"getContext").mockImplementation(((kind:string)=>kind==="2d"?makeCanvasContext():null) as typeof HTMLCanvasElement.prototype.getContext);
  const district = buildSaigonDistricts(scene,new WorldStreamer(),true,noop,new SaigonTrafficManager(),undefined,
    {cityExpansion:true,horizon:false,deferOptionalLife:true,useApprovedSaigonMap:true});
  try {
    const plan=activeSaigonMap("")!;
    expect(plan.edits.find(e=>e.id==="base:building:2486")?.after).toBeUndefined();
    const visibleRoofAt = () => {
      scene.updateMatrixWorld(true);
      return new THREE.Raycaster(new THREE.Vector3(21,28,12),new THREE.Vector3(0,-1,0),0,25)
        .intersectObject(district.root,true).some(({object})=>{
          for(let node:THREE.Object3D|null=object; node; node=node.parent) if(!node.visible)return false;
          return true;
        });
    };
    expect(visibleRoofAt()).toBe(true);
    const applied=editDraftNativeHouses([district.root],plan);
    expect(applied.matched.has("base:building:2486")).toBe(true);
    expect(visibleRoofAt()).toBe(false);
    applied.dispose();
    expect(visibleRoofAt()).toBe(true);
  } finally {
    district.dispose();
    canvas.mockRestore();
    file.mockRestore();
  }
},30_000);


it("clears real walking colliders for deleted native lots without removing other overlapping fixtures", () => {
  const removed = {x0:14.9,x1:27.1,z0:6.4,z1:17.6};
  const originalMoved = {x0:20,x1:23,z0:20,z1:24};
  const moved = {...originalMoved,x0:19,x1:22};
  const protectedWall = {...removed}; // Equal geometry is not equal fixture identity.
  const fixture = {solidsGround:[removed,originalMoved,protectedWall]};
  const revert=OpenWorldEngine.prototype.patchAuthoredGround.call(fixture as unknown as OpenWorldEngine,
    new Map([[removed,null],[originalMoved,moved]]));
  expect(fixture.solidsGround).toHaveLength(2);
  expect(fixture.solidsGround[0]).toBe(moved);
  expect(fixture.solidsGround[1]).toBe(protectedWall);
  revert();
  expect(fixture.solidsGround[0]).toBe(removed);
  expect(fixture.solidsGround[1]).toBe(originalMoved);
  expect(fixture.solidsGround[2]).toBe(protectedWall);
});


it("renders the saved zebra only, preserving the next junction's native paint and ramps", () => {
  const scene = new THREE.Scene();
  const file = vi.spyOn(THREE.FileLoader.prototype,"load").mockImplementation(function(this:THREE.FileLoader){return this;});
  const canvas = vi.spyOn(HTMLCanvasElement.prototype,"getContext").mockImplementation(((kind:string)=>kind==="2d"?makeCanvasContext():null) as typeof HTMLCanvasElement.prototype.getContext);
  const traffic=new SaigonTrafficManager();
  const street=buildStreet(scene,true,undefined,noop,traffic,{useApprovedSaigonMap:true,missionHouses:true,marketWestMouths:true,lttSouthSetback:true,thdLink:true,pasteurThroughRoad:true});
  const district=buildSaigonDistricts(scene,new WorldStreamer(),true,noop,traffic,undefined,
    {cityExpansion:true,horizon:false,deferOptionalLife:true,useApprovedSaigonMap:true});
  try {
    scene.updateMatrixWorld(true);
    const paintAt=(x:number,z:number,y:number) => cast(scene,x,z,.02).some(hit=>Math.abs(hit.point.y-y)<.00002);
    expect(paintAt(5.6,-76,.009)).toBe(false);
    expect(paintAt(5.6,-147,.009)).toBe(true); // Unedited east crosswalk.
    for (const z of [-76,-96,-147]) expect(paintAt(-6.4,z,.006)).toBe(false);
    for(const z of [-76,-147]) expect(paintAt(5.6,z,.002)).toBe(true);
    const plan=activeSaigonMap("")!;
    const mask=maskDraftNativePaving([street.environment,district.root],plan);
    const edits=plan.edits.filter(e=>e.after?.kind==="crosswalk");
    const streetPaint=new THREE.MeshStandardMaterial();
    const details=mountDraftDetails(scene,{...plan,edits},()=>0);
    details.bindStreet({crossingPaint:streetPaint});
    scene.updateMatrixWorld(true);
    const paint=scene.getObjectByName("saigon-draft-review-details")!;
    const total=edits.reduce((n,e)=>n+crosswalkStripes(e.after!.points).length,0);
    expect(paint.children.length).toBeLessThan(total);
    expect(paint.children.every(m=>m instanceof THREE.InstancedMesh && m.receiveShadow && m.material===streetPaint)).toBe(true);
    expect(paint.children.reduce((sum,m)=>sum+(m as THREE.InstancedMesh).count,0)).toBe(total);
    const rail=scene.getObjectByName("ltt-median")!;
    const east=scene.getObjectByName("crosswalk:CW_LTT_DBP_EW")!;
    expect(cast(east,5.6,-147,.02)[0].object.userData.keepDraftNative).toBe(true);
    expect(cast(rail,-6.4,-110,1.5).length).toBeGreaterThan(0);
    for(const {after:f} of edits){
      for(const [a,b] of crosswalkStripes(f!.points)){
        const hit=cast(paint,(a[0]+b[0])/2,(a[1]+b[1])/2,.05)[0];
        expect(hit?.point.y).toBeCloseTo(.025,4);
      }
    }
    for(const z of [-64.58,-84.02,-155.85,-138.54]){
      for(const dz of [-1.49,0,1.49])for(const dx of [-.24,0,.24]){
        expect(cast(rail,-6.4+dx,z+dz,1.5)).toHaveLength(0);
      }
      const intruders=[...street.solids,...district.solids].filter(s=>
        s.x0<1.2 && s.x1> -13.55 && s.z0<z+1.5 && s.z1>z-1.5);
      expect(intruders,z.toString()).toHaveLength(0);
    }
    details.stop();
    mask.dispose();
  } finally {
    district.dispose();
    street.dispose();
    canvas.mockRestore();
    file.mockRestore();
  }
},30_000);

it("opens the saved alley mouth and gives each boulevard sidewalk exactly one owner", () => {
  const before = new THREE.Scene();
  const after = new THREE.Scene();
  const file = vi.spyOn(THREE.FileLoader.prototype,"load").mockImplementation(function(this:THREE.FileLoader){return this;});
  const canvas = vi.spyOn(HTMLCanvasElement.prototype,"getContext").mockImplementation(((kind:string)=>kind==="2d"?makeCanvasContext():null) as typeof HTMLCanvasElement.prototype.getContext);
  const buildDistrict = (scene:THREE.Scene,useApprovedSaigonMap:boolean) => buildSaigonDistricts(
    scene,new WorldStreamer(),true,noop,new SaigonTrafficManager(),undefined,
    {cityExpansion:true,horizon:false,deferOptionalLife:true,useApprovedSaigonMap},
  );
  const original = buildDistrict(before,false), live = buildDistrict(after,true);
  try {
    before.updateMatrixWorld(true);after.updateMatrixWorld(true);
    const surface=buildCitySurface(buildSaigonLayout([]),{draftPavement:activeSaigonMap("")!.pavement});
    const red=live.root.getObjectByName("boulevard-red-remainders")!;
    expect(red).toBeDefined();
    const receivers = new Set<THREE.Material>();
    collectNativeRainCovers([live.root], receivers);
    for (const piece of [red, live.root.getObjectByName("boulevard-vertical-curbs")]) {
      expect(piece).toBeInstanceOf(THREE.Mesh);
      const { material } = piece as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
      expect(receivers.has(material), piece?.name).toBe(true);
    }
    for (const z of [-69.9,-69,-67.8,-66.8,-65.7]) {
      for (const x of [54,56.8,60.8]) {
        expect(cast(original.root,x,z)[0]?.point.y).toBeCloseTo(CURB_HEIGHT+.004,4);
        expect(cast(live.root,x,z).some(hit=>hit.point.y>CURB_HEIGHT/2)).toBe(false);
      }
      for (const x of [51.5,62.7,108]) {
        expect(cast(original.root,x,z)[0]?.point.y).toBeCloseTo(CURB_HEIGHT+.004,4);
        expect(surface.onSurface(x,z,"sidewalk"),x+","+z).toBe(true);
        // Native concrete box and the former granite cap must both be absent.
        expect(cast(live.root,x,z).filter(h=>h.point.y>CURB_HEIGHT/2)).toHaveLength(0);
      }
    }
    for(const [x,z] of [[22,-155.2],[35,-138.8],[70,-155.2],[71,-138.8],[46.7,-128],[65.2,-102],[65.1,-220]]){
      const hit=cast(red,x,z);
      expect(hit.length + Number(surface.onSurface(x,z,"sidewalk")),x+","+z).toBe(1);
      expect(hit.length).toBe(1);
      expect(hit[0].point.y).toBeCloseTo(CURB_HEIGHT,4);
      expect(hit[0].uv!.distanceTo(new THREE.Vector2(...q10ApronUV(x,z)))).toBeLessThan(.00005);
      expect(cast(live.root,x,z).filter(h=>h.point.y>CURB_HEIGHT/2)).toHaveLength(1);
    }
    for(const [x,z] of [[49,-109],[63,-109],[47,-211],[48,-211],[62,-210],[120,-155.2],[119,-138.8],[120,-67.8]]){
      expect(surface.onSurface(x,z,"sidewalk")||surface.onSurface(x,z),x+","+z).toBe(true);
      expect(cast(red,x,z),x+","+z).toHaveLength(0);
    }
    const curbFace = (root:THREE.Object3D,x:number) => new THREE.Raycaster(
      new THREE.Vector3(x,.08,-70.7),new THREE.Vector3(0,0,1),0,1,
    ).intersectObject(root,true).some(hit=>Math.abs(hit.point.z+70)<.01);
    expect(curbFace(original.root,56.8)).toBe(true);
    expect(curbFace(live.root,56.8)).toBe(false);
    expect(curbFace(live.root,61.3)).toBe(false); // Low end of the diagonal zebra ramp.
    expect(curbFace(live.root,51.5)).toBe(true);
    expect(curbFace(live.root,62.7)).toBe(true);
    // The approved layout adds only the separate fish-workstation fixtures;
    // the alley cut is visual and must not remove/move any native solid.
    const fishFixtures = new Set(BINH_TAY_WORKING_HALL_SOLIDS);
    expect(live.solids.filter(s => fishFixtures.has(s))).toEqual(BINH_TAY_WORKING_HALL_SOLIDS);
    // The separately activated market annex can only add/move solids on its reserved lots.
    // A parked door or not-yet-loaded stock slot is degenerate and outside the world until its timed shutter closes.
    const parked = live.solids.filter(s => parkedBinhTayColliderKind(s) === "shutter");
    let registeredShutters = 0;
    live.root.traverse(o => { if (o.name.startsWith("BinhTay-stall-shutter-")) registeredShutters++; });
    expect(registeredShutters).toBeGreaterThan(0);
    expect(parked).toHaveLength(registeredShutters);
    expect(live.solids.filter(s => !parkedBinhTayColliderKind(s) && !fishFixtures.has(s) && !overlapsBinhTayExpansion(s)))
      .toEqual(original.solids.filter(s=>!overlapsBinhTayExpansion(s)));
  } finally {
    original.dispose();live.dispose();canvas.mockRestore();file.mockRestore();
  }
},30_000);

it("uses the approved outer pavers once in front of Bình Tây and leaves native curb faces and other walks alone", () => {
  const originalUrl = location.href;
  const file = vi.spyOn(THREE.FileLoader.prototype,"load").mockImplementation(function(this:THREE.FileLoader){return this;});
  const canvas = vi.spyOn(HTMLCanvasElement.prototype,"getContext").mockImplementation(((kind:string)=>kind==="2d"?makeCanvasContext():null) as typeof HTMLCanvasElement.prototype.getContext);
  const before=new THREE.Scene(), after=new THREE.Scene(), reduced=new THREE.Scene();
  history.replaceState(null,"","?map=base");
  const old=buildStreet(before,true,undefined,noop,undefined,{marketWestMouths:true,useApprovedSaigonMap:true});
  history.replaceState(null,"","?");
  const live=buildStreet(after,true,undefined,noop,undefined,{marketWestMouths:true,useApprovedSaigonMap:true});
  history.replaceState(null,"","?city=0&core=0");
  const preview=buildStreet(reduced,true,undefined,noop);
  try {
    before.updateMatrixWorld(true);after.updateMatrixWorld(true);reduced.updateMatrixWorld(true);
    const oldPaving=before.getObjectByName("ltt-native-pavement")!, livePaving=after.getObjectByName("ltt-native-pavement")!;
    const previewPaving=reduced.getObjectByName("ltt-native-pavement")!;
    const city=buildSaigonLayout([]);
    const surface=buildCitySurface(city,{draftPavement:activeSaigonMap("")!.pavement});
    for(const z of [-151,-143,-136,-130,-117,-108])for(const x of [-19.25,-17.5,-15.75,-13.2]){
      const nativeTop=cast(oldPaving,x,z)[0]!;
      expect(nativeTop.point.y).toBeCloseTo(CURB_HEIGHT,4);
      expect(((nativeTop.object as THREE.Mesh).material as THREE.MeshStandardMaterial).bumpScale).toBeCloseTo(.014);
      const expectedUv=new THREE.Vector2(...q10ApronUV(x,z));
      expect(nativeTop.uv!.distanceTo(expectedUv)).toBeLessThan(.00005);
      const previewTop=cast(previewPaving,x,z)[0]!;
      expect(previewTop.point.y).toBeCloseTo(CURB_HEIGHT,4);
      expect(previewTop.uv!.distanceTo(expectedUv)).toBeLessThan(.00005);
      expect(cast(livePaving,x,z)).toHaveLength(0);
      expect(surface.onSurface(x,z,"sidewalk")).toBe(true);
    }
    // The old square top was still coplanar with red fan bricks directly
    // opposite the boarding-house alley. Check both curb and full paving.
    for (const z of [-23.7,-14,-10,0,10,21,39.5]) {
      for (const x of [-19.4,-17,-15,-14,-13.05,-12.81]) {
        expect(cast(oldPaving,x,z)[0]?.point.y).toBeCloseTo(CURB_HEIGHT,4);
        expect(cast(livePaving,x,z)).toHaveLength(0);
        // The latest draft widened road 337 into the old corner at this single probe.
        const inAuthorRoad = z === 39.5 && x === -12.81;
        expect(surface.onSurface(x,z,inAuthorRoad?"asphalt":"sidewalk")).toBe(true);
      }
      if (z !== -23.7) {
        const sight = new THREE.Raycaster(new THREE.Vector3(-12.25,.029,z),new THREE.Vector3(-1,0,0),0,1);
        expect(sight.intersectObject(after.getObjectByName("ltt-native-paint")!,true)[0]?.point.x,`west curb at ${z}`).toBeCloseTo(-12.8,4);
      }
    }
    for(const [x,z] of [[-15,-156],[-15,-102],[-15,-96],[3,-130],[-15,40],[-15,47]]) {
      if (surface.onSurface(x,z,"sidewalk") || surface.onSurface(x,z,"asphalt")) expect(cast(livePaving,x,z)).toHaveLength(0);
      else expect(cast(livePaving,x,z)[0]?.point.y).toBeCloseTo(cast(oldPaving,x,z)[0]!.point.y,4);
    }
    for(const z of [-144,-130,-120]){
      const rc=new THREE.Raycaster(new THREE.Vector3(-12.25,.029,z),new THREE.Vector3(-1,0,0),0,1);
      expect(rc.intersectObject(after.getObjectByName("ltt-native-paint")!,true)[0]?.point.x).toBeCloseTo(-12.8,4);
    }
    // Visible trim survives the old pavement shader mask, but the actual
    // authored crossing is still flush. These are vertical-to-road profiles.
    const lips=after.getObjectByName("ltt-approved-kerb-profile")!;
    expect(lips.children.length).toBeGreaterThan(0);
    const eastSide=(z:number)=>new THREE.Raycaster(new THREE.Vector3(-.4,.115,z),new THREE.Vector3(1,0,0),0,1.5);
    expect(eastSide(-84).intersectObject(lips,true)).toHaveLength(0);
    // The surveyed export has an east walk starting near x=.35. The
    // centre layout extends asphalt across the same probes. A curb belongs
    // at a road/walk boundary and must never cross a continuous road.
    const probes=[-88,-89,-90,-91];
    const footpath=probes.filter(z=>surface.onSurface(.8,z,"sidewalk"));
    const hits=probes.flatMap(z=>eastSide(z).intersectObject(lips,true));
    if(footpath.length){
      expect(footpath).toEqual(probes);
      expect(hits.length).toBeGreaterThan(0);
      for(const {point:{x,z}} of hits) {
        expect(surface.onSurface(x-.135,z,"asphalt")).toBe(true);
        expect(surface.onSurface(x+.135,z,"sidewalk")).toBe(true);
      }
    }else{
      for(const z of probes)for(const x of [-.3,.35,.8])expect(surface.onSurface(x,z,"asphalt")).toBe(true);
      expect(hits).toHaveLength(0);
    }
    // Unrelated editor changes may move east-side props; the market/roadside
    // collision strips are still identical across native and approved paving.
    const marketSolids=(xs:typeof live.solids)=>xs.filter(p=>p.x1<-14 && p.z0<BINH_TAY_KEEP_CLEAR.z1 && p.z1>BINH_TAY_KEEP_CLEAR.z0);
    expect(marketSolids(old.solids)).toHaveLength(3);
    expect(marketSolids(live.solids)).toEqual(marketSolids(old.solids));
  } finally {
    old.dispose();live.dispose();preview.dispose();history.replaceState(null,"",originalUrl);canvas.mockRestore();file.mockRestore();
  }
},30_000);
