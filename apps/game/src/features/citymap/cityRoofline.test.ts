// @vitest-environment node
import { expect, it } from "vitest";
import { MeshLambertMaterial, MeshStandardMaterial, ShaderLib, type WebGLRenderer } from "three";
import { buildCityRoofline } from "./cityRoofline";
import { addFacadeSurface } from "./cityFacadeSurface";

const frame = {x0:-8,x1:24,z0:-12,z1:20};
const house = {x0:-1,x1:5,z0:-8,z1:5,heightM:10};
const field=()=>buildCityRoofline(frame,[house,{...house,x0:10,x1:19,heightM:120,walkable:true},
  {...house,x0:3,x1:6,heightM:18},{...house,x0:-5,x1:-4.9,heightM:12}]);

it("retains true roof heights without erecting a shadow over open courts or off the map",()=>{
  const {uLotGrid,uLotHeights}=field();
  const {width,height,data}=uLotHeights.value.image;
  if (!(data instanceof Uint8Array)) throw new Error("Expected single-channel roof heights");
  const heights=data;
  const d=uLotGrid.value;
  const heightAt=(x:number,z:number)=>{
    const i=Math.floor((x-d.x)*d.z*width),j=Math.floor((z-d.y)*d.w*height);
    return heights[j*width+i];
  };
  expect(heightAt(0,-5)).toBe(10);
  expect(heightAt(3.5,-4)).toBe(18);
  expect(heightAt(12,-1)).toBe(0);
  expect(heightAt(-4.95,-4)).toBe(0);
  expect(heightAt(frame.x0-.5,-5)).toBe(0);
  expect(heightAt(4,frame.z1+.5)).toBe(0);
  expect(uLotHeights.value.generateMipmaps).toBe(false);
  uLotHeights.value.dispose();
});

it("stays within one 1280 square byte field even for a very wide expansion",()=>{
  const {uLotHeights}=buildCityRoofline({x0:-5000,x1:4200,z0:-1300,z1:3400},[house]);
  expect(uLotHeights.value.image.data.byteLength).toBeLessThanOrEqual(1280*1280);
  uLotHeights.value.dispose();
});

it("shares one field between diffuse and physical finishes without changing the existing maps",()=>{
  const skyline=field();
  for(const [mat,source] of [[new MeshLambertMaterial(),ShaderLib.lambert],[new MeshStandardMaterial(),ShaderLib.standard]] as const){
    addFacadeSurface(mat,{value:.42},{value:.38},"shop",skyline);
    const shader={...source,uniforms:{}} as Parameters<typeof mat.onBeforeCompile>[0];
    mat.onBeforeCompile(shader,{} as WebGLRenderer);
    expect(shader.uniforms.uLotHeights).toBe(skyline.uLotHeights);
    expect(shader.fragmentShader).toContain("skylineSlope(roofPoint");
    expect(shader.fragmentShader).toContain("urbanReflection(horizon");
    expect(shader.fragmentShader).toContain("#include <aomap_fragment>");
    expect(shader.fragmentShader).toContain("paneMask");
    mat.dispose();
  }
  skyline.uLotHeights.value.dispose();
});
