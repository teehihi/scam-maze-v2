// @vitest-environment node
import { expect, it } from "vitest";
import { ShaderLib, Vector3, type WebGLRenderer } from "three";
import { DraftKerbs, graniteKerb } from "./draftKerbs";
import { StreetIrradiance } from "./streetIrradiance";
import type { SurfacePoint, SurfaceTile } from "./citySurface";

const tile = (...asphalt: SurfacePoint[][]): SurfaceTile => ({asphalt,sidewalk:[]});
const road = (x0:number,x1:number,z=0):SurfacePoint[] => [[x0,z-3],[x1,z-3],[x1,z],[x0,z]];
const path:SurfacePoint[] = [[0,0],[8,0],[8,2],[0,2]];

it("supports a continuous kerb across clipped cells without capping an open gap", () => {
  const kerbs = new DraftKerbs([tile(road(-2,1)),tile(road(1,3),road(5,10))]);
  kerbs.append(path,()=>.16);
  const g=kerbs.build()!;
  const pos=g.getAttribute("position");
  expect(pos.count).toBe(3*8);
  expect(g.index!.count).toBe(3*18);
  const normal = g.getAttribute("normal");
  expect(normal.getZ(0)).toBeCloseTo(-1);
  expect(normal.getY(3)).toBeCloseTo(1);
  const x = Array.from({length:6},(_,i)=>pos.getX(i*4));
  expect(x).toEqual([0,1,1,3,5,8]);
  expect(g.getAttribute("uv").getX(4)).toBeCloseTo(g.getAttribute("uv").getX(8));
  g.dispose();
});

it("tapers at a crossing and follows the local bridge elevation", () => {
  const kerbs = new DraftKerbs([tile(road(0,8))]);
  kerbs.append(path,x=>.004+.156*x/8,()=>.47);
  const g=kerbs.build()!;
  const pos=g.getAttribute("position");
  expect(pos.getZ(3)).toBeCloseTo(0);
  expect(pos.getY(3)).toBeCloseTo(.474);
  expect(pos.getY(7)).toBeCloseTo(.632);
  expect(pos.getZ(7)).toBeCloseTo(.131);
  expect(pos.getY(4)).toBeLessThan(.47);
  g.dispose();
});

it("matches an angled carriageway and ignores neighbouring and same-facing edges", () => {
  const rotate = (p:SurfacePoint[]):SurfacePoint[] => p.map(([x,z])=>[.6*x-.8*z,.8*x+.6*z]);
  const kerbs = new DraftKerbs([tile(rotate(road(2,5)))]);
  kerbs.append(rotate(path),()=>.16);
  const g=kerbs.build()!;
  expect(g.index!.count).toBe(18);
  const n=new Vector3().fromBufferAttribute(g.getAttribute("normal"),0);
  expect(n.dot(new Vector3(.8,0,-.6))).toBeCloseTo(1);
  g.dispose();
  const empty = new DraftKerbs([tile(road(0,8,-.25),path)]);
  empty.append(path,()=>.16);
  expect(empty.build()).toBeUndefined();
});

it("keeps stone seams and wetting through the live street lighting patch", () => {
  const wet={value:.7};
  const material=graniteKerb(wet);
  const sky = new StreetIrradiance([], []);
  const restore = sky.receive(material);
  const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0];
  material.onBeforeCompile(shader,{} as WebGLRenderer);
  expect(shader.uniforms.uKerbWet).toBe(wet);
  expect(shader.uniforms.uStreetIrradiance.value).toBe(sky.texture);
  expect(shader.fragmentShader).toContain("float gutter");
  restore();
  material.dispose();
  sky.texture.dispose();
});
