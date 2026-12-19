import { Atelier, type Skin, type V3 } from '../atelier';
import type { Point } from '../geometry';

/** Revolve a radius / height section in metres, with a separate vertex at
 * the texture seam and a single triangle per sector at each spindle tip. */
export function turn(a:Atelier, at:V3, section:Point[], skin:Skin, facets=32,
                     orient?:(v:V3)=>V3) {
  const p:V3[]=[], norm:V3[]=[], uv:Point[]=[], index:number[]=[];
  const count=facets+1;
  let length=0;
  const radius=Math.max(...section.map(([r])=>r));
  for(let j=0;j<section.length;j++) {
    const [r,y]=section[j];
    const [l,h]=section[Math.max(0,j-1)];
    const [u,v]=section[Math.min(section.length-1,j+1)];
    const slope=Math.max(.000001,Math.hypot(u-l,v-h));
    length+=Math.hypot(r-l,y-h);
    for(let k=0;k<=facets;k++) {
      const f=k*Math.PI*2/facets, c=Math.cos(f), s=Math.sin(f);
      const point:V3=[r*c,y,r*s], normal:V3=[c*(v-h)/slope,(l-u)/slope,s*(v-h)/slope];
      p.push(orient?orient(point):point);
      norm.push(orient?orient(normal):normal);
      uv.push([f*radius,length]);
      if(j && k<facets) {
        const i=(j-1)*count+k;
        if(l>0)index.push(i,i+count,i+1);
        if(r>0)index.push(i+1,i+count,i+count+1);
      }
    }
  }
  a.retailMesh(p,norm,index,skin,at,0,uv);
}

export function ring(a:Atelier,at:V3,r:number,width:number,height:number,skin:Skin,n=40,orient?:(v:V3)=>V3) {
  const profile:Point[]=[];
  for(let j=0;j<=10;j++){
    const theta=j*Math.PI/5;
    profile.push([r+Math.cos(theta)*width,Math.sin(theta)*height]);
  }
  turn(a,at,profile,skin,n,orient);
}
