// @vitest-environment node
import { inflateSync } from "node:zlib";
import { readFileSync } from "node:fs";
import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as lighting from "./courtyardLight";
import { buildBoardingHouse } from "./boardingHouse";
import { mergeStaticMeshesByMaterial } from "./meshBatcher";
import { collectCourtyard, pack, bake, sceneKey, layoutPath, texturePath } from "../../../../../scripts/bakeCourtyard.ts";

vi.mock("./foliageAndProps", () => ({buildRealisticPottedPlants: () => {}}));
vi.mock("../simulation/scene-kit", async original => {
  const paint = () => new T.MeshBasicMaterial();
  return {...await original<typeof import("../simulation/scene-kit")>(), label: paint, textLabel: paint, contactMaterial: paint};
});

describe("boarding light field", () => {
  it("matches the fixed structure and excludes movable doors and the editable entrance", () => {
    const load=vi.spyOn(GLTFLoader.prototype,"loadAsync").mockRejectedValue(new Error("offline"));
    const textures=vi.spyOn(T.TextureLoader.prototype,"load").mockImplementation(()=>new T.Texture());
    let model!: ReturnType<typeof collectCourtyard>;
    const attach=vi.spyOn(lighting,"lightCourtyard").mockImplementation((root,mats)=>{
      model=collectCourtyard(root,mats,lighting.courtyardKey);
      return undefined;
    });
    try {
      const house=buildBoardingHouse(new T.Scene(),undefined,true);
      house.setEnvironment(1,0,0);
      const lamps=house.lightSpecs.filter(s=>s.x>13.38 && s.intensity>0);
      house.dispose();
      const size=lighting.ATLAS_SIZE;
      expect(model.boxes.filter(b=>b.emits)).toHaveLength(7);
      expect(model.faces.length).toBeGreaterThan(100);
      expect(model.faces.every(f=>f.key[0]==="p"||Number(f.key.split(",")[0])>=13380)).toBe(true);
      if(process.env.SCAMMAZE_BAKE_COURTYARD==="1") bake(model,size,lamps);
      const expected=JSON.parse(readFileSync(layoutPath,"utf8"));
      expect(pack(model.faces,size).layout).toEqual(expected);
      const png=readFileSync(texturePath);
      expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([size,size]);
      expect(png[25]).toBe(2); // linear RGB, no premultiplied alpha
      expect(png.includes(Buffer.from(sceneKey(model,lamps)))).toBe(true);
      // The baker writes a single unfiltered IDAT after the header.
      const pixels=inflateSync(png.subarray(41,41+png.readUInt32BE(33)));
      const [u,v,width,height]=expected["p22400,164,-10500,18600,0,0,0,0,-8200"];
      const floor=(x:number,z:number,channel:number)=>{
        const i=u+Math.round((width-1)*(x-13.1)/18.6);
        const j=v+Math.round((height-1)*(z+14.6)/8.2);
        return pixels[j*(3*size+1)+1+3*i+channel];
      };
      expect(floor(22,-10.8,1)).toBeGreaterThan(1.7*floor(22,-13.5,1));
      expect(floor(22,-10.8,0)).toBeGreaterThan(floor(19.3,-12.5,0)+120);
      expect(floor(24.75,-12.76,2)).toBeGreaterThan(20);
      expect(attach).toHaveBeenCalledTimes(1);
    } finally {
      attach.mockRestore();load.mockRestore();textures.mockRestore();
    }
  },300000);

  it("keeps separate secondary UVs through batching and leaves the shared cube intact",()=>{
    const root=new T.Group();
    const geo=new T.BoxGeometry();
    const mat=new T.MeshStandardMaterial({aoMap:new T.Texture()});
    mat.aoMap!.channel=1;
    const wall=new T.Mesh(geo,mat);
    const threshold=new T.Mesh(geo,mat);
    threshold.position.x=4;
    const key=lighting.courtyardKey(wall)!;
    const layout={[key]:[2,1,31,55]};
    expect(lighting.applyCourtyardUV(wall,layout)).toBe(true);
    expect(lighting.applyCourtyardUV(threshold,layout)).toBe(false);
    expect(geo.getAttribute("uv1")).toBeUndefined();
    root.add(wall,threshold);
    expect(mergeStaticMeshesByMaterial(root)).toEqual({mergedFrom:2,mergedTo:1});
    const merged=root.children[0].children[0] as T.Mesh;
    const uv=merged.geometry.getAttribute("uv1");
    expect(uv.getX(0)).toBeCloseTo(2.5/lighting.ATLAS_SIZE,6);
    expect(uv.getX(5)).toBeCloseTo(32.5/lighting.ATLAS_SIZE,6);
    expect(uv.getX(36)).toBe(0);
  });
});
