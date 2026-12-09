import * as T from "three";
import { batch, box, label, plane } from "../simulation/scene-kit";
import { createWorldFacadePBR } from "./pbrTextures";
import { makeMarketMeshBuilder } from "./binhTayMerchandise";
import type { PooledLightSpec } from "./boardingHouse";
import { binhTayWestGalleryX } from "./binhTaySite";

/** Reference cues for the paired wholesale bay; no grounded geometry is added. */
export const BINH_TAY_WEST_RIG = {
  x0: binhTayWestGalleryX(-37.91), x1: binhTayWestGalleryX(-34.83),
  bridges: [-115.28, -123.78],
  lamps: [
    { x: binhTayWestGalleryX(-35.96), y: 3.66, z: -115.60 },
    { x: binhTayWestGalleryX(-36.83), y: 3.21, z: -119.83 },
    { x: binhTayWestGalleryX(-35.62), y: 3.31, z: -123.58 },
  ],
} as const;

/** Reuse active slots in the city's fixed pool; no new shader or shadow lights. */
export const BINH_TAY_WEST_LIGHT_SPECS: readonly PooledLightSpec[] = BINH_TAY_WEST_RIG.lamps.map(
  ({x,y,z},i)=>({
    x,y:y-.11,z,color:[0xe7e8d8,0xe6ecf0,0xe3eadb][i],intensity:[7.4,6.9,8.7][i],
    distance:5.45,decay:2,viewZone:{x0:binhTayWestGalleryX(-38.3),x1:binhTayWestGalleryX(-34.95),z0:-127.4,z1:-113.0,fade:.52},
  }),
);

/** Batched building services and portal depth, independent of store trading schedules. */
export function buildBinhTayWestInfrastructure(hall: T.Group) {
  const rig=new T.Group();
  rig.name="BinhTay-west-building-services";
  hall.add(rig);
  const concrete=createWorldFacadePBR("concrete_wall_007","#c3bba5",1.9,.61,.93);
  const shadows=0x665d4f,rail=0x706c5b,oxblood=0x733d35,zinc=0x89867b,
    cable=0x302f2b,bracket=0x55534a,fixture=0xbcb5a4;
  const lit=new T.MeshBasicMaterial({color:0xe9ede2,toneMapped:false});
  const {x0,x1,bridges}=BINH_TAY_WEST_RIG;
  const mid=(x0+x1)/2;
  const stock=makeMarketMeshBuilder();
  const fitting=(p:[number,number,number],size:[number,number,number],color:number)=>
    stock.block(...p,...size,color);
  const pipe=(from:[number,number,number],to:[number,number,number],r:number,color:number,n:number)=>{
    const a=new T.Vector3(...from),b=new T.Vector3(...to),axis=b.clone().sub(a);
    const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize());
    const center=a.addScaledVector(axis,.5);
    stock.add(new T.CylinderGeometry(r,r,axis.length(),n).applyQuaternion(rotation)
      .translate(center.x,center.y,center.z),color,.08);
  };

  for(const [i,z] of bridges.entries()){
    const y=i===0?4.02:3.65, depth=i===0?.66:.36;
    box(rig,[mid,y,z],[x1-x0,.37,depth],concrete,false);
    fitting([mid,y-.19,z],[x1-x0,.025,depth+.03],shadows);
    for (const side of [-1,1]) {
      const face=z+side*(depth*.5+.024);
      fitting([mid,y+.31,face],[x1-x0,.044,.035],rail);
      fitting([mid,y+.76,face],[x1-x0,.048,.033],rail);
      for(let x=x0+.13;x<x1;x+=.163)fitting([x,y+.536,face],[.018,.43,.014],rail);
      pipe([x0,y-.284,face+side*.095],[x1,y-.282,face+side*.095],.054,oxblood,8);
    }
    // Backstock is visible through the metal bars, well above shopper clearance.
    for(const [n,offset] of [-1.35,-.95,-.61,.78,1.19].entries()){
      stock.bundle(mid+offset,y+.208,z,.30+(n%3)*.09,.30+(n%2)*.07,.37,
        [0x97815a,0x9e8d6f,0xa39176,0xb4a082,0x94836b][n],n+5*i);
    }
    for(const x of [x0+.12,x1-.12])box(rig,[x,y-.20,z],[.31,.28,depth+.09],concrete,false);
  }

  // Different services follow different routes; avoid another identical set of decorative rafters.
  pipe([x1-.17,3.262,-114.88],[x1-.17,3.262,-126.05],.045,oxblood,8);
  pipe([x0+.15,3.491,-114.26],[x0+.15,3.478,-125.68],.027,zinc,7);
  pipe([x1-.17,3.262,-125.9],[x1-.17,2.65,-125.9],.045,oxblood,8);
  for (const z of [-116.38,-118.52,-121.16,-124.47]){
    fitting([x1-.17,3.306,z],[.105,.024,.081],bracket);
    pipe([x1-.17,3.31,z],[x1-.17,4.36,z],.011,bracket,5);
  }
  for (const [i,{x,y,z}] of BINH_TAY_WEST_RIG.lamps.entries()){
    const along=i===1;
    for (const end of [-1,1]) {
      const dx=along?0:end*.55, dz=along?end*.55:0;
      pipe([x+dx,y+.04,z+dz],[x+dx,y+.44,z+dz],.009,bracket,5);
    }
    fitting([x,y,z],along?[.17,.045,1.38]:[1.6,.06,.17],fixture);
    for(const offset of [-.042,.042]){
      box(rig,[x+(along?offset:0),y-.04,z+(along?0:offset)],
        along?[.021,.021,1.28]:[1.49,.022,.022],lit,false);
    }
  }
  for(const [z,x] of [[-117.52,x1-.26],[-121.08,x1-.22],[-113.82,x0+.23]]){
    pipe([x,3.04,z],[x+.04,3.87,z+.05],.009,cable,5);
    fitting([x,3.034,z],[.095,.115,.082],zinc);
  }

  // Municipal aisle boards are clean enough to read and smaller than the shop's own fascia.
  const aisleSign=label(384,96,ctx=>{
    ctx.fillStyle="#394d43";ctx.fillRect(0,0,384,96);
    ctx.strokeStyle="#c1c1a4";ctx.strokeRect(3,3,378,90);
    ctx.fillStyle="#f0e9cc";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="bold 34px sans-serif";ctx.fillText("DÃY C  •  LỐI RA",192,49);
  });
  for(const [z,y,side] of [[-122.75,2.97,1],[-114.98,3.25,-1]]){
    const p:[number,number,number]=[mid-.12,y,z];
    plane(rig,p,[.82,.205],aisleSign,side===1?0:Math.PI);
    fitting([p[0],y+.18,z-side*.014],[.014,.21,.026],bracket);
  }
  rig.add(stock.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.98})));
  batch(rig);
}
