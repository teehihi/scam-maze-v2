import { NodeIO, getBounds } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { activeSaigonMap } from "./draftCityView";
import { planAuthoredMainRouteHouse, selectMainRouteHouseSlots, type CityBuildingAssetSlot } from "./cityBuildingAssetPlan";
import { fitCityBuildingAsset, mountCityBuildingAssets } from "./cityBuildingAssets";
import { ROUTE_AUTHORED_HOUSES, ROUTE_GENERATED_HOUSES } from "./mainRouteHousePlan";
import type { CityBuilding } from "./cityGen";
import { footprintBounds } from "./draftCityPlan";

const lots: CityBuilding[] = ROUTE_GENERATED_HOUSES.map(plan => {
  const alongX = plan.facing === "n" || plan.facing === "s";
  const dx = (alongX ? plan.width : plan.depth) / 2, dz = (alongX ? plan.depth : plan.width) / 2;
  return { id: plan.id, x0: plan.x - dx, x1: plan.x + dx, z0: plan.z - dz, z1: plan.z + dz,
    heightM: plan.height, floors: Math.round(plan.height / 3.3), kind: "house", on: plan.on ?? "street",
    facing: plan.facing, street: plan.street, district: "audit" };
});
const surface = { intersectsReservation: () => false };

// Decode shipped Meshopt vertices and use the same precise scene bounds as the
// runtime. A corner-box around each rotated accessor would overstate the fit.
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const glbBounds = async (key: string) => {
  await MeshoptDecoder.ready;
  const root = (await io.read(`map-editor-assets/houses/${key}.glb`)).getRoot();
  expect(root.listMaterials().length).toBeGreaterThan(0);
  const { min, max } = getBounds(root.getDefaultScene() ?? root.listScenes()[0]);
  const bounds = new T.Box3(new T.Vector3(...min), new T.Vector3(...max));
  expect(bounds.isEmpty()).toBe(false);
  return new T.Mesh(new T.BoxGeometry().scale(...bounds.getSize(new T.Vector3()).toArray())
    .translate(...bounds.getCenter(new T.Vector3()).toArray()));
};

async function checkFit(slot: CityBuildingAssetSlot, expectedYaw: number) {
  const asset = await glbBounds(slot.asset.replace(/^route-/, ""));
  const house = fitCityBuildingAsset(asset, undefined, slot);
  expect(house, slot.building.id).not.toBeNull();
  const b = new T.Box3().setFromObject(house!, true);
  expect(b.min.x).toBeGreaterThanOrEqual(slot.building.x0);
  expect(b.max.x).toBeLessThanOrEqual(slot.building.x1);
  expect(b.min.z).toBeGreaterThanOrEqual(slot.building.z0);
  expect(b.max.z).toBeLessThanOrEqual(slot.building.z1);
  expect(b.max.y - b.min.y).toBeCloseTo(slot.maxHeight, 5);
  expect(slot.maxHeight).toBeLessThanOrEqual(slot.building.heightM);
  expect(house!.rotation.y).toBe(expectedYaw);
}

describe("In-place main-route building art", () => {
  it("matches exact generated parcels and keeps their physical footprint objects", async () => {
    const slots = selectMainRouteHouseSlots(lots, surface, [], []);
    expect(slots).toHaveLength(ROUTE_GENERATED_HOUSES.length);
    expect(new Set(slots.map(s => s.building.id)).size).toBe(slots.length);
    for (const [i, slot] of slots.entries()) {
      expect(slot.building).toBe(lots[i]);
      await checkFit(slot, { n: Math.PI, s: 0, e: Math.PI/2, w: -Math.PI/2 }[slot.building.facing]);
    }
  });

  it("does not replace different, moved, owner-authored, reserved or POI buildings", () => {
    const [b] = lots;
    expect(selectMainRouteHouseSlots([{ ...b, x0: b.x0 - .1 }, { ...b, walkable: true }, { ...b, poi: "story" }], surface, [], [])).toEqual([]);
    expect(selectMainRouteHouseSlots([b], { intersectsReservation: () => true }, [], [])).toEqual([]);
    expect(selectMainRouteHouseSlots([b], surface, [b], [])).toEqual([]);
    expect(selectMainRouteHouseSlots([b], surface, [], [{ id: `building:${b.id}` }])).toEqual([]);
  });

  it("fits four detailed roadside shops at the real approved JSON coordinates, not the base positions", async () => {
    const map = activeSaigonMap()!;
    for (const plan of ROUTE_AUTHORED_HOUSES) {
      const edit = map.edits.find(e => e.id === plan.id)!;
      const old = footprintBounds(edit.before!.points);
      const after = footprintBounds(edit.after!.points);
      const slot = planAuthoredMainRouteHouse(old, plan.height, "n", edit);
      expect(slot, plan.id).not.toBeUndefined();
      expect(slot!.building).toMatchObject(after);
      expect(slot!.building.x0).not.toBeCloseTo(old.x0, 2);
      await checkFit(slot!, Math.PI);
      expect(planAuthoredMainRouteHouse(old, plan.height, "n", {...edit, after: {...edit.after!, houseType: "glass"}})).toBeUndefined();
      expect(planAuthoredMainRouteHouse(old, plan.height, "s", edit)).toBeUndefined();
      expect(planAuthoredMainRouteHouse(old, plan.height, "n", {...edit, after: undefined})).toBeUndefined();
    }
  });

  it("keeps a high-detail morning house invisible outside its near range without hiding the legacy", async () => {
    const [slot] = selectMainRouteHouseSlots(lots.filter(l => l.id === "bd-802"), surface, [], []);
    const old = new T.Group(), root = new T.Group();
    const stage = vi.fn();
    const read = vi.fn(async () => glbBounds("morning/cholon-grocery"));
    const mounted = mountCityBuildingAssets(root, [slot], new Map([[slot.building.id, old]]), stage, read);
    const { x0, z0 } = slot.building;
    mounted.update(x0 - 70, z0);
    expect(read).not.toHaveBeenCalled();
    mounted.update(x0 - 55, z0);
    await vi.waitFor(() => expect(stage).toHaveBeenCalledOnce());
    stage.mock.calls[0][1]();
    expect(read).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("cholon-grocery.glb"));
    expect(old.visible).toBe(true);
    mounted.update(x0 - 34, z0);
    expect(old.visible).toBe(false);
    mounted.update(x0 - 50, z0);
    expect(old.visible).toBe(true);
    mounted.stop();
  });
});
