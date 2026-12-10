import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as T from "three";
import { MARKET_WEST_MOUTHS } from "../testbus/openworld/world/lttMarketMouths";
import { captureSaigonEditorSnapshot, type SaigonEditorSnapshot } from "./snapshot";
import { DraftEditor } from "./model";

// Asset meshes/textures are not needed by the procedural map, and this generator
// intentionally never fetches anything or starts a WebGL renderer.
const noop=()=>{};
const makeContext=()=>({
  canvas:{width:1,height:1},
  createRadialGradient:()=>({addColorStop:noop}), createLinearGradient:()=>({addColorStop:noop}),createPattern:()=>null,
  fillRect:noop,strokeRect:noop,clearRect:noop,beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,arc:noop,
  rect:noop,roundRect:noop,ellipse:noop,quadraticCurveTo:noop,bezierCurveTo:noop,setLineDash:noop,clip:noop,arcTo:noop,
  transform:noop,setTransform:noop,fill:noop,stroke:noop,save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,
  drawImage:noop,putImageData:noop,fillText:noop,strokeText:noop,measureText:()=>({width:0}),
  getImageData:(_x:number,_y:number,width:number,height:number)=>({data:new Uint8ClampedArray(width*height*4),width,height}),
  createImageData:(width:number,height:number)=>({data:new Uint8ClampedArray(width*height*4),width,height}),
}) as unknown as CanvasRenderingContext2D;
type Point=[number,number];
type Feature=SaigonEditorSnapshot["features"][number];
const inside=(p:Point[],x:number,z:number)=>p.reduce((hit,[ax,az],i)=>{
  const [bx,bz]=p[(i+1)%p.length];
  return ((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)?!hit:hit;
},false);
const target = resolve("public/map-editor/saigon-v2.json");
let snapshot:SaigonEditorSnapshot;
let polygons:Map<Feature["kind"],Feature[]>;
const at=(kind:Feature["kind"],x:number,z:number)=>polygons.get(kind)?.some(f=>inside(f.points,x,z))??false;

describe("Saigon map editor baseline from runtime geometry",()=>{
  beforeAll(()=>{
    vi.spyOn(T.FileLoader.prototype,"load").mockImplementation(function(this:T.FileLoader){return this});
    vi.spyOn(T.ImageLoader.prototype,"load").mockImplementation(()=>document.createElement("img"));
    vi.spyOn(HTMLCanvasElement.prototype,"getContext").mockImplementation(((type:string)=>
      type==="2d"?makeContext():null) as typeof HTMLCanvasElement.prototype.getContext);
    snapshot=captureSaigonEditorSnapshot("");
    snapshot.base="saigon-v2:"+createHash("sha256").update(JSON.stringify(snapshot.features)).digest("hex").slice(0,16);
    polygons=new Map();
    for(const f of snapshot.features){
      if(f.geometry!=="polygon")continue;
      if(!polygons.has(f.kind))polygons.set(f.kind,[]);
      polygons.get(f.kind)!.push(f);
    }
  }, 60_000);

  it("extracts a complete coherent map with real editable lots and stable unique IDs",()=>{
    const ids=new Map(snapshot.features.map(f=>[f.id,f]));
    const [x0,z0,x1,z1]=snapshot.bounds;
    expect(x1-x0).toBeGreaterThan(500);
    expect(z1-z0).toBeGreaterThan(500);
    expect(ids.size).toBe(snapshot.features.length);
    expect(snapshot.features.filter(f=>f.kind==="building"&&!f.locked).length).toBeGreaterThan(1000);
    expect(snapshot.features.filter(f=>f.kind==="road"&&f.geometry==="line"&&!f.locked).length).toBeGreaterThan(50);
    expect(snapshot.features.filter(f=>f.kind==="sidewalk"&&f.geometry==="line"&&!f.locked).length).toBeGreaterThan(50);
    expect(snapshot.features.some(f=>f.kind==="signal")).toBe(true);
    expect(snapshot.features.some(f=>f.kind==="crosswalk")).toBe(true);
    expect(ids.get("fixed:alex-room")?.locked).toBe(true);
    for (const f of snapshot.features){
      expect(f.points.every(([x,z])=>Number.isFinite(x)&&Number.isFinite(z)&&x0<=x&&x<=x1&&z0<=z&&z<=z1)).toBe(true);
      if(f.owner){
        const owner=ids.get(f.owner);
        expect(f.locked).toBe(true);
        expect(owner?.geometry).toBe("line");
        expect(owner?.locked).toBeFalsy();
      }
    }
  });

  it("includes Pasteur asphalt, its real southeast sidewalk and the visible skyline setback",()=>{
    expect(at("sidewalk",14.7,121.5)).toBe(true);
    expect(at("road",14.7,121.5)).toBe(false);
    expect(at("building",14.7,121.5)).toBe(false);
    expect(at("road",17.2,113.5)).toBe(true);
    expect(at("building",17.2,113.5)).toBe(false);
    const nearSkyline=snapshot.features.filter(f=>f.id.startsWith("skyline:")&&
      f.points.some(([x,z])=>x>0&&z>100&&z<145));
    expect(nearSkyline).toHaveLength(3);
    expect(nearSkyline.every(f=>f.points.every(([x])=>x>=27.7))).toBe(true);
  });

  it("exports both surveyed Lý Thái Tổ links through the west curb and the native 3/2 pavement",()=>{
    for(const {streetId,z,widthM} of MARKET_WEST_MOUTHS){
      expect(snapshot.features.some(f=>f.id===`road:${streetId}`&&f.width===widthM)).toBe(true);
      for(const x of [-26.85,-19.55,-12.9,-12.79]) {
        expect(at("road",x,z+.05)).toBe(true);
        expect(at("sidewalk",x,z+.05)).toBe(false);
      }
    }
    expect(at("sidewalk",110,-83)).toBe(true);
    expect(at("sidewalk",119,-83)).toBe(false); // Pechonimex driveway
    expect(at("road",119,-83)).toBe(true);
  });

  it("lets a draft move a real Pasteur house, warns about the original sidewalk and round-trips edits",()=>{
    const draft=new DraftEditor(snapshot);
    const id="building:bd-950";
    const before=draft.features.find(f=>f.id===id)!;
    expect(before.points[0][0]).toBe(15.6);
    expect(draft.changeCount).toBe(0);
    draft.move(id,-1.2,0);
    expect(draft.conflicts().some(c=>c.buildingId===id&&c.kind==="sidewalk")).toBe(true);
    const imported=new DraftEditor(snapshot);
    imported.importDraft(draft.exportDraft());
    expect(imported.features.find(f=>f.id===id)?.points[0][0]).toBeCloseTo(14.4);
    expect(imported.undo()).toBe(true);
    expect(imported.features.find(f=>f.id===id)).toEqual(before);
    expect(snapshot.features.find(f=>f.id===id)).toEqual(before);
    const roadId="road:st-z-110";
    expect(draft.effectiveFeatures().some(f=>f.owner===roadId)).toBe(true);
    draft.update(roadId,{width:8});
    const updatedLayers=draft.effectiveFeatures().filter(f=>f.owner===roadId);
    expect(updatedLayers.some(f=>f.id.startsWith('base:'))).toBe(false);
    expect(updatedLayers.some(f=>f.kind==='road'&&f.id.startsWith('__draft-road:'))).toBe(true);
    expect(updatedLayers.some(f=>f.kind==='sidewalk')).toBe(true);
    expect(draft.effectiveFeatures().find(f=>f.id===roadId)?.width).toBe(8);
  });

  it("serializes a byte-for-byte stable immutable artifact for the editor",()=>{
    const {features,...header}=snapshot;
    const json=JSON.stringify(header,null,2).slice(0,-2)+
      ',\n  "features": [\n'+features.map(f=>"    "+JSON.stringify(f)).join(",\n")+"\n  ]\n}\n";
    expect(JSON.parse(json)).toEqual(snapshot);
    if(process.env.SCAMMAZE_MAP_EDITOR_WRITE==="1"){
      mkdirSync(dirname(target),{recursive:true});
      writeFileSync(target,json);
    } else expect(readFileSync(target,"utf8")).toBe(json);
  });
});
