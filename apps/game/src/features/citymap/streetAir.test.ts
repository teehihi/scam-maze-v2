import { Matrix4, Texture, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import { leafCard } from "./canopyProjection";
import { StreetIrradiance } from "./streetIrradiance";
import { AIR_SAMPLES } from "./streetAir";

const solid = { x0: 4, x1: 6, z0: -1, z1: 1, heightM: 6 };
const roof = { x0: 4, x1: 5, z0: 2, z1: 3, roofY: 4 };
const sun = new Vector3(1,1,0).normalize();
const dry = { humidity: .7, cloudCover: .1, windX: 1, windZ: 0, windStrength: 0, rainIntensity: 0 };
function testStreet() {
  const street=new StreetIrradiance([solid],[roof],new Texture());
  const card=leafCard(new Matrix4().makeRotationX(-Math.PI/2).setPosition(8,4,4));
  street.crowns.push({ x:8,z:4,rx:1,rz:1,height:4,shape:{cards:[card],limbs:[]} });
  street.branches!.setAlpha(new Uint8Array(96*96).fill(255));
  const scatter=street.scatter!,air=scatter.air!;
  const cell=(x:number,z:number)=>{
    const i=Math.floor((x-street.bounds.x)*4),j=Math.floor((z-street.bounds.y)*4);
    const k=4*(j*air.side+i);
    const [wall,cover,beam]=air.pixels.subarray(k,k+3);
    return { exit:32*wall/255, cover, y:24*beam/cover, ground:(street.texture.image.data as Uint8Array)[k] };
  };
  return {street,scatter,air,cell};
}
describe("forward scattering over the street",()=>{
  it.each([true,false])("keeps air above the wall or sheet lit, hardware shadows %s", hardware=>{
    const {street,scatter,air,cell}=testStreet();
    street.update(0,0,sun,.1,hardware);
    expect(air.bounds).toBe(street.bounds);
    expect(air.pixels.byteLength).toBe(256*1024);
    expect(air.texture.version).toBeGreaterThan(0);
    expect(cell(.125,0).ground).toBe(hardware ? 0 : 242);
    expect(Math.abs(cell(.125,0).exit-5.875)).toBeLessThan(.064);
    expect(Math.abs(cell(3.125,0).exit-2.875)).toBeLessThan(.064);
    expect(cell(-3,0).exit).toBe(0);
    expect(cell(0,2.3).exit).toBeCloseTo(4,1);
    expect(cell(1,2.3).exit).toBe(0);
    const tree=cell(4,4);
    expect(tree.cover).toBeGreaterThan(150);
    expect(tree.y).toBeCloseTo(4,1);
    expect(cell(4,5).cover).toBe(0);
    expect(scatter.mesh.geometry.instanceCount).toBe(AIR_SAMPLES.length);
    for(const [i,[depth]] of AIR_SAMPLES.entries()) {
      expect(scatter.mesh.geometry.getAttribute("opening").getZ(i)).toBeCloseTo(-depth);
    }
    const version=air.texture.version;
    scatter.update(sun.y,dry);
    expect(scatter.mesh.visible).toBe(true);
    street.update(0,0,sun,.72,hardware);
    scatter.update(sun.y,{...dry,cloudCover:.72});
    expect(scatter.mesh.visible).toBe(false);
    expect(air.texture.version).toBe(version);
    const dispose=vi.fn();
    air.texture.addEventListener("dispose",dispose);
    street.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  });

  it("follows the sun and stops sampling after the canopy streams out or dusk falls",()=>{
    const {street,scatter,air,cell}=testStreet();
    street.update(0,0,new Vector3(0,1,1).normalize(),.1,false);
    expect(cell(0,0).exit).toBe(0);
    expect(Math.abs(cell(5,-2.125).exit-3.125)).toBeLessThan(.064);
    street.update(0,0,new Vector3(1,1,1).normalize(),.1,true);
    expect(Math.abs(cell(.125,-4.875).exit-5.875)).toBeLessThan(.064);
    const version=air.texture.version;
    street.update(300,0,sun,.1,false);
    scatter.update(sun.y,dry);
    expect(air.active).toBe(false);
    expect(scatter.mesh.visible).toBe(false);
    expect(air.texture.version).toBe(version);
    street.update(0,0,new Vector3(0,-1,0),.1,false);
    expect(air.active).toBe(false);
    expect(scatter.mesh.geometry.instanceCount).toBe(0);
    street.dispose();
  });
});
