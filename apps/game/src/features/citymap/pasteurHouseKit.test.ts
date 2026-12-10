import { readFileSync } from "node:fs";
import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { PASTEUR_HOUSE_KIT, type PasteurHouseAsset } from "./pasteurHouseKitPlan";
import type { CityBuilding } from "./cityGen";
import { selectPasteurHouseKitSlots } from "./cityBuildingAssetPlan";
import { fitCityBuildingAsset, mountCityBuildingAssets } from "./cityBuildingAssets";

const FACING = { 0: "n", 90: "e", 180: "s", 270: "w" } as const;
const lots: CityBuilding[] = PASTEUR_HOUSE_KIT.map(plan => {
  const alongX = plan.editorAngle % 180 === 0;
  const dx = (alongX ? plan.width : plan.depth) / 2, dz = (alongX ? plan.depth : plan.width) / 2;
  return { id: plan.id, x0: plan.x - dx, x1: plan.x + dx, z0: plan.z - dz, z1: plan.z + dz,
    heightM: plan.height, floors: Math.round(plan.height / 3.3), kind: "house", on: "street",
    facing: FACING[plan.editorAngle], district: "hoa-hung" };
});
const surface = { intersectsReservation: () => false };
const sourceBounds = (asset: PasteurHouseAsset) => {
  const buffer = readFileSync(`map-editor-assets/houses/${asset}.glb`);
  const gltf = JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString("utf8"));
  expect(gltf.nodes).toHaveLength(1);
  for (const prop of ["matrix", "scale", "translation", "rotation"]) expect(gltf.nodes[0]).not.toHaveProperty(prop);
  const bounds = new T.Box3();
  for (const primitive of gltf.meshes[0].primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION];
    bounds.expandByPoint(new T.Vector3().fromArray(accessor.min));
    bounds.expandByPoint(new T.Vector3().fromArray(accessor.max));
  }
  return new T.Mesh(new T.BoxGeometry().scale(...bounds.getSize(new T.Vector3()).toArray())
    .translate(...bounds.getCenter(new T.Vector3()).toArray()));
};

describe("Pasteur game / editor house kit", () => {
  it("fits every approved GLB to the true lot height and orientation without clipping", () => {
    const slots = selectPasteurHouseKitSlots(lots, surface);
    expect(slots).toHaveLength(PASTEUR_HOUSE_KIT.length);
    expect(new Set(slots.map(s => s.building.id)).size).toBe(slots.length);
    for (const [i, slot] of slots.entries()) {
      const plan = PASTEUR_HOUSE_KIT[i];
      expect(slot.building).toBe(lots[i]); // Visual-only; keep exact existing collider object.
      const fitted = fitCityBuildingAsset(sourceBounds(plan.asset), undefined, slot);
      expect(fitted, plan.id).not.toBeNull();
      const bounds = new T.Box3().setFromObject(fitted!, true);
      expect(bounds.min.x).toBeGreaterThanOrEqual(slot.building.x0);
      expect(bounds.max.x).toBeLessThanOrEqual(slot.building.x1);
      expect(bounds.min.z).toBeGreaterThanOrEqual(slot.building.z0);
      expect(bounds.max.z).toBeLessThanOrEqual(slot.building.z1);
      expect(bounds.max.y - bounds.min.y).toBeCloseTo(plan.height, 5);
      expect((Math.PI - fitted!.rotation.y) * 180 / Math.PI).toBeCloseTo(plan.editorAngle, 5);
    }
  });

  it("leaves moved, rotated, interactive, walkable and reserved buildings untouched", () => {
    const [b] = lots;
    expect(selectPasteurHouseKitSlots([{ ...b, x0: b.x0 - .5 }], surface)).toEqual([]);
    expect(selectPasteurHouseKitSlots([{ ...b, facing: "n" }], surface)).toEqual([]);
    expect(selectPasteurHouseKitSlots([{ ...b, walkable: true }, { ...b, poi: "mission" }], surface)).toEqual([]);
    expect(selectPasteurHouseKitSlots([b], { intersectsReservation: () => true })).toEqual([]);
    expect(selectPasteurHouseKitSlots([b], surface, [b])).toEqual([]);
  });

  it("loads one shared GLB per type, keeps the full fallback while staged and restores it far away", async () => {
    const slots = selectPasteurHouseKitSlots(lots.slice(1), surface).filter(s => s.asset === "pasteur-old");
    const two = slots.slice(0, 2);
    const original = new Map(two.map(slot => [slot.building.id, new T.Group()]));
    const root = new T.Group();
    const stage = vi.fn();
    const load = vi.fn(async () => sourceBounds("old"));
    const mount = mountCityBuildingAssets(root, two, original, stage, load);
    const { x, z } = PASTEUR_HOUSE_KIT[1];
    mount.update(x + 200, z);
    expect(load).not.toHaveBeenCalled();
    mount.update(x, z);
    await vi.waitFor(() => expect(stage).toHaveBeenCalledOnce());
    expect([...original.values()].every(g => g.visible)).toBe(true);
    stage.mock.calls[0][1]();
    expect(load).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("old.glb"));
    expect(original.get(two[0].building.id)?.visible).toBe(false);
    mount.update(x + 78, z);
    expect(original.get(two[0].building.id)?.visible).toBe(true);
    mount.update(x, z);
    expect(original.get(two[0].building.id)?.visible).toBe(false);
    mount.stop();
    expect([...original.values()].every(g => g.visible)).toBe(true);
  });

  it("keeps the original city facade if the optional model fails to load", async () => {
    const [slot] = selectPasteurHouseKitSlots(lots, surface);
    const legacy = new T.Group();
    const mount = mountCityBuildingAssets(new T.Group(), [slot], new Map([[slot.building.id, legacy]]),
      vi.fn(), async () => { throw Error("offline"); });
    mount.update(PASTEUR_HOUSE_KIT[0].x, PASTEUR_HOUSE_KIT[0].z);
    await vi.waitFor(() => expect(mount.state()[0].state).toBe("fallback"));
    expect(legacy.visible).toBe(true);
    mount.stop();
  });
});
