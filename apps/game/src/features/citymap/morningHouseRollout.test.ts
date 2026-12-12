import * as T from "three";
import { NodeIO, getBounds } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import sharp from "sharp";
import { expect, it, vi } from "vitest";
import { buildStreet } from "../testbus/openworld/simulation/street";
import { buildSaigonDistricts } from "../testbus/openworld/world/saigonDistricts";
import { buildBoardingHouse } from "../testbus/openworld/world/boardingHouse";
import { WorldStreamer } from "../testbus/openworld/world/WorldStreamer";
import { buildSaigonLayout } from "./cityLayoutData";
import { buildCitySurface } from "./citySurface";
import { buildCityMesh } from "./cityMesh";
import { coreWorldBuildingFootprints } from "./coreWorldFootprints";
import { editDraftNativeHouses, activeSaigonMap, rectMatches, findDraftNativePlot } from "./draftCityView";
import { footprintBounds, withDraftCity } from "./draftCityPlan";
import { selectMainRouteHouseSlots } from "./cityBuildingAssetPlan";
import { mountCityBuildingAssets } from "./cityBuildingAssets";
import type { CityGardenSlot } from "./cityGardenPlan";
import type { CityRect } from "./cityGen";
import { AUTHORED_LOT_RESERVATIONS, Q10_POCKET_PARK } from "./cityAuthoredSiteBounds";
import { ROUTE_MORNING_MODELS } from "./mainRouteHousePlan";
import { MORNING_ROLLOUT_LOTS } from "./morningHouseRollout";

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

it("mounts all 24 exact house models on the approved chapter map and keeps physical footprints", async () => {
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
  const districts = buildSaigonDistricts(ext, new WorldStreamer(), true, noop, undefined, undefined, {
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
    const surface = buildCitySurface(city, { protectedSolids: protectedLots, coreAttached: true, draftPavement: draft.pavement });
    const reserve = [...protectedLots, ...AUTHORED_LOT_RESERVATIONS, Q10_POCKET_PARK,
      ...(city.apartmentClearance ? [city.apartmentClearance.parcel] : [])];
    const generated = selectMainRouteHouseSlots(city.buildings, surface, reserve, draft.edits);
    const selected = new Map(generated.map(slot => [slot.building.id, slot]));
    for (const plan of MORNING_ROLLOUT_LOTS) expect(selected.get(plan.id)?.asset, plan.id).toBe(`route-${plan.asset}`);
    const ids = new Set(selected.keys());
    const skyline: CityGardenSlot[] = [];
    const mesh = buildCityMesh(city, { surface, protectedSolidRects: protectedLots, buildingAssetLots: ids, preserveBuildingAssetFacade: ids,
      cityGardenShafts: skyline, excludedCityGardenLots: ids });
    expect(skyline.map(slot => slot.id).sort()).toEqual(["bd-3694", "bd-3697", "bd-3699", "bd-3709", "bd-3713"]);
    const fallbackIds = new Set([...mesh.boxes, ...mesh.prisms, ...mesh.gables].map(part => part.buildingAssetFallback));
    const fallback = new Map<string, T.Group>();
    for (const slot of generated) {
      expect(fallbackIds.has(slot.building.id), slot.building.id).toBe(true);
      expect(slot.building).toBe(city.buildings.find(b => b.id === slot.building.id));
      const b = slot.building;
      const overlap = (r: CityRect) => b.x0 < r.x1 && b.x1 > r.x0 && b.z0 < r.z1 && b.z1 > r.z0;
      expect(reserve.some(overlap), b.id).toBe(false);
      fallback.set(b.id, new T.Group());
    }
    const authored = districts.routeHouseLots.filter(({ slot }) => native.matched.has(slot.building.id));
    for (const a of authored) fallback.set(a.slot.building.id, a.legacy);
    const morning = [...generated, ...authored.map(({ slot }) => slot)].filter(slot => slot.asset.startsWith("route-morning/"));
    expect(new Set(morning.map(slot => slot.asset.slice(6)))).toEqual(new Set(ROUTE_MORNING_MODELS));
    expect(new Set(ROUTE_MORNING_MODELS).size).toBe(24);

    // Decode real vertex data and embedded images. Reuse the equivalent precise bounds
    // in the WebGL-free test renderer, then exercise the production streaming/mount logic.
    await MeshoptDecoder.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
      .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
    const bounds = new Map<string, { min: [number, number, number]; max: [number, number, number] }>();
    const fetchHouse = vi.fn(async (url: string) => {
      const name = url.split("/").pop()!.replace(/\?.*$/, "");
      if (!bounds.has(name)) {
        const asset = (await io.read(`map-editor-assets/houses/morning/${name}`)).getRoot();
        for (const texture of asset.listTextures()) {
          const image = texture.getImage();
          expect(image, name).not.toBeNull();
          await sharp(image!).stats();
        }
        bounds.set(name, getBounds(asset.getDefaultScene() ?? asset.listScenes()[0]));
      }
      const { min, max } = bounds.get(name)!;
      const box = new T.Box3(new T.Vector3(...min), new T.Vector3(...max));
      return new T.Mesh(new T.BoxGeometry().scale(...box.getSize(new T.Vector3()).toArray())
        .translate(...box.getCenter(new T.Vector3()).toArray()));
    });
    for (const slot of morning) {
      const old = fallback.get(slot.building.id)!;
      const scene = new T.Group();
      const mount = mountCityBuildingAssets(scene, [slot], new Map([[slot.building.id, old]]), (_, complete) => complete(), fetchHouse);
      const b = slot.building;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      const px = b.facing === "e" ? b.x1 + 2 : b.facing === "w" ? b.x0 - 2 : cx;
      const pz = b.facing === "s" ? b.z1 + 2 : b.facing === "n" ? b.z0 - 2 : cz;
      const requests = fetchHouse.mock.calls.length;
      mount.update(cx + 120, cz);
      expect(fetchHouse.mock.calls.length, b.id).toBe(requests);
      mount.update(px, pz);
      await vi.waitFor(() => expect(mount.state()[0].state, b.id).toBe("mounted"), { timeout: 5000, interval: 10 });
      const model = scene.getObjectByName(`saigon-building-asset:${slot.asset}`)!;
      expect(model.visible, b.id).toBe(true);
      expect(old.visible, b.id).toBe(false);
      const extents = new T.Box3().setFromObject(model, true);
      expect(extents.min.x).toBeGreaterThanOrEqual(b.x0);
      expect(extents.min.z).toBeGreaterThanOrEqual(b.z0);
      expect(extents.max.x).toBeLessThanOrEqual(b.x1);
      expect(extents.max.z).toBeLessThanOrEqual(b.z1);
      expect(extents.max.y - extents.min.y).toBeCloseTo(slot.maxHeight);
      mount.update(cx + 120, cz);
      expect(old.visible, b.id).toBe(true);
      mount.stop();
    }
    expect(bounds.size).toBe(24);
  } finally {
    native.dispose();
    street.dispose();
    districts.dispose();
    load.mockRestore();
    canvas.mockRestore();
  }
}, 90_000);
