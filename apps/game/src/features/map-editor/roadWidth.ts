import type { Point } from './types';

export function roadWidthFromDrag(initial:number,delta:Point,normal:Point,side:1|-1,scale:number){
 const projected=(delta[0]*normal[0]+delta[1]*normal[1])*side;
 return dragWidth(initial+projected*2/Math.max(.01,scale));
}
export const dragWidth=(n:number)=>Math.max(.4,Math.min(80,Math.round(n*10)/10));

/** Prefer the visible segment nearest screen center, avoiding tool overlay and viewport edges. */
export function roadHandleAnchor(screen:Point[],w:number,h:number){
 let best:{p:Point;n:Point;score:number}|undefined;
 const insetX=Math.min(24,w/4),insetY=Math.min(68,h/4);
 const loX=insetX,hiX=w-insetX,loY=insetY,hiY=h-insetY;
 for(let i=1;i<screen.length;i++){
  const a=screen[i-1],b=screen[i],d:Point=[b[0]-a[0],b[1]-a[1]],len=Math.hypot(...d);
  if(len<2)continue;
  let lo=0,hi=1;
  for(const [j,min,max] of [[0,loX,hiX],[1,loY,hiY]] as const){
   if(Math.abs(d[j])<1e-8){if(a[j]<min||a[j]>max)lo=2;continue;}
   const p=(min-a[j])/d[j],q=(max-a[j])/d[j];
   lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
  }
  if(hi<=lo)continue;
  const nearest=( (w/2-a[0])*d[0]+(h/2-a[1])*d[1])/(len*len);
  const u=Math.max(lo,Math.min(hi,nearest)),p:Point=[a[0]+u*d[0],a[1]+u*d[1]];
  const score=Math.hypot(p[0]-w/2,p[1]-h/2);
  if(!best||score<best.score)best={p,n:[-d[1]/len,d[0]/len],score};
 }
 return best;
}
