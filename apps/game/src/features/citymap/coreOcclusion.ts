import { Box3, Matrix4, PerspectiveCamera, Vector3, type Camera, type Material, type Object3D, type Scene } from "three";
import type { CityRect } from "./cityGen";

/** Both street LODs build precisely this opaque box in the same coordinates.
 * No roof grids, approximate building footprints or collision boxes qualify. */
export type StreetMass = CityRect & {
  heightM:number;
  near:Object3D;
  far:Object3D;
  material:Material;
};

const identity = new Matrix4();

function drawn(group:Object3D,scene:Scene) {
  if(!group.matrixWorld.equals(identity))return false;
  for(let item:Object3D|null=group;item;item=item.parent) {
    if(!item.visible)return false;
    if(item===scene)return true;
  }
  return false;
}

const inset=.055;

/** Conservative whole-district test. Project the entire target onto a
 * vertical plane perpendicular to its dominant ground axis. A wall can
 * contribute an interval only if it spans every possible vertical slope,
 * at every depth of that wall. Horizontal intervals must overlap without
 * a gap, even at oblique views between adjacent shopfronts.
 */
export class StreetSightline {
  private readonly intervals:{lo:number;hi:number}[]=[];
  private readonly active:{lo:number;hi:number}[]=[];
  private readonly centre=new Vector3();

  covered(eye:Vector3, target:Box3, walls:readonly StreetMass[], scene:Scene) {
    const {min,max}=target;
    if(target.isEmpty()||!Number.isFinite(eye.x+eye.y+eye.z+min.x+min.y+min.z+max.x+max.y+max.z))return false;
    const delta=target.getCenter(this.centre).sub(eye);
    const alongX=Math.abs(delta.x)>Math.abs(delta.z);
    const travel=alongX?"x":"z", lateral=alongX?"z":"x";
    const sign=Math.sign(delta[travel]);
    const a=(target.min[travel]-eye[travel])*sign,b=(target.max[travel]-eye[travel])*sign;
    const near=Math.min(a,b),far=Math.max(a,b);
    if(near<180)return false;
    const l=target.min[lateral]-eye[lateral],r=target.max[lateral]-eye[lateral];
    let lo=Math.min(l/near,l/far);
    const hi=Math.max(r/near,r/far);
    const bottom=target.min.y-eye.y,top=target.max.y-eye.y;
    const down=Math.min(bottom/near,bottom/far,0), up=Math.max(top/near,top/far,0);
    const useful=this.active;
    useful.length=0;
    for(const wall of walls) {
      const x0=((alongX?wall.x0:wall.z0)-eye[travel])*sign;
      const x1=((alongX?wall.x1:wall.z1)-eye[travel])*sign;
      const d0=Math.min(x0,x1)+inset,d1=Math.max(x0,x1)-inset;
      if(d0<.6||d0>=d1||d1>=near||!Number.isFinite(wall.heightM+d0+d1))continue;
      if(eye.y+down*d1<inset||eye.y+up*d1>wall.heightM-inset)continue;
      const y0=(alongX?wall.z0:wall.x0)+inset-eye[lateral];
      const y1=(alongX?wall.z1:wall.x1)-inset-eye[lateral];
      const min=Math.min(y0/d0,y0/d1), max=Math.max(y1/d0,y1/d1);
      if(min>=max||min>hi||max<lo||!Number.isFinite(min+max))continue;
      const m=wall.material;
      if(!m.visible || m.transparent || m.alphaTest || m.alphaHash || m.clippingPlanes?.length || !m.depthWrite || !m.depthTest || ("wireframe" in m && m.wireframe))continue;
      if(!drawn(wall.near,scene)&&!drawn(wall.far,scene))continue;
      const item=this.intervals[useful.length]??={lo:0,hi:0};
      item.lo=min;
      item.hi=max;
      useful.push(item);
    }
    useful.sort((a,b)=>a.lo-b.lo);
    for(const p of useful) {
      if(p.lo>lo)return false;
      if(p.hi>=hi)return true;
      lo=Math.max(lo,p.hi);
    }
    return false;
  }
}

/** Scope visibility to the primary colour pass. A nested planar camera has
 * its own line of sight, and collision, updates and raycasting outside a draw
 * always see the complete root. The neighbourhood is already hydrated here.
 */
export function installCoreOcclusion(scene:Scene, camera:Camera, root:Object3D, walls:readonly StreetMass[]) {
  const check=new StreetSightline();
  const eye=new Vector3();
  // Include all original geometry, with extra allowance for moving riders,
  // pedestrians, point sprites, swinging doors and the full 140 m street.
  const box=new Box3().setFromObject(root);
  const centre=root.getWorldPosition(new Vector3());
  box.expandByPoint(new Vector3(centre.x-98,centre.y-4,centre.z-55));
  box.expandByPoint(new Vector3(centre.x+98,centre.y+32,centre.z+74));
  box.expandByScalar(3);
  const initial=root.matrixWorld.clone();
  const before=scene.onBeforeRender,after=scene.onAfterRender;
  const stack:boolean[]=[];
  const start:Scene["onBeforeRender"]=function(...args) {
    before.apply(scene,args);
    const [renderer,,view]=args;
    stack.push(root.visible);
    root.visible=stack[0];
    if(!root.visible || view!==camera || !(view instanceof PerspectiveCamera) || view.near>.25 ||
       scene.overrideMaterial || renderer.xr.isPresenting ||
       renderer.clippingPlanes.length || !view.layers.isEnabled(0) || !root.matrixWorld.equals(initial))return;
    eye.setFromMatrixPosition(view.matrixWorld);
    // Frame-centred sun coverage is less than 220 m deep. Keep the whole
    // caster set near the shadow camera, even for fully hidden scenery.
    if(renderer.shadowMap.enabled&&box.distanceToPoint(eye)<265)return;
    if(check.covered(eye,box,walls,scene))root.visible=false;
  };
  const end:Scene["onAfterRender"]=function(...args) {
    if(stack.length)root.visible=stack.pop()!;
    after.apply(scene,args);
  };
  scene.onBeforeRender=start;
  scene.onAfterRender=end;
  return ()=>{
    if(stack.length)root.visible=stack[0];
    stack.length=0;
    if(scene.onBeforeRender===start)scene.onBeforeRender=before;
    if(scene.onAfterRender===end)scene.onAfterRender=after;
  };
}
