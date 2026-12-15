// @vitest-environment node
import { inflateSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { MeshStandardMaterial, ShaderLib, Texture, TextureLoader, Vector3, type WebGLRenderer } from "three";
import { facadeTile, StreetVisibility } from "./streetVisibility";
import { SIZE, bakeStreetVisibility, houses, layoutPath, reference, texturePath } from "../../../scripts/bakeStreetVisibility.ts";

describe("local sky and pavement visibility for the approved street", () => {
  it("matches the original geometry, dimensions and material opacity", () => {
    if (process.env.SCAMMAZE_BAKE_FACADES==="1") bakeStreetVisibility();
    const meta=JSON.parse(readFileSync(layoutPath,"utf8"));
    expect(meta.sources).toBe(reference());
    expect(Object.keys(meta.tiles)).toEqual([...houses]);
    const png=readFileSync(texturePath);
    expect(png.includes(Buffer.from("scene\0"+meta.sources))).toBe(true);
    expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([SIZE,SIZE]);
    const pixels=inflateSync(png.subarray(41,41+png.readUInt32BE(33)));
    const stride=3*SIZE+1;
    expect(pixels.byteLength).toBe(stride*SIZE);
    for(const key of houses) {
      const tile=meta.tiles[key];
      let hits=0,deep=0,open=0,directional=0;
      for(let i=0;i<meta.width;i++)for(let j=0;j<meta.height;j++) {
        const n=(SIZE-1-j-tile.bottom)*stride+1+3*(tile.left+i);
        if(pixels[n+2]<16)continue;
        hits++;
        if(pixels[n+1]-pixels[n]>42)directional++;
        if(pixels[n]<114)deep++;
        if(pixels[n]>210)open++;
      }
      expect(hits,key).toBeGreaterThan(21000);
      expect(open,key).toBeGreaterThan(1000);
      expect(directional,key).toBeGreaterThan(200);
      expect(deep,key).toBeGreaterThan(200);
    }
  },300_000);
});

it("keeps local coordinates inside texel centres and bypasses replacement templates", () => {
  const layout=JSON.parse(readFileSync(layoutPath,"utf8"));
  for(const name of houses) {
    const uniforms=facadeTile(name)!;
    const {min,max,left,bottom}=layout.tiles[name];
    const uvw=new Vector3().fromArray(max).sub(uniforms.uSectionOrigin.value).multiply(uniforms.uSectionScale.value);
    expect(uniforms.uSectionOrigin.value.toArray()).toEqual(min);
    expect(uvw.distanceTo(new Vector3(1,1,1))).toBeLessThan(.000001);
    expect(uniforms.uSectionTile.value.toArray()).toEqual([left+.5,bottom+.5,layout.width-1,layout.height-1].map(x=>x/SIZE));
  }
  expect(facadeTile("new-template")).toBeUndefined();
  expect(facadeTile()).toBeUndefined();
});

it("reuses the same data texture and preserves earlier material hooks through loading and disposal", () => {
  const atlas=new StreetVisibility();
  const texture=new Texture();
  let ready:()=>void=()=>{};
  const loader=vi.spyOn(TextureLoader.prototype,"load").mockImplementation((_,cb)=>{
    ready=()=>cb?.(texture);
    return texture;
  });
  const dispose=vi.spyOn(texture,"dispose");
  try {
    const material=new MeshStandardMaterial({name:"Oxidized brown shutter"});
    const weather={value:.3};
    material.onBeforeCompile=s=>{s.uniforms.weather=weather;};
    atlas.apply(material,"old");
    atlas.apply(new MeshStandardMaterial(),"breeze");
    const shader={...ShaderLib.standard,uniforms:{}} as Parameters<typeof material.onBeforeCompile>[0];
    material.onBeforeCompile(shader,{} as WebGLRenderer);
    expect(loader).toHaveBeenCalledOnce();
    expect(shader.uniforms.uSectionLight.value).toBe(texture);
    expect(shader.uniforms.weather).toBe(weather);
    expect(shader.uniforms.uSectionReady.value).toBe(0);
    expect(shader.uniforms.uSectionRibs.value).toBe(1);
    ready();
    expect(shader.uniforms.uSectionReady.value).toBe(1);
    atlas.dispose();atlas.dispose();ready();
    expect(shader.uniforms.uSectionReady.value).toBe(0);
    expect(dispose).toHaveBeenCalledOnce();
    material.dispose();
  } finally {
    loader.mockRestore();
  }
});
