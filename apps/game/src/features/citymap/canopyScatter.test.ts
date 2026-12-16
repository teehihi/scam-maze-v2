import { CustomBlending, Matrix4, OneMinusDstColorFactor, Vector4 } from "three";
import { describe, expect, it } from "vitest";
import { CanopyProjection, leafCard } from "./canopyProjection";
import { CanopyScatter, sunExitHeight, reachesSun, shaftStrength } from "./canopyScatter";
import type { StreetCrown } from "./streetIrradiance";

const wall = { x0: 4, x1: 6, z0: -1, z1: 1, heightM: 6 };
const sheet = { x0: 3.96, x1: 4.04, z0: 1.96, z1: 2.04, roofY: 4 };
const day = { humidity: .7, cloudCover: .2, windX: 1, windZ: 0, windStrength: 0, rainIntensity: 0 };

describe("transmitted sunlight in street air", () => {
  it("handles axis-aligned rays, oblique rays, roof clearance and objects behind the foot", () => {
    expect(reachesSun(0,0,-1,0,[wall],[])).toBe(false);
    expect(reachesSun(0,2,-1,0,[wall],[])).toBe(true);
    expect(reachesSun(0,0,1,0,[wall],[])).toBe(true);
    expect(reachesSun(5,-3,0,-1,[wall],[])).toBe(false);
    expect(reachesSun(2,-3,0,-1,[wall],[])).toBe(true);
    expect(reachesSun(0,0,-.5,0,[wall],[])).toBe(true);
    expect(reachesSun(0,-4,-1,-1,[wall],[])).toBe(false);
    expect(reachesSun(0,-1,-1,-1,[wall],[])).toBe(true);
    expect(reachesSun(0,0,-1,-.5,[],[sheet])).toBe(false);
    expect(reachesSun(0,0,-1,-.48,[],[sheet])).toBe(true);
  });

  it("follows the highest blocking surface from below, including a partial-height crossing",()=>{
    const shade = {x0:1,x1:3,z0:-2,z1:2,roofY:2};
    expect(sunExitHeight(0,0,-1,0,[],[shade])).toBe(2);
    expect(sunExitHeight(0,0,-1,0,[wall],[shade])).toBe(6);
    expect(sunExitHeight(0,0,-2,0,[wall],[])).toBe(3);
    const scatter = new CanopyScatter();
    const atlas = {hasLeaves:true,fade:{value:1},ray:new Vector4(-1,0,24,1),opening:()=>.72} as unknown as CanopyProjection;
    const tip={x:4,z:0,height:4,rx:.2,rz:.2};
    const crown={...tip,sprays:[tip],shape:{cards:[leafCard(new Matrix4())],limbs:[]}};
    scatter.rebuild(atlas,[crown],[],[shade],.5);
    const g=scatter.mesh.geometry;
    expect(g.instanceCount).toBe(8);
    for(let i=0;i<g.instanceCount;i++) {
      expect(g.getAttribute("exitHeight").getX(i)).toBeCloseTo(2.045);
      expect(g.getAttribute("opening").getZ(i)).toBeCloseTo(4.1);
    }
    scatter.rebuild(atlas,[crown],[wall],[shade],.5);
    expect(g.instanceCount).toBe(0);
    g.dispose();
    scatter.mesh.material.dispose();
  });

  it("follows a closing leaf gap but drops the beam immediately behind a roof", () => {
    const scatter = new CanopyScatter();
    const tip = { x:4, z:0, height:4, rx:.1, rz:.1 };
    const crown = { ...tip, sprays:[tip], shape:{cards:[leafCard(new Matrix4())], limbs:[]} };
    const atlas = {
      hasLeaves:true, ray:new Vector4(-1,0,24,1), fade:{ value:.25 },
      opening: (_x: number, _z: number, height?: number) => height === 4 ? .75 : 0,
    } as unknown as CanopyProjection;
    const { geometry, material } = scatter.mesh;
    scatter.rebuild(atlas,[crown],[],[],.5);
    expect(geometry.instanceCount).toBe(8);
    expect(material.uniforms.uCoverFade).toBe(atlas.fade);
    const flux = geometry.getAttribute("transmitted");
    expect(flux.getX(0)).toBe(0);
    expect(flux.getY(0)).toBeGreaterThan(.75);
    expect(flux.getZ(0)).toBeCloseTo(.21);
    scatter.rebuild(atlas,[crown],[wall],[],.5);
    expect(geometry.instanceCount).toBe(0);
    atlas.fade.value = 1;
    scatter.rebuild(atlas,[crown],[],[],.5);
    expect(geometry.instanceCount).toBe(0);
    geometry.dispose();
    material.dispose();
  });

  it("attenuates smoothly in cloud and rain and fades out at zenith and night", () => {
    const clear = shaftStrength(.55,.15,.67,0);
    expect(clear).toBeGreaterThan(0);
    expect(shaftStrength(.55,.15,.9,0)).toBeGreaterThan(clear);
    expect(shaftStrength(.55,.6,.67,0)).toBeLessThan(clear);
    expect(shaftStrength(.55,.15,.67,.18)).toBeLessThan(clear);
    // The existing overcast preset sets cloudCover to .72.
    expect(shaftStrength(.55,.72,.74,0)).toBe(0);
    expect(shaftStrength(.55,.95,.93,0)).toBe(0);
    expect(shaftStrength(-.3,0,.93,0)).toBe(0);
    expect(shaftStrength(.99,0,.93,0)).toBe(0);
  });

  it("requires light at the core and shade at the rim of an opening", () => {
    const atlas = new CanopyProjection();
    const leaf = new Matrix4().makeRotationX(-Math.PI/2).setPosition(4,4,0);
    const shape = { cards: [leafCard(leaf)], limbs: [] };
    atlas.setAlpha(new Uint8Array(96*96).fill(255));
    atlas.begin(-32,-32,64,-1,0);
    atlas.project(shape);
    atlas.end();
    expect(atlas.opening(0,0)).toBeLessThan(.05);
    expect(atlas.opening(.64,.05)).toBeGreaterThan(.12);
    expect(atlas.opening(4,0)).toBe(0);
    // Moving a ray across a texel boundary should not replace the whole gap.
    expect(atlas.opening(.5 - 1e-6,0)).toBeCloseTo(atlas.opening(.5 + 1e-6,0),4);
    expect(atlas.opening(-32,0)).toBe(0);
    atlas.texture.dispose();
  });

  it("keeps one depth-tested batch and clears blocked or dimmed light", () => {
    const scatter = new CanopyScatter();
    const { geometry, material } = scatter.mesh;
    const atlas = {hasLeaves:true,fade:{value:1}, ray:new Vector4(-1,0,24,1), opening:()=>.7} as unknown as CanopyProjection;
    const tip = {x:4, height:4, z:0, rx:.5, rz:.5};
    const trees: StreetCrown[] = [{...tip, sprays:[tip], shape:{cards:[leafCard(new Matrix4())], limbs:[]}}];
    expect(material.depthTest).toBe(true);
    expect(material.blending).toBe(CustomBlending);
    expect(material.blendSrc).toBe(OneMinusDstColorFactor);
    expect(material.depthWrite).toBe(false);
    expect(scatter.mesh.visible).toBe(false);
    scatter.rebuild(atlas,trees,[],[],.5);
    expect(geometry.instanceCount).toBe(8);
    scatter.update(.5,day);
    expect(scatter.mesh.visible).toBe(true);
    scatter.update(.5,{ ...day, cloudCover: .72 });
    expect(scatter.mesh.visible).toBe(false);
    scatter.update(.5,{ ...day, rainIntensity: .75 });
    expect(scatter.mesh.visible).toBe(false);
    scatter.rebuild(atlas,trees,[wall],[],.5);
    scatter.update(.5,day);
    expect(geometry.instanceCount).toBe(0);
    expect(scatter.mesh.visible).toBe(false);
    scatter.rebuild(atlas,trees,[],[],.5);
    scatter.rebuild(atlas,trees,[],[],-.15);
    expect(geometry.instanceCount).toBe(0);
    material.dispose();
    geometry.dispose();
  });
});
