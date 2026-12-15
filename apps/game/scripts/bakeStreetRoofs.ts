// From apps/game, SCAMMAZE_BAKE_ROOFS=1 pnpm exec vitest run streetRoofs.test.ts
import { writeFileSync } from "node:fs";
import { houses, roofRaster } from "./bakeStreetVisibility.ts";
import { HOUSES } from "../src/features/map-editor/houses.ts";

export const keys=[...houses,"garden"] as const;
const width=64,depth=96;
type Patch={x0:number;x1:number;z0:number;z1:number};
type Key=typeof keys[number];

/** Minimise the variance of the actual opaque roof height on either side
 * of each proposed cut. The budget is shared across setbacks, rooftop
 * service rooms, projecting awnings and gaps. Nothing runs at game startup.
 */
function sections(key: Key) {
  const grid=roofRaster(key,width,depth);
  const measure=(p:Patch)=>{
    let sum=0,n=0;
    for(let j=p.z0;j<p.z1;j++)for(let i=p.x0;i<p.x1;i++) {
      const y=grid[j*width+i];
      sum+=y<1.7?0:y;
      n++;
    }
    return {sum,n};
  };
  function split(p:Patch) {
    const total=measure(p);
    let best=0;
    let parts:Patch[]=[];
    function tryPair(a:Patch,b:Patch){
      const l=measure(a);
      const m=total.n-l.n;
      const delta=l.sum/l.n-(total.sum-l.sum)/m;
      const gain=delta*delta*l.n*m/total.n;
      if(gain>best){best=gain;parts=[a,b];}
    }
    for(let x=p.x0+1;x<p.x1;x++)tryPair({...p,x1:x},{...p,x0:x});
    for(let z=p.z0+1;z<p.z1;z++)tryPair({...p,z1:z},{...p,z0:z});
    return {p,gain:best,parts};
  }
  const patches=[split({x0:0,x1:width,z0:0,z1:depth})];
  while(patches.length<12) {
    patches.sort((a,b)=>b.gain-a.gain);
    if(patches[0].gain<.006*width*depth)break;
    const best=patches.shift()!;
    for(const part of best.parts)patches.push(split(part));
  }
  const result:number[][]=[];
  for(const {p} of patches) {
    const values:number[]=[];
    for(let j=p.z0;j<p.z1;j++)for(let i=p.x0;i<p.x1;i++)values.push(grid[j*width+i]);
    values.sort((a,b)=>a-b);
    const height=values[Math.floor(values.length*.5)];
    if(height<1.7)continue;
    result.push([p.x0,p.x1,p.z0,p.z1,Math.round(10000*height/HOUSES[key].h)]);
  }
  return result;
}

export function streetRoofs() {
  return {width,depth,sections:Object.fromEntries(keys.map(k=>[k,sections(k)]))};
}
export function bakeStreetRoofs() {
  writeFileSync("src/features/citymap/streetRoofs.json",JSON.stringify(streetRoofs())+"\n");
}
