import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { fitCityGardenShaft, mountCityGardenTowers } from "./cityGardenTower";
import { buildSaigonLayout } from "./cityLayoutData";
import { buildCityMesh } from "./cityMesh";
import { withDraftCity } from "./draftCityPlan";
import { activeSaigonMap } from "./draftCityView";
import { matchCityGardenShaft, type CityGardenSlot } from "./cityGardenPlan";

const lot = {
  id: "bd-3709", x0: 553.605, x1: 567.371, z0: -360.2395, z1: -347.4395,
  heightM: 37.75, district: "thanh-my-tay", kind: "house", on: "hem",
  floors: 12, facing: "s", street: "Hẻm 142",
} as const;

const slot = { id: lot.id, x: 560.488, z: -353.8395, width: 12.8, depth: 11.77, baseY: 9, topY: lot.heightM };

describe("City Garden tower visual swap", () => {
  it("fits an off-center asset above the podium without stretching its plan", () => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(.51, 1.09, .4));
    mesh.position.set(.31, -.52, .14);
    const model = new THREE.Group(); model.add(mesh);
    const shaft = fitCityGardenShaft(model, slot)!;
    expect(shaft.scale.x).toBe(shaft.scale.z);
    const bounds = new THREE.Box3().setFromObject(shaft, true);
    expect(bounds.min.y).toBeCloseTo(9);
    expect(bounds.max.y).toBeCloseTo(lot.heightM);
    expect(bounds.min.x).toBeGreaterThan(lot.x0);
    expect(bounds.max.x).toBeLessThan(lot.x1);
    expect(bounds.min.z).toBeGreaterThan(lot.z0);
    expect(bounds.max.z).toBeLessThan(lot.z1);
  });

  it("rejects an empty asset before hiding the legacy shaft", () => {
    expect(fitCityGardenShaft(new THREE.Group(), slot)).toBeUndefined();
  });

  it("tags only the legacy shaft and crown, not the podium", () => {
    const city = withDraftCity(buildSaigonLayout([]), activeSaigonMap("")!).city;
    const slots: CityGardenSlot[] = [];
    const { boxes, prisms } = buildCityMesh(city, {
      cityGardenShafts: slots,
    });
    expect(slots).toContainEqual(expect.objectContaining({id: lot.id, baseY: 9, topY: 37.75}));
    expect(boxes.some(p => Math.abs(p.x - 560.48781) < .01 && p.sy === 9 && !p.buildingAssetFallback)).toBe(true);
    expect(boxes.filter(p => p.buildingAssetFallback === lot.id)).toHaveLength(1);
    expect(prisms.filter(p => p.buildingAssetFallback === lot.id)).toHaveLength(1);
    expect(prisms.find(p => p.buildingAssetFallback === lot.id)?.y).toBe(9);
  });
});

it("only downloads one asset, keeps the old shaft until visible, and works from the bridge", async () => {
  const root = new THREE.Group(), legacy = new THREE.Group();
  const secondLegacy = new THREE.Group();
  legacy.add(new THREE.Group());
  secondLegacy.add(new THREE.Group());
  root.add(legacy, secondLegacy);
  const model = new THREE.Group();
  model.add(new THREE.Mesh(new THREE.BoxGeometry(.51, 1.09, .4)));
  const read = vi.fn(async () => model);
  let show: (() => void) | undefined;
  const second = { ...slot, id: "bd-3697", x: 566.05, z: -373.68 };
  const view = mountCityGardenTowers(root, [slot, second], new Map([[slot.id, legacy], [second.id, secondLegacy]]),
    (_asset, reveal) => { show = reveal; }, read);
  view.update(0, 0);
  expect(read).not.toHaveBeenCalled();
  view.update(554, -301);
  await Promise.resolve();
  expect(read).toHaveBeenCalledTimes(1);
  expect(legacy.visible).toBe(true);
  show!();
  expect(legacy.visible).toBe(false);
  expect(secondLegacy.visible).toBe(false);
  const a = root.getObjectByName("city-garden:bd-3709")!.children[0].children[0] as THREE.Mesh;
  const b = root.getObjectByName("city-garden:bd-3697")!.children[0].children[0] as THREE.Mesh;
  expect(a.geometry).toBe(b.geometry);
  expect(a.material).toBe(b.material);
  view.update(560, -346);
  expect(root.getObjectByName("city-garden:bd-3709")?.visible).toBe(true);
  view.update(0, 0);
  expect(legacy.visible).toBe(true);
  expect(root.getObjectByName("city-garden:bd-3709")?.visible).toBe(false);
  view.stop();
  expect(root.children).toEqual([legacy, secondLegacy]);
});

it("does not silently switch to another edited parcel", () => {
  expect(matchCityGardenShaft(lot, slot.x, slot.z)).toBe(true);
  expect(matchCityGardenShaft(lot, slot.x + 2, slot.z)).toBe(false);
  expect(matchCityGardenShaft({ ...lot, id: "bd-999" }, slot.x, slot.z)).toBe(false);
  expect(matchCityGardenShaft({ ...lot, poi: "protected" }, slot.x, slot.z)).toBe(false);
});
