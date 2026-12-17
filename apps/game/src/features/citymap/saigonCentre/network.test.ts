import * as T from "three";
import { expect, it, vi } from "vitest";
import { buildStreet } from "../../testbus/openworld/simulation/street";
import { buildSaigonDistricts } from "../../testbus/openworld/world/saigonDistricts";
import { buildBoardingHouse } from "../../testbus/openworld/world/boardingHouse";
import { WorldStreamer } from "../../testbus/openworld/world/WorldStreamer";
import { buildSaigonLayout } from "../cityLayoutData";
import { buildCitySurface } from "../citySurface";
import { coreWorldBuildingFootprints } from "../coreWorldFootprints";
import { editDraftNativeHouses, activeSaigonMap, rectMatches, findDraftNativePlot } from "../draftCityView";
import { footprintBounds, withDraftCity } from "../draftCityPlan";

import { createSaigonMinimapMap } from "../../chapter1/hud/saigonMinimapMap";
import { SaigonTrafficManager } from '../../testbus/openworld/traffic';
import { BUS06_ROUTE_EDGES } from '../../testbus/openworld/traffic/busCircuit';
import { extendTrafficGraph } from '../cityTraffic';
import { buildCityPedestrianPlan } from '../cityPedestrians';
import { buildCityStreetscape } from '../cityStreetscape';
import { planGeneratedProps } from '../cityRoadFurnitureClearance';
import { CENTRE_LOT, insideCentreLot, intersectsCentreLot, CENTRE_ROADS } from './site';
import { CENTRE_ROOF, centreFeatures } from './map';

const noop = () => {};
const gradient = () => ({ addColorStop: noop });
const context = new Proxy({}, {
  get: (_, key) => {
    if (key === "canvas") return { width: 1, height: 1 };
    if (key === "measureText") return () => ({ width: 0 });
    if (key === "createRadialGradient" || key === "createLinearGradient") return gradient;
    if (key === "getImageData" || key === "createImageData") {
      return (x: number, y: number, w = x, h = y) => ({
        data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h,
      });
    }
    return noop;
  },
});

