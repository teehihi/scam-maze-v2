import type {City,CityBuilding,CityRect} from '../cityGen';
type Surface = {onSurface(x:number,z:number,kind?:'asphalt'|'sidewalk'):boolean};
export interface RowSite {
 readonly id:string;
 readonly lot:CityBuilding;
 readonly kinds:readonly number[];
 readonly sidewalkDistance:number;
}
const allowed=new Set(['house','room','boarding','shop','food','cafe','laundry']);
const planned=[
 // X/Z windows specify existing frontage runs, not generated object IDs.
 {x:545,z:-372,side:'s',kinds:[3,0]},
 {x:567,z:-372,side:'s',kinds:[1,4,5]},
 {x:600,z:-372,side:'s',kinds:[3,2]},
 {x:425,z:-351,side:'e',kinds:[4,5,3]},
 {x:442,z:-352,side:'w',kinds:[5,1]},
 {x:625,z:-341,side:'e',kinds:[5,4,3]},
 // Carry the same craft across the lane and into two neighboring clusters.
 {x:552,z:-355,side:'n',kinds:[5,3,1]},
 {x:573,z:-355,side:'n',kinds:[4,5,3]},
 {x:605,z:-355,side:'n',kinds:[3,1]},
 {x:642,z:-356,side:'w',kinds:[5,3]},
 {x:394,z:-402,side:'s',kinds:[3,4,5]},
 {x:399,z:-402,side:'s',kinds:[1,5,3]},
] as const;

export function thiNgheFront(lot:CityRect,side:CityBuilding['facing'],t:number,d:number):[number,number]{
 const x=lot.x0+(lot.x1-lot.x0)*t,z=lot.z0+(lot.z1-lot.z0)*t;
 return side==='s'?[x,lot.z1+d]:side==='n'?[x,lot.z0-d]:side==='e'?[lot.x1+d,z]:[lot.x0-d,z];
}
export function selectThiNgheFrontage(city:Pick<City,'buildings'|'water'>,surface:Surface,excluded:ReadonlySet<string>=new Set()): RowSite[]{
 const result:RowSite[]=[];
 const hits=(b:CityRect,w:CityRect)=>b.x0<w.x1&&b.x1>w.x0&&b.z0<w.z1&&b.z1>w.z0;
 for(const [i,p] of planned.entries()){
  const eligible=city.buildings.flatMap(b=>{
    if(b.facing!==p.side||b.on==='court'||b.on==='anchor'||b.anchor||b.poi||b.walkable||excluded.has(b.id)||!allowed.has(b.kind)||!/^bd-\d+$/.test(b.id))return [];
    if(result.some(s=>s.lot.id===b.id)||city.water.some(w=>hits(b,w)))return [];
    const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,dist=Math.hypot(x-p.x,z-p.z);
    const front=p.side==='s'?b.x1-b.x0:b.z1-b.z0;
    const depth=p.side==='s'?b.z1-b.z0:b.x1-b.x0;
    if(!Number.isFinite(dist)||dist>17||depth<4.8)return [];
    // Runtime adds real authored colliders before generating lots. Keep the intended local
    // area but adapt bay count and exact placement rather than depend on transient bd IDs.
    const fits=(n:number)=>front/n>=3.25&&front/n<=6.05;
    const count=[p.kinds.length,p.kinds.length-1].find(n=>n>=2&&fits(n));
    return count?[{lot:b,kinds:p.kinds.slice(0,count),dist}]:[];
  }).sort((a,b)=>a.dist-b.dist||a.lot.id.localeCompare(b.lot.id));
  for(const {lot,kinds} of eligible){
   const dists=[.11,.22,.35,.50,.65,.78,.89].map(t=>{
     for(const d of [.10,.25,.40,.55,.70,.85,1,1.15]){
       const [x,z]=thiNgheFront(lot,p.side,t,d);
       if(surface.onSurface(x,z,'asphalt'))return Infinity;
       if(surface.onSurface(x,z,'sidewalk'))return d;
     }
     return Infinity;
   });
   const sidewalkDistance=Math.max(...dists);
   if(sidewalkDistance>1.15)continue;
   result.push({id:'thi-nghe-art-'+(i+1),lot,kinds,sidewalkDistance});
   break;
  }
 }
 return result;
}
