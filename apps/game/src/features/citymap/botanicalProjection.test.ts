import { describe, expect, it, vi } from "vitest";
import { Group, InstancedMesh, Matrix4, MeshStandardMaterial, PlaneGeometry, ShaderLib, Texture, Vector3, type WebGLRenderer } from "three";
import type { ShadePlanting } from "../testbus/openworld/world/foliageAndProps";
import { sprigCells } from "./botanicalProjection";
import { CanopyProjection, coverageLevels, leafCard, type TreeShape } from "./canopyProjection";
import { StreetIrradiance } from "./streetIrradiance";

const sun = new Vector3(1,1,0).normalize();
const opaque = new Uint8Array(96*96).fill(255);

function sample(data: Uint8Array, x: number, z: number, channel = 0) {
  return data[(Math.floor((32+z)*12)*768+Math.floor((32+x)*12))*4+channel];
}

function shadeTree() {
  const h = new Texture({width: 1, height: 1} as HTMLImageElement);
  const plane = new PlaneGeometry(3,2,3,4).rotateX(-Math.PI/2);
  const leaves = new InstancedMesh(plane,new MeshStandardMaterial({map:h}),20);
  const trunks = new InstancedMesh(plane,new MeshStandardMaterial(),2);
  const parent = new Group();
  parent.add(leaves,trunks);
  const trees = [
    {x:5,y:0,z:0,scale:1,leafCards:8,width:{x:.81,z:.69}},
    {x:185,y:0,z:0,scale:1.2,leafCards:12},
  ];
  let k = 0;
  for (const [index,tree] of trees.entries()) {
    trunks.setMatrixAt(index,new Matrix4().setPosition(tree.x,0,tree.z));
    for (let i=0;i<tree.leafCards;i++) leaves.setMatrixAt(k++,new Matrix4().setPosition(tree.x,5,tree.z));
  }
  const batch: ShadePlanting = { trees, leaves, trunks,
    wood: [{start:new Vector3(),end:new Vector3(0,3,0),radius:.18}] };
  return { batch, parent };
}

function addTestTrees(field: StreetIrradiance, batch: ShadePlanting, readable = true) {
  const rgba = new Uint8ClampedArray(96*96*4);
  for (let i=0;i<96*48;i++) if (i%96<48) rgba[4*i+3] = 255;
  const context = { drawImage: vi.fn(), getImageData: () => ({ data: rgba }) };
  const canvas: { getContext(type: "2d"): CanvasRenderingContext2D | null } = HTMLCanvasElement.prototype;
  const spy = vi.spyOn(canvas,"getContext").mockReturnValue(
    readable ? context as unknown as CanvasRenderingContext2D : null,
  );
  try { field.addPlantings([batch]); } finally { spy.mockRestore(); }
  if (readable) expect(context.drawImage).toHaveBeenCalledTimes(1);
}

