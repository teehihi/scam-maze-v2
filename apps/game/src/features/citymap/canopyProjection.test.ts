import { describe, expect, it, vi } from "vitest";
import {
  Group, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderLib, Texture, Vector3, type WebGLRenderer,
} from "three";
import { CanopyProjection, leafCard, type TreeShape } from "./canopyProjection";
import { StreetIrradiance } from "./streetIrradiance";
import { bakeStreetCanopy } from "../testbus/openworld/simulation/streetCanopy";

const leaf = leafCard(new Matrix4().makeRotationX(-Math.PI/2)
  .scale(new Vector3(4, 2, 1)).setPosition(4, 4, 0));
const shape: TreeShape = { cards: [leaf], limbs: [] };
function pixel(field: CanopyProjection, x: number, z: number, origin=-32) {
  const { width, data } = field.texture.image;
  const index = 4 * (Math.floor((x-origin)*width/64) + width * Math.floor((z+32)*width/64));
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  return [bytes[index],bytes[index+1]];
}
const mask = Uint8Array.from({length:96*96},(_,i)=> i%96<48 && i/96<48 ? 255 : 0);

describe("filtered sun through the native planes", () => {
  it("puts the upper left quadrant of the source in the matching world quadrant", () => {
    const field = new CanopyProjection();
    field.setAlpha(mask);
    field.begin(-32,-32,64,-1,0);
    field.project(shape);
    field.end();
    const [shade,height] = pixel(field,-1,-.5);
    expect(shade).toBeGreaterThan(210);
    expect(height*24/255).toBeCloseTo(4,0);
    expect(pixel(field,1,-.5)[0]).toBe(0);
    expect(pixel(field,-1,.5)[0]).toBe(0);
    expect(pixel(field,4,-.5)[0]).toBe(0);
  });

  it("integrates sub-texel leaf coverage without blocking an entire shadow sample", () => {
    const field = new CanopyProjection();
    const fine = Uint8Array.from({ length: 96 * 96 }, (_, i) => i % 2 ? 255 : 0);
    field.setAlpha(fine);
    const m = new Matrix4().makeRotationX(-Math.PI/2).setPosition(4, 4, 0);
    for (const slope of [-1, -.97, -.91]) {
      field.begin(-32, -32, 64, slope, 0);
      field.project({ cards: [leafCard(m)], limbs: [] });
      field.end();
      expect(pixel(field, 4 + slope * 4, 0)[0]).toBe(112);
    }
    field.setAlpha(new Uint8Array(96 * 96));
    field.begin(-32, -32, 64, -1, 0);
    field.project(shape);
    field.end();
    expect(field.hasLeaves).toBe(false);
    field.texture.dispose();
  });

  it("compounds transmittance through layers, follows sun, and clears a vacated tile", () => {
    const field = new CanopyProjection();
    field.setAlpha(mask);
    field.begin(-32,-32,64,1,0);
    field.project(shape);
    const first = pixel(field,7,-.5)[0];
    field.project(shape);
    field.end();
    expect(pixel(field,7,-.5)[0]).toBeGreaterThan(first);
    expect(pixel(field,-1,-.5)[0]).toBe(0);
    field.begin(-24,-32,64,1,0);
    field.project(shape);
    field.end();
    expect(pixel(field,7,-.5,-24)[0]).toBe(first);
    field.begin(40,-32,64,1,0);
    field.project(shape);
    field.end();
    expect(field.ray.w).toBe(0);
    expect(pixel(field,7,-.5,-24)[0]).toBe(0);
  });

  it("projects a branch through a clear opening without filling its bounding box", () => {
    const field = new CanopyProjection();
    field.setAlpha(new Uint8Array(96*96));
    field.begin(-32,-32,64,-1,0);
    field.project({cards:[leaf],limbs:[{a:[0,1,0],b:[2,5,2],radius:.09}]});
    field.end();
    expect(pixel(field,-2,1)[0]).toBeGreaterThan(140);
    expect(pixel(field,-2,.25)[0]).toBe(0);
  });

  it("locks the lattice to the crown and tracks the live ray without uploading another map",()=>{
    const street = new StreetIrradiance([],[],new Texture());
    const field=street.branches!;
    field.setAlpha(mask);
    street.crowns.push({x:4,z:0,height:4,rx:2,rz:2,shadowMapped:true,shape});
    const sun=(x:number)=>new Vector3(x,1,0).normalize();
    const uv=(y:number,x:number)=>(4-(6-y)*x+32+field.ray.x*y)/64+field.shift.x+field.shift.z*y;
    expect(street.update(0,0,sun(.934),0,false)).toBe(true);
    const version=field.texture.version;
    const texel=uv(0,.934)*768;
    expect(texel).toBeCloseTo(Math.round(texel),8);
    expect(street.update(0,0,sun(.941),0,false)).toBe(false);
    expect(field.texture.version).toBe(version);
    for(const y of [0,.16,2.7,6])expect(uv(y,.941)*768).toBeCloseTo(texel,8);
    expect(street.scatter!.mesh.material.uniforms.uBeam.value.x).toBeCloseTo(-.941,5);
    expect(street.update(0,0,sun(.96),0,false)).toBe(true);
    expect(field.texture.version).toBeGreaterThan(version);
    expect(uv(0,.96)*768).toBeCloseTo(Math.round(uv(0,.96)*768),8);
    street.dispose();
  });

  it.each([1,-1])("reprojects coverage and height together for a small solar step (%s)", sign => {
    const field = new CanopyProjection();
    field.setAlpha(mask);
    const high = leafCard(new Matrix4().makeRotationX(-Math.PI/2).setPosition(1,6,1));
    const bake = (slope: number, time: number, left = -32, enabled = true) => {
      field.begin(left, -32, 64, slope, -slope, time);
      field.project({ cards: [high], limbs: [] });
      field.end(enabled);
    };
    bake(0,1);
    const prior = field.opening(1, .75);
    expect(prior).toBeGreaterThan(.01);
    expect(field.fade.value).toBe(1);
    bake(sign * .025,1.05);
    // A ray emitted at height 4 follows a different intercept to the
    // lattice at height 6. Its old flux must still match the same gap.
    expect(field.opening(1 + sign * .1, .75 - sign * .1, 4)).toBeCloseTo(prior, 7);
    const samples = field.texture.image.data as Uint8Array;
    const previous = new Uint16Array(samples.buffer);
    let count = 0;
    for (let i = 0; i < previous.length; i += 2) {
      if (previous[i] || previous[i+1]) {
        expect(previous[i]).toBe(previous[i+1]);
        ++count;
      }
    }
    expect(count).toBeGreaterThan(20);
    expect(field.fade.value).toBeCloseTo(.25);
    const version = field.texture.version;
    field.follow(sign*.026,-sign*.026,1.1);
    expect(field.fade.value).toBeCloseTo(.5);
    field.follow(sign*.027,-sign*.027,1.21);
    expect(field.fade.value).toBe(1);
    expect(field.texture.version).toBe(version);
    bake(.6,1.25);
    expect(field.fade.value).toBe(1); // Clock jump.
    bake(.61,1.30,-24);
    expect(field.fade.value).toBe(1); // Different tile.
    bake(.62,1.35,-24,false);
    expect(field.ray.w).toBe(0);
    bake(.63,1.40,-24);
    expect(field.fade.value).toBe(1); // Coming back from hardware shadows.
    field.texture.dispose();
  });

  it("casts upper leaves onto bark and lower leaves and retains the original light and wind hooks",()=>{
    const field = new StreetIrradiance([],[],new Texture());
    const leaves = new MeshStandardMaterial({alphaTest:.51}), bark = new MeshStandardMaterial();
    const group=new Group(), card=new PlaneGeometry(1,1);
    group.add(new Mesh(card,leaves),new Mesh(card.clone(),bark));
    const wind={value:.43};
    leaves.onBeforeCompile = shader=>{shader.uniforms.wind=wind;};
    const clock = bakeStreetCanopy(group,leaves,bark,[]);
    for(const m of [leaves,bark]){
      const previous=m.onBeforeCompile, key=m.customProgramCacheKey();
      const restore=field.receiveCanopy(m);
      const shader={ ...ShaderLib.standard, uniforms:{} } as Parameters<typeof m.onBeforeCompile>[0];
      m.onBeforeCompile(shader,{} as WebGLRenderer);
      expect(shader.uniforms.uCanopyNight).toBe(clock);
      expect(shader.uniforms.uCanopyMap.value).toBe(field.branches!.texture);
      if(m===leaves)expect(shader.uniforms.wind).toBe(wind);
      expect(shader.fragmentShader).toContain("vFacadePoint.y + .32");
      expect(shader.fragmentShader).not.toContain("texture2D(uFacadeLeaves");
      expect(m.customProgramCacheKey()).not.toBe(key);
      restore();
      expect(m.onBeforeCompile).toBe(previous);
      expect(m.customProgramCacheKey()).toBe(key);
      m.dispose();
    }
    for(const node of group.children)(node as Mesh).geometry.dispose();
    field.dispose();
  });

  it("falls back before image hydration, then shares one resource with ground and wall", () => {
    const field = new StreetIrradiance([],[],new Texture());
    const detail = field.branches!;
    expect(detail.project(shape)).toBe(false);
    detail.setAlpha(mask);
    field.crowns.push({x:4,z:0,height:4,rx:2,rz:2,shadowMapped:true,shape});
    const sun = new Vector3(1,1,0).normalize();
    field.update(0,0,sun,.1,false);
    expect(detail.ray.w).toBe(1);
    const version = detail.texture.version;
    expect(field.update(0,0,sun,.8,false)).toBe(false);
    expect(detail.texture.version).toBe(version);
    for (const receiver of ["receive","receiveFacade"] as const) {
      const material = new MeshStandardMaterial();
      const restore = field[receiver](material);
      const shader = { ...ShaderLib.standard, uniforms:{} } as Parameters<typeof material.onBeforeCompile>[0];
      material.onBeforeCompile(shader, {} as WebGLRenderer);
      expect(shader.uniforms.uCanopyMap.value).toBe(detail.texture);
      expect(shader.fragmentShader).toContain("branchShade(");
      restore();
    }
    field.update(0,0,sun,.1,true);
    expect(detail.ray.w).toBe(0);
    const dispose = vi.fn();
    detail.texture.addEventListener("dispose",dispose);
    field.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  });
});
