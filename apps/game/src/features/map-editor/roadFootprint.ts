import type { Feature, Point } from './types';
 
const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/** Baseline asphalt may contain repeated clipped corners. Drop only near duplicates. */
export function cleanAsphaltRing(points:Point[]):Point[]{
  const ring=points.filter((p,i)=>i===0||distance(p,points[i-1])>1e-6);
  if(ring.length>1&&distance(ring[0],ring.at(-1)!)<=1e-6)ring.pop();
  return ring;
}
 
/** Infer a path only for unambiguous straight strips, not junctions or end caps. */
export function rectRoadPath(f:Feature):Feature|undefined{
  if(f.kind!=='road'||f.geometry!=='polygon'||f.owner)return;
  const ring=cleanAsphaltRing(f.points);
  if(ring.length!==4)return;
  const lengths=ring.map((p,i)=>distance(p,ring[(i+1)%4]));
  const i=lengths[0]>=lengths[1]?0:1;
  const length=lengths[i], width=lengths[(i+1)%4];
  if(width<.35||length/width<1.65||Math.abs(length-lengths[(i+2)%4])>.04||
      Math.abs(width-lengths[(i+3)%4])>.04)return;
  const [a,b,c,d]=[0,1,2,3].map(j=>ring[(i+j)%4]);
  const dot=((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(length*width);
  if(Math.abs(dot)>.008)return;
  const midpoint=([x,z]:Point,[u,v]:Point):Point=>[(x+u)/2,(z+v)/2];
  return {...f,geometry:'line',width,points:[midpoint(a,d),midpoint(b,c)]};
}
