// Offline baseline extractor. The browser only fetches the serialized snapshot.
import * as T from "three";
import { createSaigonMinimapMap, MINIMAP_LAYERS } from "../chapter1/hud/saigonMinimapMap";
import type { CityRect } from "../citymap/cityGen";
import { buildSaigonLayout } from "../citymap/cityLayoutData";
import { buildCitySurface, type SurfacePoint } from "../citymap/citySurface";
import { coreWorldBuildingFootprints } from "../citymap/coreWorldFootprints";
import { extendTrafficGraph } from "../citymap/cityTraffic";
import { selectGeneratedSignalSite } from "../citymap/citySignalCurb";
import { planCrossingLandings } from "../citymap/cityRoadFurnitureClearance";
import { D32_EAST_LINK_ID, D32_PED_CROSSING_ID, sidewalkWidthOf } from "../citymap/roadSpec";
import { vinfastLotClear } from "../citymap/vinfastShowroomSite";
import { buildStreet } from "../testbus/openworld/simulation/street";
import { SaigonTrafficManager } from "../testbus/openworld/traffic";
import { buildBoardingHouse, ROOM_ANCHOR } from "../testbus/openworld/world/boardingHouse";
import { buildSaigonDistricts } from "../testbus/openworld/world/saigonDistricts";
import { deriveSignalApproaches, signalBasePosition } from "../testbus/openworld/world/signalPlacement";
import { WorldStreamer } from "../testbus/openworld/world/WorldStreamer";

import type { Feature, Point, Snapshot } from "./types";
export type SaigonEditorSnapshot = Snapshot;

