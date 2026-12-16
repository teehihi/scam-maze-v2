import * as T from "three";
import { crossingGeometry } from "../map-editor/crosswalk";
import type { Point } from "../map-editor/types";
import { CURB_HEIGHT } from "../testbus/openworld/simulation/boarding";
import { originalQ10Apron } from "../testbus/openworld/simulation/q10-materials";
import { q10ApronUV } from "./citySurface";
import { footprintBounds, type DraftCityPlan } from "./draftCityPlan";
import { makeClearanceIndex, planCrossingLandings } from "./cityRoadFurnitureClearance";
import { nativeSidewalkRemainder } from "./nativeSidewalkRemainder";

const rectangle = (x0:number, x1:number, z0:number, z1:number):Point[] =>
  [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];

/** Native 3/2, Điện Biên Phủ and Hải Triều only. Keep a vertical riser,
 * never the old closed box: its top used to cover the editor's red tiles
 * and its sides used to seal off the new road mouths. */
export function boulevardPaving(plan:DraftCityPlan, parent:T.Group, concrete:T.Material) {
  const corridor=rectangle(6.8,132,-236,-65.6);
  const topOnly=nativeSidewalkRemainder(plan,corridor);
  // Cut asphalt and dropped kerbs out of the riser. Adjacent *sidewalks*
  // already own their top but still need a face where they meet the road.
  const cuts = plan.pavement.filter(p=>p.kind==="asphalt");
  const index=makeClearanceIndex(plan.pavement.map(p=>({...footprintBounds(p.points),...p})));
  const ramps=planCrossingLandings(crossingGeometry(plan.edits.flatMap(e=>e.after?[e.after]:[])),{
    onSurface:(x,z,kind="asphalt")=>index.at(x,z).some(p=>{
      if(p.kind!==kind)return false;
      let inside=false;
      for(let i=0,j=p.points.length-1;i<p.points.length;j=i++){
        const [ax,az]=p.points[i], [bx,bz]=p.points[j];
        if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
      }
      return inside;
    }),
  });
  const faceOnly=nativeSidewalkRemainder({...plan,pavement:cuts},corridor);
  const top:number[]=[],faces:number[]=[],wetness={value:0};

  function add(x0:number,x1:number,z0:number,z1:number,streetSide:"north"|"south"|"east"|"west"){
    const walk=rectangle(x0,x1,z0,z1);
    for(const [outer,...holes] of topOnly(walk)){
      const loop=(ring:typeof outer)=>ring.map(([x,z])=>new T.Vector2(x,z));
      const outside=loop(outer),inside=holes.map(loop);
      const triangles=T.ShapeUtils.triangulateShape(outside,inside);
      const vertices=[...outside,...inside.flat()];
      for (const [a,b,c] of triangles) for(const i of [a,c,b]){
        top.push(vertices[i].x,CURB_HEIGHT,vertices[i].y);
      }
    }
    // Only the original street-facing edge, not a raised wall around every
    // polygon fragment. Opposite edge pairs are oriented in opposite directions.
    const horizontal=streetSide==="north"||streetSide==="south";
    const edge=horizontal ? (streetSide==="north"?z0:z1) : streetSide==="east"?x1:x0;
    for(const [ring] of faceOnly(walk)){
      for(let i=0;i<ring.length;i++){
        const [x,z]=ring[i], [u,v]=ring[(i+1)%ring.length];
        if(Math.hypot(x-u,z-v)<.001)continue;
        if(Math.abs((horizontal?z:x)-edge)>1e-5||Math.abs((horizontal?v:u)-edge)>1e-5)continue;
        // A diagonal dropped kerb can end along, rather than across, this edge.
        // Follow its slope; a full-height edge there would pierce the ramp.
        const nearRamp=ramps.hitsLanding({x0:Math.min(x,u)-.01,x1:Math.max(x,u)+.01,
          z0:Math.min(z,v)-.01,z1:Math.max(z,v)+.01});
        const count=nearRamp ? Math.ceil(Math.hypot(x-u,z-v)/.1) : 1;
        const level=(a:number,b:number)=>.004+(CURB_HEIGHT-.004)*(ramps.rampAt(a,b)??1);
        let ax=x,az=z,ah=level(x,z);
        for(let j=1;j<=count;j++){
          const bx=x+(u-x)*j/count,bz=z+(v-z)*j/count,bh=level(bx,bz);
          if(Math.max(ah,bh)>.005)faces.push(ax,0,az,ax,ah,az,bx,bh,bz, ax,0,az,bx,bh,bz,bx,0,bz);
          ax=bx;az=bz;ah=bh;
        }
      }
    }
  }

  function emit(name:string,position:number[],material:T.Material) {
    if(!position.length)return;
    const geo=new T.BufferGeometry(),uv:number[]=[];
    for(let i=0;i<position.length;i+=3)uv.push(...q10ApronUV(position[i],position[i+2]));
    geo.setAttribute("position",new T.Float32BufferAttribute(position,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);
    mesh.receiveShadow=true;
    mesh.name=name;
    mesh.userData.keepDraftNative=true; // already clipped against the final map
    parent.add(mesh);
  }
  return {add,wetness,finish(){
    if (top.length) {
      // Clipped native tiles and editor-owned tiles must receive the same
      // street lighting, including the gaps around the two boulevards.
      const apron = originalQ10Apron(undefined, wetness);
      apron.userData.saigonGround = true;
      emit("boulevard-red-remainders", top, apron);
    }
    emit("boulevard-vertical-curbs",faces,concrete);
  }};
}
