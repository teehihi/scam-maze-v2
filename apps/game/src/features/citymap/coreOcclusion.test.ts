import { Box3, Group, MeshBasicMaterial, PerspectiveCamera, Ray, Scene, Vector3, type WebGLRenderer } from "three";
import { describe, expect, it, vi } from "vitest";
import { installCoreOcclusion, StreetSightline, type StreetMass } from "./coreOcclusion";

function street() {
  const scene=new Scene();
  const near=new Group(), far=new Group();
  scene.add(near,far);
  far.visible=false;
  const eye=new Vector3(-6.3,1.62,-70.6);
  const core=new Group();
  core.position.set(-346.75,0,211);
  scene.add(core);
  scene.updateMatrixWorld();
  const target=new Box3(new Vector3(-448,-7,153),new Vector3(-245,35,288));
  const material=new MeshBasicMaterial();
  const walls:StreetMass[]=[[-18.35,-68.97,-61.03,12],[-18.55,-60.97,-54.03,9],
    [-18.05,-53.97,-48.03,7],[-18.45,-47.97,-43.73,12]].map(([x1,z0,z1,heightM])=>
    ({ x0:x1-7.8,x1,z0,z1,heightM,near,far,material }));
  const check=new StreetSightline();
  return {scene,near,far,eye,core,target,walls,material,check};
}

describe("conservative neighbourhood visibility",()=>{
  it("requires complete angular coverage by drawn, opaque street masses in both LODs",()=>{
    const {scene,near,far,eye,target,walls,material,check}=street();
    const covered=()=>check.covered(eye,target,walls,scene);
    expect(covered()).toBe(true);
    near.visible=false;
    expect(covered()).toBe(false);
    far.visible=true;
    expect(covered()).toBe(true);
    material.transparent=true;
    expect(covered()).toBe(false);
    material.transparent=false;
    material.depthWrite=false;
    expect(covered()).toBe(false);
    material.depthWrite=true;
    far.position.x=3;far.updateMatrixWorld();
    expect(covered()).toBe(false);
    far.position.x=0;far.updateMatrixWorld();
    expect(covered()).toBe(true);
    material.wireframe=true;
    expect(covered()).toBe(false);
    material.wireframe=false;
    far.matrixWorld.elements[4]=.12;
    expect(covered()).toBe(false);
    far.updateMatrixWorld();
    eye.y=9.5;
    expect(covered()).toBe(false);
    eye.y=-.4;
    expect(covered()).toBe(false);
  });

  it("keeps open street views, narrow gaps, near targets and rooftop silhouettes",()=>{
    const {scene,near,far,eye,target,walls,material,check}=street();
    // At this oblique angle the rear corner of the second building
    // still covers the edge. Removing it opens a real gap.
    expect(check.covered(eye,target,walls.slice(1),scene)).toBe(true);
    expect(check.covered(eye,target,walls.slice(2),scene)).toBe(false);
    const wall={x0:-8,x1:8,z0:10,z1:11,heightM:9,near,far,material};
    const view=new Vector3(0,1.6,0);
    const box=new Box3(new Vector3(-80,0,240),new Vector3(80,20,360));
    expect(check.covered(view,box,[wall],scene)).toBe(true);
    expect(check.covered(view,box,[{...wall,x1:-.001},{...wall,x0:.001}],scene)).toBe(false);
    expect(check.covered(view,box,[{...wall,z0:241,z1:244}],scene)).toBe(false);
    box.max.y=230;
    expect(check.covered(view,box,[wall],scene)).toBe(false);
    box.min.z=120;
    box.max.y=8;
    expect(check.covered(view,box,[wall],scene)).toBe(false);
  });

  it("only rejects targets whose sightlines intersect a solid before reaching them, on either axis",()=>{
    const {scene,eye,target,walls,check}=street();
    const ray=new Ray(), hit=new Vector3(), sample=new Vector3(), corner=new Vector3();
    let seed=12175, accepted=0, total=0;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for (const sign of [-1,1]) for (const turn of [true,false]) {
      function transform({x,y,z}:Vector3) {
        return turn ? new Vector3(z,y,sign*x) : new Vector3(sign*x,y,z);
      }
      const bounds=new Box3().setFromPoints([transform(target.min),transform(target.max)]);
      const boxes=walls.map(w=>new Box3().setFromPoints([
        transform(new Vector3(w.x0,0,w.z0)),transform(new Vector3(w.x1,w.heightM,w.z1)),
      ]));
      const masses=boxes.map(({min,max},i)=>({...walls[i],x0:min.x,x1:max.x,z0:min.z,z1:max.z}));
      for(let j=0;j<80;j++) {
        const origin=transform(eye.clone().add(new Vector3(rand()*17-7,rand()*2,rand()*23-12)));
        total++;
        if(!check.covered(origin,bounds,masses,scene))continue;
        accepted++;
        for(let i=0;i<36;i++) {
          if(i<8) corner.set(i&1,(i>>1)&1,i>>2);
          else corner.set(rand(),rand(),rand());
          bounds.getSize(sample).multiply(corner).add(bounds.min);
          const distance=origin.distanceToSquared(sample);
          ray.set(origin,sample.sub(origin).normalize());
          const blocked=boxes.some(box=>ray.intersectBox(box,hit)&&origin.distanceToSquared(hit)<distance);
          if(!blocked)throw Error("A visible point would have been culled");
        }
      }
    }
    expect(accepted).toBeGreaterThan(10);
    expect(accepted).toBeLessThan(total);
  });

  it("restores the complete scene for nested cameras, lighting, off-axis views and disposal",()=>{
    const {scene,core,eye,walls}=street();
    const camera=new PerspectiveCamera(),mirror=new PerspectiveCamera();
    camera.position.copy(eye);camera.updateMatrixWorld();
    const renderer={xr:{isPresenting:false},shadowMap:{enabled:true},clippingPlanes:[]} as unknown as WebGLRenderer;
    const dispatch=(key:"onBeforeRender"|"onAfterRender",view=camera)=>
      scene[key](renderer,scene,view,null!,null!,null!);
    const before=scene.onBeforeRender=vi.fn(),after=scene.onAfterRender=vi.fn();
    const stop=installCoreOcclusion(scene,camera,core,walls);
    dispatch("onBeforeRender");
    expect(core.visible).toBe(false);
    dispatch("onBeforeRender",mirror);
    expect(core.visible).toBe(true);
    dispatch("onAfterRender",mirror);
    expect(core.visible).toBe(false);
    dispatch("onAfterRender");
    expect(core.visible).toBe(true);
    expect(before).toHaveBeenCalledTimes(2);
    expect(after).toHaveBeenCalledTimes(2);
    camera.near=1;
    dispatch("onBeforeRender");
    expect(core.visible).toBe(true);
    dispatch("onAfterRender");
    camera.near=.1;
    core.visible=false;
    dispatch("onBeforeRender");dispatch("onAfterRender");
    expect(core.visible).toBe(false);
    core.visible=true;
    camera.position.y=20;camera.updateMatrixWorld();
    dispatch("onBeforeRender");
    expect(core.visible).toBe(true);
    dispatch("onAfterRender");
    camera.position.copy(eye);camera.updateMatrixWorld();
    dispatch("onBeforeRender");
    stop();
    expect(core.visible).toBe(true);
    expect(scene.onBeforeRender).toBe(before);
    expect(scene.onAfterRender).toBe(after);
  });
});