const noop = () => {};
const large = (r: CityRect) => r.x1-r.x0 >= 3.5 && r.z1-r.z0 >= 3.5;
const xy = ({x,z}:{x:number;z:number}):Point => [x,z];
const rectPoints = ({x0,x1,z0,z1}: CityRect): Point[] => [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const points = (p:readonly SurfacePoint[]): Point[] => p.map(([x,z])=>[x,z]);
const keyOf = (p:readonly SurfacePoint[]) => p.map(([x,z])=>`${x},${z}`).join(";");
const intersects = (a: CityRect,b: CityRect) => a.x0<b.x1 && a.x1>b.x0 && a.z0<b.z1 && a.z1>b.z0;

/** Called from the headless export test with texture loading and Canvas painting stubbed. */
export function captureSaigonEditorSnapshot(base: string): SaigonEditorSnapshot {
  const native = new T.Scene();
  const traffic = new SaigonTrafficManager();
  const board = buildBoardingHouse(native,noop);
  const street = buildStreet(native,true,undefined,noop,traffic,{
    lttSouthSetback:true,thdLink:true,pasteurThroughRoad:true,missionHouses:true,marketWestMouths:true,
  });
  const districts = buildSaigonDistricts(native,new WorldStreamer(),true,noop,traffic,undefined,{
    horizon:false,cityExpansion:true,deferOptionalLife:true,
  });
  try {
    const boardSolids = [...board.solidsGround,...board.solidsUpper].filter(large);
    const streetSolids = street.solids.filter(large);
    const districtSolids = districts.solids.filter(large);
    const authored = [...boardSolids,...streetSolids,...districtSolids];
    const city = buildSaigonLayout([...boardSolids,...street.layoutSolids.filter(large),...districtSolids],undefined,true);
    const protectedRects=[...authored,...(city.core.streetId?coreWorldBuildingFootprints(city.core.x,city.core.z):[])];
    const ownerByPolygon = new WeakMap<readonly SurfacePoint[], string>();
    const streets = new Map(city.streets.map(s=>[s.id,s]));
    const surface = buildCitySurface(city,{
      protectedSolids:protectedRects,coreAttached:!!city.core.streetId,
      onPolygon(poly,type,streetId,side){
        if (!streetId) return;
        const pedestrian = streets.get(streetId)?.pedestrianOnly;
        if (type==="asphalt" || pedestrian)
          ownerByPolygon.set(poly,`road:${streetId}`);
        else if (side!==undefined)
          ownerByPolygon.set(poly,`sidewalk:${streetId}:${side}`);
      },
    });
    const graph = traffic.graph;
    const extension = extendTrafficGraph(graph,city,{
      near:{x:0,z:-60},hasAsphalt:surface.onSurface,hasSidewalk:(x,z)=>surface.onSurface(x,z,"sidewalk"),
    });
    const map = createSaigonMinimapMap(city,surface,authored,vinfastLotClear(city,surface,protectedRects),graph,true);
    const frame=map.frame??city.frame;
    const mapPolys=map.neighborhood((frame.x0+frame.x1)/2,(frame.z0+frame.z1)/2,
      Math.max(frame.x1-frame.x0,frame.z1-frame.z0)/2+64);
    const features: Feature[]=[];
    const buildingKeys = new Set<string>();
    const poiById = new Map(city.pois.map(p=>[p.id,p]));
    for (const b of city.buildings) {
      if (b.walkable) continue;
      const poi = b.poi?poiById.get(b.poi):undefined;
      const footprint = rectPoints(b);
      buildingKeys.add(keyOf(footprint));
      const locked = !!(b.anchor || poi?.tier==="venue" || poi?.story || poi?.beat);
      features.push({id:`building:${b.id}`,kind:"building",geometry:"polygon",points:footprint,
        label:poi?.name??(b.street?`Nhà · ${b.street}`:`Nhà · ${b.district}`),
        height:b.heightM,locked,...(locked?{tint:"#cfad88"}:{})});
    }
    const owned = new Set<string>();
    for (const layer of MINIMAP_LAYERS) {
      const polygons=[...mapPolys[layer]];
      for (const [index,poly] of polygons.entries()) {
        if (layer==="building" && buildingKeys.has(keyOf(poly))) continue;
        const owner = ownerByPolygon.get(poly);
        if(owner)owned.add(owner);
        const road = owner?streets.get(owner.split(":")[1]):undefined;
        const kind=layer==="park"||layer==="island"?"protected":layer;
        const tint = layer==="park"?"#405840":layer==="island"?"#597454":undefined;
        features.push({id:`base:${layer}:${index}`,kind,geometry:"polygon",points:points(poly),locked:true,
          label:road?.name??({road:"Mặt đường gốc",sidewalk:"Vỉa hè gốc",building:"Công trình dựng tay",
            water:"Mặt nước",park:"Không gian xanh",island:"Đảo cảnh quan"})[layer],
          ...(owner?{owner}:{}),...(tint?{tint}:{})});
      }
    }
    for (const s of city.streets) {
      const id = `road:${s.id}`;
      if(owned.has(id))features.push({id,kind:s.pedestrianOnly?"sidewalk":"road",geometry:"line",points:points(s.points),
        label:s.name,width:s.widthM});
      if(s.pedestrianOnly)continue;
      // Surface pieces retain left/right provenance; store editable offset centreline for each side.
      for (const side of [-1,1] as const) {
        const strId=`sidewalk:${s.id}:${side}`;
        if (!owned.has(strId)) continue;
        const walk=sidewalkWidthOf(s);
        const offset=s.widthM/2+walk/2;
        const path=s.points.map(([x,z], i):Point => {
          const [ax,az]=s.points[Math.max(0,i-1)];
          const [bx,bz]=s.points[Math.min(s.points.length-1,i+1)];
          const length=Math.hypot(bx-ax,bz-az)||1;
          return [x-side*offset*(bz-az)/length,z+side*offset*(bx-ax)/length];
        });
        features.push({id:strId,kind:"sidewalk",geometry:"line",points:path,
          label:`Vỉa hè ${side===-1?"trái":"phải"} · ${s.name}`,width:walk});
      }
    }
    const skyline=street.environment.getObjectByName("ltt-skyline-and-road-dressing");
    skyline?.updateWorldMatrix(true,true);
    skyline?.traverse(obj=>{
      if (!(obj instanceof T.Mesh) || !obj.castShadow || Array.isArray(obj.material)) return;
      // The native dressing is batched. Structural shells in this group are standard
      // indexed BoxGeometry (24 vertices per box, with seams preserved by batch()).
      // Validate all 8 unique corners and the height before treating one as a facade.
      const p=obj.geometry.getAttribute("position"), index=obj.geometry.index;
      if (!p || !index || p.count%24 || index.count!==p.count/24*36) return;
      const vertex=new T.Vector3();
      for (let offset=0;offset<p.count;offset+=24) {
        const r=new T.Box3(), corners=new Set<string>();
        for(let n=offset;n<offset+24;n++) {
          vertex.fromBufferAttribute(p,n).applyMatrix4(obj.matrixWorld);
          r.expandByPoint(vertex);
          corners.add(vertex.toArray().join(","));
        }
        const w=r.max.x-r.min.x,d=r.max.z-r.min.z,h=r.max.y-r.min.y;
        if (corners.size!==8 || w<3.5 || d<3.5 || h<5 || Math.abs(r.min.y)>.02) continue;
        const id=`skyline:${r.min.x.toFixed(3)}:${r.min.z.toFixed(3)}`;
        features.push({id,kind:"building",geometry:"polygon",points:rectPoints({x0:r.min.x,x1:r.max.x,z0:r.min.z,z1:r.max.z}),
          label:"Nhà nền Lý Thái Tổ",height:h,locked:true});
      }
    });
    for (const a of map.areaLabels??[]) {
      const labels={market:"Chợ Bình Tây",boarding:"Nhà trọ Alex",residence:"Chung cư Sông Xanh",landmark:"Landmark 81",showroom:"Showroom VinFast",saigonCentre:"Saigon Centre"};
      features.push({id:`fixed:${a.key}`,kind:"protected",geometry:"point",points:[xy(a)],label:labels[a.key],locked:true});
    }
    features.push({id:"fixed:alex-room",kind:"protected",geometry:"point",points:[xy(ROOM_ANCHOR)],label:"Phòng 6.07",locked:true});
    for(const p of city.pois.filter(p=>p.tier==="venue"&&!!(p.story||p.beat))){
      features.push({id:`fixed:poi:${p.id}`,kind:"protected",geometry:"point",points:[xy(p)],label:p.name,locked:true});
    }
    const protectedJunctions=new Set([D32_PED_CROSSING_ID]);
    const d32Name=city.streets.find(st=>st.id===D32_EAST_LINK_ID)?.name;
    const bus=extension.bus06Connector;
    if(bus)protectedJunctions.add(bus.approachNodeId);
    for(const id of extension.edgeIds) {
      const edge=graph.edges.get(id);
      if(edge&&(edge.streetName===d32Name||bus?.cityEdgeIds.includes(id)||bus?.edgeIds.includes(id))){
        protectedJunctions.add(edge.fromNode);protectedJunctions.add(edge.toNode);
      }
    }
    const crossingIds=new Set(extension.crosswalkIds);
    const crossings=[...graph.crosswalks.values()];
    const clearance=planCrossingLandings(crossings.filter(c=>crossingIds.has(c.id)&&!protectedJunctions.has(c.intersectionId)),surface);
    for (const c of crossings) {
      features.push({id:`crosswalk:${c.id}`,kind:"crosswalk",geometry:"line",points:[xy(c.a),xy(c.b)],
        label:`Vạch qua đường · ${graph.intersections.get(c.intersectionId)?.name??c.intersectionId}`,
        width:2*c.halfWidth,locked:true});
    }
    const fixedSignalPoles: CityRect[]=[];
    const obstacles=[...protectedRects,...city.buildings.filter(b=>!b.walkable)];
    const newSignalJunctions=new Set(extension.signalizedIntersectionIds);
    for(const a of deriveSignalApproaches(graph)){
      const original=signalBasePosition(a);
      const generated=newSignalJunctions.has(a.intersectionId);
      const pos=generated?selectGeneratedSignalSite(graph,a,original,(x,z,r)=>{
        const foot={x0:x-r,x1:x+r,z0:z-r,z1:z+r};
        return surface.onSidewalkFootprint(foot)&&!surface.intersectsReservation(foot) &&
          (protectedJunctions.has(a.intersectionId)||!clearance.hitsLanding(foot)) &&
          !obstacles.some(o=>intersects(foot,o)) &&
          !fixedSignalPoles.some(o=>Math.hypot(x-(o.x0+o.x1)/2,z-(o.z0+o.z1)/2)<1.2);
      }):original;
      if(!pos) continue;
      if(generated)fixedSignalPoles.push({x0:pos.x-.28,x1:pos.x+.28,z0:pos.z-.28,z1:pos.z+.28});
      features.push({id:`signal:${a.id}`,kind:"signal",geometry:"point",points:[xy(pos)],
        label:`Đèn · ${graph.intersections.get(a.intersectionId)?.name??a.intersectionId}`,locked:true});
    }
    // Expand the camera frame for genuine paved strips/landscape overhanging the playable box.
    const bounds:SaigonEditorSnapshot["bounds"]=[frame.x0,frame.z0,frame.x1,frame.z1];
    for(const f of features)for(const [x,z] of f.points){
      bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],z);
      bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],z);
    }
    return {schema:1,base,bounds,features};
  } finally {
    board.dispose();street.dispose();districts.dispose();
  }
}
