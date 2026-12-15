import { MeshStandardMaterial, NearestFilter, ShaderLib, type WebGLRenderer } from "three";
import { describe, expect, it, vi } from "vitest";
import { buildEaveSection, type StreetEave } from "./streetEaves";
import { StreetIrradiance } from "./streetIrradiance";

const west = {x0:-18.3,x1:-16.3,z0:-9,z1:-1,soffit:3.1};
const east = {x0:3.8,x1:5.1,z0:-10,z1:-4,soffit:4.12};
const balcony = {...west, soffit:6, z0:-7, z1:-2};
const survey = {roadWidth:12.8, slabs:[east,west,balcony]};

function section(slabs: StreetEave[]) {
  const f = buildEaveSection({...survey,slabs})!;
  const {width,height,data} = f.uStreetEaves.value.image;
  const range = f.uEaveRange.value;
  const p = new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
  return (z: number,y: number,side: "W" | "E") => {
    const i = Math.floor((z-range.x)*range.y*width);
    const row = Math.floor(y*8);
    const j = row + (side==="W" ? height/2 : 0);
    const k = 4*(i+j*width);
    return {
      soffit:p[k] ? (row+.5)/8+p[k]/40 : 0,
      front:p[k+1]/20, back:p[k+2]/20, edge:p[k+3]/40,
    };
  };
}

describe("surveyed overhangs", () => {
  it("splits the two curbs, preserves setbacks and stops at the end of a slab", () => {
    const read = section(survey.slabs);
    expect(read(-6,1.7,"W").soffit).toBeCloseTo(3.1,1);
    expect(read(-6,1.7,"W")).toMatchObject({front:3.5,back:5.5});
    expect(read(-6,1.7,"E").soffit).toBeCloseTo(4.12,1);
    expect(read(-6,1.7,"E")).toMatchObject({front:3.8,back:5.1});
    expect(read(-3,1.7,"E").soffit).toBe(0);
    expect(read(-5,1.7,"W").edge).toBeCloseTo(4,1);
    expect(read(-1.05,1.7,"W").edge).toBeLessThan(.1);
  });

  it("selects the closest overhead surface from either input order", () => {
    for(const read of [section(survey.slabs),section([...survey.slabs].reverse())]) {
      expect(read(-5,1,"W").soffit).toBeCloseTo(3.1,1);
      expect(read(-5,3.4,"W").soffit).toBeCloseTo(6,1);
      expect(read(-5,6.4,"W").soffit).toBe(0);
      expect(read(-8,3.7,"W").soffit).toBe(0);
    }
  });

  it("shares one static sampler across receivers and releases it with the field", () => {
    const field = new StreetIrradiance([],[],undefined,survey);
    const tex=field.eaves!.uStreetEaves.value;
    const onDispose=vi.fn();
    tex.addEventListener("dispose",onDispose);
    expect(tex.magFilter).toBe(NearestFilter);
    for(let i=0;i<2;i++) {
      const m = new MeshStandardMaterial();
      const restore=field.receiveFacade(m);
      const pass={...ShaderLib.standard,uniforms:{}} as Parameters<typeof m.onBeforeCompile>[0];
      m.onBeforeCompile(pass,{} as WebGLRenderer);
      expect(pass.uniforms.uStreetEaves.value).toBe(tex);
      expect(pass.fragmentShader).toContain("float aperture");
      expect(pass.fragmentShader).toContain("#ifndef USE_SHADOWMAP");
      restore();
      m.dispose();
    }
    field.dispose();
    expect(onDispose).toHaveBeenCalledOnce();
    expect(buildEaveSection({roadWidth:12.8,slabs:[]})).toBeUndefined();
  });
});
