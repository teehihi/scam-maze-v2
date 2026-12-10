import type { Point } from './types';
 
export type RoadEnd = 'start' | 'end';
export function roadEndBasis(points: readonly Point[], end: RoadEnd) {
  const point = end === 'start' ? points[0] : points.at(-1);
  if (!point) return;
  const inward = end === 'start' ? points.slice(1) : points.slice(0,-1).reverse();
  for (const p of inward) {
    const dx=point[0]-p[0], dz=point[1]-p[1], length=Math.hypot(dx,dz);
    if (length>.01) return { point, direction:[dx/length,dz/length] as Point };
  }
}
 
/** Append or prepend one vertex; the old path is never shortened or moved. */
export function extendRoadPoints(points: readonly Point[], end: RoadEnd, tip: Point): Point[] | undefined {
  const basis=roadEndBasis(points,end);
  if(!basis || points.length>=512 || !tip.every(Number.isFinite))return;
  const dx=tip[0]-basis.point[0], dz=tip[1]-basis.point[1];
  if(Math.hypot(dx,dz)<.3 || dx*basis.direction[0]+dz*basis.direction[1]<-.05)return;
  const next=points.map(([x,z]):Point=>[x,z]);
  if(end==='start')next.unshift(tip);else next.push(tip);
  return next;
}
 
/** Find untouched original geometry within a path extended at either end. */
export function extendedRoadRuns(original: readonly Point[], next: readonly Point[]): Point[][] {
  if(original.length<2 || next.length<=original.length)return [];
  const start=next.findIndex((_,i)=>i+original.length<=next.length &&
    original.every(([x,z],j)=>next[i+j][0]===x && next[i+j][1]===z));
  if(start<0)return [];
  const end=start+original.length;
  return [...(start>0?[next.slice(0,start+1)]:[]),...(end<next.length?[next.slice(end-1)]:[])];
}
 
/** A tangent at the existing road edge, then a smooth bend to the dragged endpoint. */
export function curvedRoadRun(start:Point,outward:Point,tip:Point,width:number):Point[] {
  const dx=tip[0]-start[0], dz=tip[1]-start[1], length=Math.hypot(dx,dz);
  const side=outward[0]*dz-outward[1]*dx, dot=outward[0]*dx+outward[1]*dz;
  if(length<1 || dot<-.05 || Math.abs(side)/length<.12)return [start,tip];
  const chord:Point=[dx/length,dz/length];
  const lead=Math.min(length*.46,Math.max(2.5,width*1.1));
  const a:Point=[start[0]+outward[0]*lead,start[1]+outward[1]*lead];
  const b:Point=[tip[0]-chord[0]*length*.32,tip[1]-chord[1]*length*.32];
  const count=Math.max(8,Math.min(18,Math.ceil(length/1.7)));
  const points:Point[]=[start];
  for(let i=1;i<count;i++){
    const t=i/count,u=1-t;
    points.push([0,1].map(j=>u*u*u*start[j]+3*u*u*t*a[j]+3*u*t*t*b[j]+t*t*t*tip[j]) as Point);
  }
  return [...points,tip];
}
 
export function extendRoadWithCurve(points:readonly Point[],end:RoadEnd,tip:Point,width:number):Point[]|undefined{
  const next=extendRoadPoints(points,end,tip), basis=roadEndBasis(points,end);
  if(!next||!basis)return;
  const run=curvedRoadRun(basis.point,basis.direction,tip,width);
  if(points.length+run.length-1>512)return next;
  return end==='start'?[...run.slice(1).reverse(),...points]:[...points,...run.slice(1)];
}
 
/** Older drafts used a single sharp segment. Render that join with a tangent too. */
export function styledExtensionRuns(original:readonly Point[],next:readonly Point[],width:number):Point[][] {
  return extendedRoadRuns(original,next).map(run=>{
    if(run.length!==2)return run;
    const start=original[0], atStart=run[1][0]===start[0]&&run[1][1]===start[1];
    const basis=roadEndBasis(original,atStart?'start':'end');
    if(!basis)return run;
    return atStart?curvedRoadRun(run[1],basis.direction,run[0],width).reverse():
      curvedRoadRun(run[0],basis.direction,run[1],width);
  });
}

/** Positive distance removes path from the grabbed tip, preserving the rest and the far endpoint. */
export function trimRoadPoints(points: readonly Point[], end: RoadEnd, distance: number): Point[] | undefined {
  if(!Number.isFinite(distance)||distance<.3||points.length<2)return;
  const fromTip=end==='start'?[...points]:[...points].reverse();
  const lengths=fromTip.slice(1).map(([x,z],i)=>Math.hypot(x-fromTip[i][0],z-fromTip[i][1]));
  let left=Math.min(distance,lengths.reduce((a,b)=>a+b,0)-.8);
  if(left<.3)return;
  for(let i=0;i<lengths.length;i++){
    const len=lengths[i],b=fromTip[i+1];
    if(len<=left){left-=len;continue;}
    const a=fromTip[i],t=left/len;
    const trimmed:Point[]=[[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],...fromTip.slice(i+1)];
    return end==='start'?trimmed:trimmed.reverse();
  }
}
