import * as T from "three";
import { expect, it, vi } from "vitest";
import { buildStreet } from "../testbus/openworld/simulation/street";
import { buildSaigonDistricts } from "../testbus/openworld/world/saigonDistricts";
import { buildBoardingHouse } from "../testbus/openworld/world/boardingHouse";
import { WorldStreamer } from "../testbus/openworld/world/WorldStreamer";
import { buildSaigonLayout } from "./cityLayoutData";
import { buildCitySurface } from "./citySurface";
import { coreWorldBuildingFootprints } from "./coreWorldFootprints";
import { editDraftNativeHouses, activeSaigonMap, rectMatches, findDraftNativePlot } from "./draftCityView";
import { footprintBounds, withDraftCity } from "./draftCityPlan";
import type { CityRect } from "./cityGen";

import { createSaigonMinimapMap } from "../chapter1/hud/saigonMinimapMap";
import { BINH_TAY } from "../testbus/openworld/world/binhTaySite";
import { approvedBinhTayLayout, binhTaySurfacePlan, overlapsBinhTayExpansion } from "../testbus/openworld/world/binhTayExpansionPlan";
import { makeSouthLightField, southCounterLights } from "../testbus/openworld/world/binhTaySouthLight";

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

it("joins the approved Bình Tây lots to the original playable hall without replaying the old occupied plot", async () => {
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
    const market = city.marketLayout!;
    const saved = draft.edits.find(edit=>edit.id==="base:building:2020")!;
    expect(market.south).toEqual(footprintBounds(saved.after!.points));
    expect(market.south.z1).toBeCloseTo(-39.5686784);
    expect(native.matched.has(saved.id)).toBe(false); // not moved a second time by the house pass
    expect(approvedBinhTayLayout(activeSaigonMap("?map=base"))).toBeUndefined();
    expect(city.buildings.filter(overlapsBinhTayExpansion)).toHaveLength(0);
    const surface = buildCitySurface(city,{protectedSolids:protectedLots, coreAttached:true,draftPavement:draft.pavement});
    const radar = createSaigonMinimapMap(city,surface,protectedLots,false,undefined,true);
    const roofs = [...radar.neighborhood(-50,-99,87).building];
    expect(roofs).toContainEqual(saved.after!.points);
    expect(roofs).not.toContainEqual(saved.before!.points);
    const expansion=districts.root.getObjectByName("BinhTay-market-expansion")!;
    const wares = expansion.getObjectByName("BinhTay-annex-stock-south-housewares")!;
    const surfaces = new Set<T.Material>();
    expansion.traverse(node => {
      if(node instanceof T.Mesh && node.material.name==="BinhTay-annex-shared-stock-PBR")
        surfaces.add(node.material);
    });
    expect(surfaces.size).toBe(1);
    // Check the field against the district that owns the actual blockers.
    const field=makeSouthLightField(market,solids);
    const {width,height,data}=field.image;
    if (!(data instanceof Uint8Array)) throw new Error("Expected the RGBA8 south light field");
    const {x0,z0,x1,z1}=market.south;
    const sample=(x:number,z:number,channel:number)=>{
      const i=Math.floor((x-x0)*width/(x1-x0)), j=Math.floor((z-z0)*height/(z1-z0));
      return new Uint8Array(data.buffer,data.byteOffset,data.byteLength)[4*(i+width*j)+channel];
    };
    expect(data.byteLength).toBeLessThan(524288);
    const lights=southCounterLights(market.southShift);
    expect(lights).toHaveLength(10);
    for (const {x,z,facing} of lights) {
      expect(sample(x,z,0)).toBeGreaterThan(235);
      expect(sample(x,z,facing>0 ? 2 : 3)).toBeGreaterThan(250);
      expect(sample(x,z,facing>0 ? 3 : 2)).toBe(0);
      expect(sample(-61.45,z,0)).toBe(0);
    }
    expect(sample(-61.45,z0+3.9,1)).toBeGreaterThan(250);
    field.dispose();
    streamer.update(-61,1.65,-46,true);
    expect(wares.visible).toBe(true);
    streamer.update(-62,1.65,-144,false);
    expect(wares.visible).toBe(false);
    expect(expansion.getObjectByName("BinhTay-fish-life")).toBeUndefined();
    expect(districts.root.getObjectsByProperty("name","BinhTay-working-fish-bay")).toHaveLength(1);
    const {cobaStall,receiptNail,busStops}=districts.choLon;
    expect(cobaStall.x).toBeCloseTo(-19.45);
    expect(cobaStall.z).toBe(-130);
    expect(receiptNail.z).toBeCloseTo(-128.72);
    expect(busStops.map(s=>s.z)).toEqual([-126.5,9.4]);
    const blocked = (x:number,z:number) => solids.some(r =>
      x>r.x0-.28 && x<r.x1+.28 && z>r.z0-.28 && z<r.z1+.28);
    expect(blocked(-56.95,market.south.z1)).toBe(true);
    expect(blocked(-56.95,-37.25)).toBe(false);
    const spine = [[-61.45,-34.41],[-61.45,-102],[-39.45,-104],[-39.45,-110.75]];
    for (let i=1;i<spine.length;i++) {
      const [x,z]=spine[i-1], [u,v]=spine[i];
      const n=Math.ceil(Math.hypot(u-x,v-z)/.12);
      for(let j=0;j<=n;j++) {
        const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
        expect(blocked(a,b),`blocked at ${a}, ${b}`).toBe(false);
        expect(surface.onSurface(a,b,"asphalt")).toBe(false);
      }
    }
    const parts=binhTaySurfacePlan(BINH_TAY,market,protectedLots);
    expect(parts.some(r=>r.finish===2 && r.z1===market.south.z1)).toBe(true);
    for (const [i,r] of parts.entries()) {
      const intersects = (a:CityRect)=>a.x0<r.x1 && a.x1>r.x0 && a.z0<r.z1 && a.z1>r.z0;
      expect([...protectedLots,...parts.slice(0,i),BINH_TAY].some(intersects)).toBe(false);
    }
  } finally { streamer.dispose();native.dispose();load.mockRestore();canvas.mockRestore(); }
}, 60_000);