describe("instanced street trees", () => {
  it("uses the actual bent, rescaled template and each cell's original UV rectangle", () => {
    const g = new PlaneGeometry(2,2,3,4);
    const p = g.getAttribute("position");
    for (let i=0;i<p.count;i++) p.setZ(i,-.15*p.getX(i)**2 - .22*(1+p.getY(i))**2);
    g.scale(1.43,1.32,1.43);
    const cells = sprigCells(g);
    expect(cells).toHaveLength(12);
    for (const [k,c] of cells.entries()) {
      const corner = c.origin.clone().addScaledVector(c.u,-.5).addScaledVector(c.v,.5);
      const i = g.index!.getX(k*6);
      expect(corner.distanceTo(new Vector3().fromBufferAttribute(p,i))).toBeLessThan(1e-6);
      expect(c.uv.x-c.uv.w/2).toBeCloseTo(g.getAttribute("uv").getX(i));
      expect(c.uv.y-c.uv.h/2).toBeCloseTo(1-g.getAttribute("uv").getY(i));
    }
  });

  it("samples a sprig, not the native leaf texture, and drops detail beyond the active sun path", () => {
    const field = new StreetIrradiance([],[],new Texture());
    field.branches!.setAlpha(opaque);
    const {batch,parent} = shadeTree();
    addTestTrees(field,batch);
    const [near,far] = field.crowns;
    expect(near.rx).toBeCloseTo(3.4*.81);
    expect(near.rz).toBeCloseTo(3.4*.69);
    expect(near.shape).toBeUndefined();
    field.update(0,0,sun,.1,false);
    expect(near.shape?.cards).toHaveLength(8*12);
    expect(near.sprays).toHaveLength(4);
    expect(near.shape?.limbs[0].b).toEqual([5,3,0]);
    expect(far.shape).toBeUndefined();
    const data = field.branches!.airCoverage;
    expect(sample(data,-.7,-.6)).toBeGreaterThan(200);
    expect(sample(data,-.7,.6)).toBe(0);
    expect(sample(data,.7,-.6)).toBe(0);
    const old = near.shape;
    expect(field.update(1,0,sun,.2,false)).toBe(false);
    expect(near.shape).toBe(old);
    parent.visible=false;
    expect(field.update(1,0,sun,.2,false)).toBe(true);
    expect(near.shape).toBeUndefined();
    expect(field.scatter!.mesh.geometry.instanceCount).toBe(0);
    parent.visible=true;
    field.update(180,0,sun,.1,false);
    expect(far.shape?.cards).toHaveLength(12*12);
    expect(far.shape?.limbs[0].a[0]).toBe(185);
    const projectedX = far.x - 5 - (field.bounds.x + 32);
    expect(sample(data,projectedX-.7,-.6)).toBeGreaterThan(200);
    field.dispose();
  });

  it("keeps the analytic fallback when a batch's image cannot be read", () => {
    const field = new StreetIrradiance([],[],new Texture());
    addTestTrees(field,shadeTree().batch,false);
    field.update(0,0,sun,.1,false);
    expect(field.crowns[0].planted).toBeUndefined();
    expect(field.branches!.hasLeaves).toBe(false);
    expect((field.texture.image.data as Uint8Array).some((v,i)=>i%4===0&&v>0)).toBe(true);
    field.dispose();
  });

  it("shares roof occlusion with moving leaf and bark materials and restores their original hooks", () => {
    const sky = new StreetIrradiance([{x0:3,x1:4,z0:-2,z1:2,heightM:8}],[],new Texture());
    const {batch} = shadeTree();
    const surface = batch.leaves.material;
    const wind = vi.fn();
    surface.onBeforeCompile = wind;
    const oldKey = surface.customProgramCacheKey();
    addTestTrees(sky,batch);
    const shader = {...ShaderLib.standard, uniforms:{}} as Parameters<typeof surface.onBeforeCompile>[0];
    surface.onBeforeCompile(shader, {} as WebGLRenderer);
    expect(wind).toHaveBeenCalledOnce();
    expect(shader.vertexShader).toContain("instanceMatrix * facadePoint");
    expect(shader.fragmentShader).toContain("sprigSun");
    expect(shader.fragmentShader).toContain("directionalLights[0].direction");
    expect(shader.uniforms.uPlantAir.value).toBe(sky.scatter!.air!.texture);
    sky.update(0,0,sun,.1,false);
    expect(shader.uniforms.uPlantAirStrength.value).toBe(1);
    const texture = sky.scatter!.air!.texture;
    const version = texture.version;
    sky.update(0,0,new Vector3(0,1,0),.1,false);
    expect(texture.version).toBeGreaterThan(version);
    expect(sky.scatter!.mesh.geometry.instanceCount).toBe(0);
    sky.update(0,0,sun,.1,true);
    expect(shader.uniforms.uPlantAirStrength.value).toBe(0);
    sky.dispose();
    expect(surface.onBeforeCompile).toBe(wind);
    expect(surface.customProgramCacheKey()).toBe(oldKey);
  });

  it("keeps the wall shadow on a cabinet even on a block without trees", () => {
    const sky = new StreetIrradiance([{x0:3,x1:5,z0:-2,z1:2,heightM:8}],[],new Texture());
    const surface = new MeshStandardMaterial();
    surface.userData.saigonGround = "furniture";
    const original = surface.onBeforeCompile;
    const restore = sky.receive(surface);
    const shader = {...ShaderLib.standard, uniforms:{}} as Parameters<typeof surface.onBeforeCompile>[0];
    surface.onBeforeCompile(shader, {} as WebGLRenderer);
    expect(shader.uniforms.uSurfaceLight).toBe(sky.lights.uniforms.uStreetLight);
    expect(shader.uniforms.uStreetIrradiance).toBeUndefined();
    expect(shader.fragmentShader).toContain("exteriorFilm");
    expect(shader.fragmentShader).not.toContain("sprigSun");
    const grid = sky.scatter!.air!;
    const version = grid.texture.version;
    sky.addFixtures([{x0:-.32,x1:.32,z0:-.24,z1:.24,heightM:1.3,shadowMapped:false}]);
    sky.update(0,0,sun,.1,false);
    expect(grid.texture.version).toBeGreaterThan(version);
    expect(grid.pixels[4*(128*256+128)]).toBeGreaterThan(30);
    expect(shader.uniforms.uPlantAirStrength.value).toBe(1);
    expect(sky.scatter!.mesh.geometry.instanceCount).toBe(0);
    sky.update(100,100,sun,.1,false);
    expect(shader.uniforms.uPlantAirStrength.value).toBe(0);
    restore();
    expect(surface.onBeforeCompile).toBe(original);
    sky.dispose();
  });

  it("retains the four alpha neighbours and repeats both borders of each level", () => {
    const image = Uint8Array.from(opaque, (_, i) => (i*71+13)%253);
    const levels = coverageLevels(image);
    let alpha = image;
    for (const [i, level] of levels.entries()) {
      const n = 96 >> i;
      expect(level.length).toBe(n*n);
      for (const x of [0, 2, n-1]) for (const y of [0, n/2, n-1]) {
        const word = level[y*n+x];
        const at = (u:number,v:number) => alpha[Math.min(n-1,y+v)*n+Math.min(n-1,x+u)];
        expect([word&255,(word>>>8)&255,(word>>>16)&255,word>>>24]).toEqual([at(0,0),at(1,0),at(0,1),at(1,1)]);
      }
      const next = new Uint8Array(n*n/4);
      for (let k=0;k<next.length;k++) {
        const j = 2*(k%(n/2)) + 2*n*Math.floor(k/(n/2));
        next[k] = Math.round((alpha[j]+alpha[j+1]+alpha[j+n]+alpha[j+n+1])/4);
      }
      alpha = next;
    }
  });

  it("shares the light path in air but excludes shadow-map casters from hardware receivers", () => {
    const atlas = new CanopyProjection();
    const shape = (x:number):TreeShape => ({
      cards:[leafCard(new Matrix4().makeRotationX(-Math.PI/2).setPosition(x,4,0))],
      limbs:[{a:[x,0,2],b:[x,3,2],radius:.2}], masks:coverageLevels(opaque),
    });
    const mapped = shape(-4), barkOnly = shape(1), noCaster = shape(5);
    const render = (time:number,extra:boolean) => {
      atlas.begin(-32,-32,64,0,0,time);
      atlas.project(mapped);
      if (extra) {
        atlas.project(barkOnly,"leaves");
        atlas.project(noCaster,"whole");
      }
      atlas.end(false);
      return atlas.texture.image.data as Uint8Array;
    };
    const surface = render(1,true);
    expect(atlas.ray.w).toBe(1);
    for (const x of [-4,1,5]) {
      expect(sample(atlas.airCoverage,x,0)).toBeGreaterThan(180);
      expect(sample(atlas.airCoverage,x,2)).toBeGreaterThan(180);
      expect(sample(surface,x,0)>180).toBe(x!==-4);
      expect(sample(surface,x,2)>180).toBe(x===5);
    }
    render(1.1,true);
    expect(sample(surface,-4,0,2)).toBe(0);
    expect(sample(surface,1,0,2)).toBeGreaterThan(180);
    render(1.2,false);
    expect(atlas.ray.w).toBe(0);
    expect(atlas.hasLeaves).toBe(true);
    expect(sample(render(1.3,true),-4,0)).toBe(0);
    atlas.begin(-32,-32,64,0,0,2);
    atlas.project(mapped);
    atlas.end();
    expect(sample(atlas.texture.image.data as Uint8Array,-4,0)).toBeGreaterThan(180);
    atlas.texture.dispose();
  });
});