it("uses the real V2 geometry and removes the retired boulevard from every spatial consumer", async () => {
  // The layout must include native gameplay street, district and Alex reserves before checking IDs.
  const ext = new T.Scene();
  const load = vi.spyOn(T.FileLoader.prototype, "load")
    .mockImplementation(function (this: T.FileLoader) { return this; });
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation(((kind: string) => kind === "2d" ? context : null) as unknown as typeof HTMLCanvasElement.prototype.getContext);
  const street = buildStreet(ext, true, undefined, undefined, undefined, {
    lttSouthSetback: true, thdLink: true, pasteurThroughRoad: true, missionHouses: true,
    marketWestMouths: true, useApprovedSaigonMap: true,
  });
  const streamer = new WorldStreamer();
  const districts = buildSaigonDistricts(ext, streamer, true, noop, undefined, undefined, {
    horizon: false, cityExpansion: true, useApprovedSaigonMap: true, deferOptionalLife: true,
  });
  const boarding = buildBoardingHouse(ext, undefined, true);
  const broad = (b: { x0: number; x1: number; z0: number; z1: number }) => b.x1 - b.x0 >= 3.5 && b.z1 - b.z0 >= 3.5;
  const roots = [...boarding.solidsGround, ...boarding.solidsUpper];
  const layout = buildSaigonLayout([...roots, ...street.layoutSolids, ...districts.solids].filter(broad), undefined, street.marketWestMouths);
  const draft = activeSaigonMap("")!;
  const city = withDraftCity(layout, draft).city;
  const native = editDraftNativeHouses([street.environment, districts.root], draft);
  try {
    const solids = [...street.solids, ...districts.solids].flatMap(rect => {
      const patch = native.patches.find(x => rectMatches(rect, x.old));
      return patch ? (patch.next ? [patch.next] : []) : [rect];
    });
    const protectedLots = [...roots, ...solids].filter(broad);
    for (const plot of coreWorldBuildingFootprints(city.core.x, city.core.z)) {
      const edit = findDraftNativePlot(plot);
      if (!edit) protectedLots.push(plot);
      else if (edit.after) protectedLots.push(footprintBounds(edit.after.points));
    }
    const surface = buildCitySurface(city,{protectedSolids:protectedLots,coreAttached:true,draftPavement:draft.pavement});
    const map = createSaigonMinimapMap(city,surface,protectedLots,false,undefined,true);
    const graph = new SaigonTrafficManager().graph;
    const extension = extendTrafficGraph(graph,city,{near:{x:0,z:-60},hasAsphalt:surface.onSurface,
      hasSidewalk:(x,z)=>surface.onSurface(x,z,'sidewalk')});
    const pedestrians = buildCityPedestrianPlan(city,extension);
    const guard = [...protectedLots,CENTRE_LOT];
    const props = planGeneratedProps(city,surface,{protectedSolids:guard});
    const streetscape = buildCityStreetscape(city,surface,{protectedSolids:guard,props});
    const inside = (a:{x:number;z:number})=>insideCentreLot(a.x,a.z);
    const crosses = (a:{x:number;z:number},b:{x:number;z:number})=>{
      const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*2));
      for(let i=0;i<=n;i++)if(insideCentreLot(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return true;
      return false;
    };
    const pavement=[];
    for (let x=414;x<547.36;x+=.5) for(let z=-80.7;z<18.05;z+=.5) if(surface.onSurface(x,z))pavement.push([x,z]);
    const roads = [...graph.edges.values()];
    const audit = {
      pavement:pavement.slice(0,5),
      buildings:city.buildings.filter(intersectsCentreLot).map(b=>b.id),
      native:[...solids,...roots].filter(intersectsCentreLot).slice(0,8),
      points:city.pois.filter(inside).map(p=>p.id),
      props:props.filter(inside).slice(0,4),
      furniture:streetscape.solids.filter(intersectsCentreLot).slice(0,4),
      shadeTrees:streetscape.shadeTrees.filter(inside),
      bins:streetscape.bins.filter(inside),
      roads:roads.filter(e=>crosses(e.start,e.end)).map(e=>e.id),
      crossings:[...graph.crosswalks.values()].filter(c=>crosses(c.a,c.b)).map(c=>c.id),
      spawns:pedestrians.spawns.filter(p=>inside(p)||p.route?.some(inside)).map(p=>p.id),
    };
    const corridors=extension.corridorStreetIds.filter(id=>['st-x-452',...CENTRE_ROADS.map(k=>k.slice(5))].includes(id));
    console.info('V2 survey controls',JSON.stringify({audit,corridors,edges:roads.length,walkers:pedestrians.spawns.length}));
    expect(city.saigonCentre).toBe(true);
    expect(city.streets.find(s=>s.id==='st-x-452')?.points).toHaveLength(3);
    expect(roads.filter(e=>e.streetName==='Phố đi bộ Nguyễn Huệ' && e.start.x>430 && e.start.x<474 && e.start.z < -95)).toHaveLength(2);
    for (const [key,items] of Object.entries(audit)) expect.soft(items,key).toEqual([]);
    expect([...map.neighborhood(481,-33,84).building]).toContainEqual(CENTRE_ROOF);
    expect(map.areaLabels?.some(a=>a.key==='saigonCentre')).toBe(true);
    expect(centreFeatures().every(f=>f.locked&&f.kind==='protected')).toBe(true);
    expect(BUS06_ROUTE_EDGES.every(id=>graph.edges.has(id))).toBe(true);
    expect(corridors).toEqual(expect.arrayContaining(['st-x-400','st-x-452','st-x-560','st-z--87']));
  } finally { streamer.dispose();native.dispose();load.mockRestore();canvas.mockRestore(); }
}, 90_000);
