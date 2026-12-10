import { describe, expect, it } from "vitest";
import { draftStreetLightFacing } from "./draftStreetLightFacing";
import type { SurfacePoint } from "./citySurface";

const road=[[-4,-30],[4,-30],[4,30],[-4,30]] as SurfacePoint[];
const roadX=[[-30,-4],[30,-4],[30,4],[-30,4]] as SurfacePoint[];
function geometry(polygons:SurfacePoint[][]) {
  const tiles=new Map();
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)tiles.set(`${x}:${z}`,{asphalt:polygons,sidewalk:[]});
  return {tiles,onSurface:(x:number,z:number)=>polygons.some(p=>p.every(([ax,az],i)=>{
    const [bx,bz]=p[(i+1)%p.length];return (bx-ax)*(z-az)-(bz-az)*(x-ax)>=0;
  }))};
}
describe("draft street lamps",()=>{
  it("aims opposite ways across two sides of actual roads, including exactly east and west",()=>{
    const surface=geometry([road]);
    const facing=(x:number)=>draftStreetLightFacing({points:[[x,5]],propAngle:0},surface);
    expect(facing(-6)).toMatchObject({mode:"auto",yaw:Math.PI/2,roadDistanceM:2});
    expect(facing(6)).toMatchObject({mode:"auto",roadDistanceM:2});
    expect(facing(6).yaw).toBeCloseTo(-Math.PI/2,9);
    expect(Math.abs(draftStreetLightFacing({points:[[0,6]]},geometry([roadX])).yaw)).toBeCloseTo(Math.PI,6);
  });
  it("uses the actual diagonal edge, not a rounded cardinal direction",()=>{
    const a=.61,c=Math.cos(a),s=Math.sin(a);
    const diagonal=road.map(([x,z])=>[x*c+z*s,-x*s+z*c] as SurfacePoint);
    const facing=draftStreetLightFacing({points:[[6*c,-6*s]]},geometry([diagonal]));
    expect(facing.mode).toBe("auto");
    expect(facing.yaw).toBeCloseTo(a-Math.PI/2,4);
  });
  it("respects intentional manual yaw, including manual 0; explicit auto wins",()=>{
    const surface=geometry([road]);
    expect(draftStreetLightFacing({points:[[6,0]],propAngle:0,propFacing:"manual"},surface)).toEqual({mode:"manual",yaw:0});
    expect(draftStreetLightFacing({points:[[6,0]],propAngle:270},surface)).toEqual({mode:"manual",yaw:1.5*Math.PI});
    expect(draftStreetLightFacing({points:[[6,0]],propAngle:60,propFacing:"auto"},surface).yaw).toBeCloseTo(-Math.PI/2);
  });
  it("prefers a clear adjacent street over a slightly nearer one hidden behind an existing building",()=>{
    const far=[[8,-30],[14,-30],[14,30],[8,30]] as SurfacePoint[];
    const f=draftStreetLightFacing({points:[[5.5,5]]},geometry([road,far]),[{x0:4,x1:5.1,z0:1,z1:9}]);
    expect(f.mode).toBe("auto");
    expect(f.yaw).toBeCloseTo(Math.PI/2);
  });
  it("reports fallback for a lamp with no asphalt around it",()=>{
    expect(draftStreetLightFacing({points:[[81,22]]},geometry([]))).toEqual({mode:"fallback",yaw:0});
  });
});
