import { ShapeUtils, Vector2 } from 'three';
import { difference } from 'polygon-clipping';
import type { Bounds, Feature, Point } from './types';

const EPS=1e-7;
const area=(p:Point[])=>p.reduce((n,[x,z],i)=>n+x*p[(i+1)%p.length][1]-z*p[(i+1)%p.length][0],0)/2;
const cross=([ax,az]:Point,[bx,bz]:Point,[x,z]:Point)=>(bx-ax)*(z-az)-(bz-az)*(x-ax);
const clean=(p:Point[])=>p.filter((a,i)=>Math.hypot(a[0]-p[(i+p.length-1)%p.length][0],a[1]-p[(i+p.length-1)%p.length][1])>EPS);
const usable=(p:Point[])=>p.length>=3&&Math.abs(area(p))>EPS;
const box=(p:Point[]):Bounds=>[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))];
const overlaps=(a:Bounds,b:Bounds)=>a[0]<b[2]-EPS&&a[2]>b[0]+EPS&&a[1]<b[3]-EPS&&a[3]>b[1]+EPS;
const ccw=(p:Point[])=>area(p)<0?[...p].reverse():p;

export function eraserRectangle(a:Point,b:Point,width:number):Point[]{
  const dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz);
  if(n<.15||width<=0)return [];
  const ox=-dz/n*width/2,oz=dx/n*width/2;
  return [[a[0]-ox,a[1]-oz],[b[0]-ox,b[1]-oz],[b[0]+ox,b[1]+oz],[a[0]+ox,a[1]+oz]];
}
export function isEraserRectangle(points:Point[]){
 if(points.length!==4||Math.abs(area(points))<.03||Math.abs(area(points))>5000)return false;
 const p=ccw(points);
 return p.every((a,i)=>cross(a,p[(i+1)%4],p[(i+2)%4])>EPS);
}

function side(p:Point[],a:Point,b:Point,inward:boolean):Point[]{
  if(!p.length)return [];
  const out:Point[]=[];
  for(let i=0;i<p.length;i++){
    const x=p[i],y=p[(i+1)%p.length],u=cross(a,b,x),v=cross(a,b,y);
    const take=(k:number)=>inward?k>=-EPS:k<=EPS;
    if(take(u))out.push(x);
    if(u*v < -EPS*EPS){
      const t=u/(u-v);
      out.push([x[0]+(y[0]-x[0])*t,x[1]+(y[1]-x[1])*t]);
    }
  }
  return clean(out);
}
function convexParts(input:Point[]):Point[][]{
  const p=ccw(clean(input));
  if(p.every((a,i)=>cross(a,p[(i+1)%p.length],p[(i+2)%p.length])>=-EPS))return [p];
  const pts=[...p],pieces:Point[][]=[];
  while(pts.length>3){
    let ear=-1;
    for(let i=0;i<pts.length;i++){
      const a=pts[(i+pts.length-1)%pts.length],b=pts[i],c=pts[(i+1)%pts.length];
      const turn=cross(a,b,c);
      if(Math.abs(turn)<EPS){ear=i;break;}
      if(turn<0||pts.some(q=>q!==a&&q!==b&&q!==c&&cross(a,b,q)>=-EPS&&cross(b,c,q)>=-EPS&&cross(c,a,q)>=-EPS))continue;
      pieces.push([a,b,c]);ear=i;break;
    }
    if(ear<0)return []; // Invalid input does not delete pavement.
    pts.splice(ear,1);
  }
  return [...pieces,pts];
}
export function subtractCut(subject:Point[],rect:Point[]):Point[][]{
  if(!overlaps(box(subject),box(rect)))return [subject];
  const brush=ccw(rect),convex=convexParts(subject);
  if(!convex.length)return [subject];
  let hit=false;
  const out:Point[][]=[];
  for(const part of convex){
    let inner=part;
    const outer:Point[][]=[];
    for(let i=0;i<brush.length&&usable(inner);i++){
      const a=brush[i],b=brush[(i+1)%brush.length],chunk=side(inner,a,b,false);
      if(usable(chunk))outer.push(chunk);
      inner=side(inner,a,b,true);
    }
    if(usable(inner)){hit=true;out.push(...outer);}else out.push(part);
  }
  return hit?out:[subject];
}

export function applySidewalkCuts(active:Feature[],lineFootprint:(points:Point[],width:number)=>Point[]):Feature[]{
  const cuts=active.filter(f=>f.sidewalkErase).map(f=>({points:f.points,bb:box(f.points)}));
  if(!cuts.length)return active;
  const owners=new Set(active.filter(f=>f.owner&&f.kind==='sidewalk').map(f=>f.owner));
  return active.flatMap(f=>{
    if(f.sidewalkErase||f.kind==='sidewalk'&&owners.has(f.id))return [];
    if(f.kind!=='sidewalk'||f.geometry==='point')return [f];
    const poly=f.geometry==='polygon'?f.points:lineFootprint(f.points,f.width??1.6);
    if(!usable(poly))return [f];
    const bb=box(poly);
    let parts=[poly];
    for(const cut of cuts)if(overlaps(bb,cut.bb))parts=parts.flatMap(p=>subtractCut(p,cut.points));
    if(parts.length===1&&parts[0]===poly)return [f];
    return parts.map((part,i)=>({...f,id:f.id+':clip:'+i,owner:f.owner??f.id,geometry:'polygon',points:part,width:undefined,locked:true}));
  });
}
 
/** Curved road/curb polygons can be concave; preserve holes without visible cuts
 * radiating out across the original pavement. */
export function subtractPavement(subject:Point[],cutter:Point[]):Point[][]{
  if(!usable(subject)||!usable(cutter)||!overlaps(box(subject),box(cutter)))return [subject];
  try {
    const result=difference([subject],[cutter]);
    const remainingArea=result.reduce((sum,poly)=>sum+Math.abs(area(poly[0]))-
      poly.slice(1).reduce((n,ring)=>n+Math.abs(area(ring)),0),0);
    if(Math.abs(Math.abs(area(subject))-remainingArea)<.0001)return [subject];
    return result.flatMap(([exterior,...holes])=>{
      const outline=clean(exterior), inner=holes.map(clean).filter(usable);
      if(!usable(outline))return [];
      if(!inner.length)return [outline];
      const vertices=[outline,...inner].flat();
      const vectors=(ring:Point[])=>ring.map(([x,y])=>new Vector2(x,y));
      return ShapeUtils.triangulateShape(vectors(outline),inner.map(vectors))
        .map(triangle=>triangle.map(index=>vertices[index])).filter(usable);
    });
  }catch{
    // Malformed input must never remove the already authored surface.
    return [subject];
  }
}
