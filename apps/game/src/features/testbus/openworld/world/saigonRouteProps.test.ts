import { readFileSync } from "node:fs";
import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { fitRouteProp, registerRoutePropSwap, ROUTE_MARKET_CARGO_BIKE, ROUTE_MARKET_CYCLO, type RoutePropSlot } from "./saigonRouteProps";
import { collectNativeRainCovers } from "./cityRainShelterField";
import { EAST_DRAINS, SOUTH_DRAINS } from "./roadDrainage";
import { buildSaigonStreetProps, ROUTE_SIDEWALK_PROP_SLOTS } from "./saigonProps";
import type { Solid } from "../simulation/boarding";
import type { StreamChunk, WorldStreamer } from "./WorldStreamer";
import { BINH_TAY } from "./binhTaySite";
import { THREE_FEBRUARY_SHOP_PROPS, BINH_TAY_APPROACH_PROPS, fitsApprovedSidewalk, routePropFootprint,
  ROUTE_PLASTIC_TABLE, ROUTE_UTILITY_POLE } from "./saigonNeighborhoodProps";
import { BINH_TAY_LOADED_TROLLEY, installBinhTayLoadedTrolley } from "./binhTayRealProps";
import { BINH_TAY_SERVICE_CART } from "./binhTayServiceEnd";
import { activeSaigonMap } from "../../../citymap/draftCityView";

const legacySlots = [ROUTE_MARKET_CARGO_BIKE,
  ...ROUTE_SIDEWALK_PROP_SLOTS.filter(slot => slot !== ROUTE_PLASTIC_TABLE && slot !== ROUTE_UTILITY_POLE)];
const newSlots = [ROUTE_MARKET_CYCLO, ROUTE_PLASTIC_TABLE, ROUTE_UTILITY_POLE, ...THREE_FEBRUARY_SHOP_PROPS,
  ...BINH_TAY_APPROACH_PROPS, BINH_TAY_LOADED_TROLLEY];
const slots = [...legacySlots, ...newSlots];
const assets: Record<RoutePropSlot["kind"], { width: number; height: number; depth: number }> = {
  "cyclo-hy3d": { width: 1.13334, height: .68255, depth: .42508 },
  "cargo-bike": { width: 1.07172, height: .6862, depth: .3967 },
  "lunch-table": { width: 1.871, height: 1.09038, depth: 1.551 },
  "tea-urn": { width: .776, height: 1.18128, depth: .548 },
  "wheelie-bin": { width: .68, height: 1.05191, depth: .57 },
  "plastic-table": { width: 1.42564, height: .76618, depth: 1.32504 },
  "com-tam-board": { width: .58874, height: .94635, depth: .49984 },
  "utility-pole": { width: 4.46882, height: 5.36, depth: .60066 },
  "fruit-shoulder-baskets": { width: 2.029, height: 1.31758, depth: .72405 },
  "soda-crates": { width: 1.0848, height: .81038, depth: .47994 },
  "hydrant-barrier": { width: 1.9, height: .74204, depth: .70005 },
  "sugarcane-cart": { width: .93628, height: .93525, depth: .61419 },
  "market-trolley-loaded": { width: .54003, height: 1.24635, depth: .74011 },
  "market-trolley-empty": { width: .54003, height: 1.24635, depth: .74011 },
};
function mockedModel(slot: RoutePropSlot) {
  const scene = new T.Group(), source = assets[slot.kind];
  const mesh = new T.Mesh(new T.BoxGeometry(source.width, source.height, source.depth),
    new T.MeshStandardMaterial({ roughness: .16 }));
  mesh.position.set(.2, .4, -.315); // export origin need not be centred or grounded
  scene.add(mesh);
  return { scene, mesh };
}

describe("main Saigon route prop placements", () => {
  it("aligns the grates with runoff and shares street shadows with painted markings", () => {
    const canvas: { getContext(type: "2d"): CanvasRenderingContext2D | null } = HTMLCanvasElement.prototype;
    const spy = vi.spyOn(canvas, "getContext").mockReturnValue({
      clearRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), closePath: vi.fn(), fill: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    const group = new T.Group();
    try {
      const contacts = buildSaigonStreetProps(group, []);
      expect(contacts.some(p => p.x0 < 76 && p.x1 > 76 && p.heightM > 1)).toBe(true);
      expect(contacts.every(p => p.shadowMapped === false)).toBe(true);
    } finally { spy.mockRestore(); }
    const receivers = new Set<T.Material>();
    collectNativeRainCovers([group], receivers);
    expect([...receivers].filter(m => m.userData.saigonGround === true)).toHaveLength(3);
    expect([...receivers].filter(m => m.userData.saigonGround === "furniture")).toHaveLength(5);
    const grates = group.getObjectByName("saigon-curb-grates") as T.InstancedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
    expect(grates.count).toBe(EAST_DRAINS.length * 4 + SOUTH_DRAINS.length * 2);
    expect(receivers.has(grates.material)).toBe(true);
    expect(grates.geometry.hasAttribute("color")).toBe(true);
    const transform = new T.Matrix4();
    grates.geometry.computeBoundingBox();
    for (let i = 0; i < grates.count; i++) {
      grates.getMatrixAt(i, transform);
      const box = grates.geometry.boundingBox!.clone().applyMatrix4(transform);
      const centre = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
      const east = i < EAST_DRAINS.length * 4;
      expect(east ? EAST_DRAINS : SOUTH_DRAINS).toContain(east ? centre.x : centre.z);
      expect(size.x).toBeCloseTo(east ? .78 : .42);
      expect(size.z).toBeCloseTo(east ? .42 : .78);
      expect(box.min.y).toBeCloseTo(0);
      expect(box.max.y).toBeCloseTo(.012, 4);
    }
  });

  it.each(slots)("grounds $id and fits its original reserved anchor", slot => {
    const { scene, mesh } = mockedModel(slot);
    const mounted = fitRouteProp(scene, slot)!;
    expect(mounted).toBeDefined();
    const aabb = new T.Box3().setFromObject(mounted, true);
    const center = aabb.getCenter(new T.Vector3()), size = aabb.getSize(new T.Vector3());
    expect(center.x).toBeCloseTo(slot.x);
    expect(center.z).toBeCloseTo(slot.z);
    expect(aabb.min.y).toBeCloseTo(slot.y);
    expect(size.x).toBeLessThanOrEqual(slot.maxWidth + 1e-6);
    expect(size.z).toBeLessThanOrEqual(slot.maxDepth + 1e-6);
    expect(size.y).toBeLessThanOrEqual(slot.maxHeight + 1e-6);
    expect(mesh.castShadow).toBe(slot.castShadow ?? true);
    expect(mesh.receiveShadow).toBe(true);
    expect(mesh.material.roughness).toBeGreaterThanOrEqual(.36);
  });

  it("faces the HY3D press east at full height and leaves the saved crossing clear", () => {
    const slot = BINH_TAY_APPROACH_PROPS.find(s => s.kind === "sugarcane-cart")!;
    const { scene } = mockedModel(slot);
    const cart = fitRouteProp(scene, slot)!;
    const box = new T.Box3().setFromObject(cart, true);
    expect(box.max.y - box.min.y).toBeCloseTo(2.048, 2);
    expect(scene.getWorldDirection(new T.Vector3()).x).toBeCloseTo(1);
    const crossing = activeSaigonMap("")!.edits.find(e => e.id === "crosswalk:CW_LTT_DBP_NS")!.after!;
    const nearEdge = Math.max(...crossing.points.map(p => p[1])) + crossing.width! / 2;
    expect(routePropFootprint(slot).z0 - nearEdge).toBeGreaterThan(4);
    const bytes = readFileSync("public/assets/saigon/local-props/sugarcane-cart.glb");
    const doc = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
    const material = doc.materials[doc.meshes[0].primitives[0].material];
    const pbr = material.pbrMetallicRoughness;
    expect(new Set([material.normalTexture.index, pbr.baseColorTexture.index,
      pbr.metallicRoughnessTexture.index]).size).toBe(3);
    expect(doc.images).toHaveLength(3);
    expect(doc.meshes[0].primitives).toHaveLength(1);
  });

  it("keeps the old fallback on abort, malformed mesh or transport failure", async () => {
    const root = new T.Group(), replaced = vi.fn(), register = vi.fn<(chunk: StreamChunk) => void>();
    const loader = vi.spyOn(GLTFLoader.prototype, "loadAsync");
    const slot = slots[0];
    try {
      const fake = { register } as unknown as WorldStreamer;
      registerRoutePropSwap(root, fake, slot, replaced);
      const detail = register.mock.calls[0][0];
      expect(detail.near.visible).toBe(false);
      const abort = new AbortController(); abort.abort();
      await detail.hydrate!(abort.signal);
      expect(loader).not.toHaveBeenCalled();
      loader.mockRejectedValueOnce(new Error("not available"));
      const signal = new AbortController().signal;
      await expect(detail.hydrate!(signal)).rejects.toThrow("not available");
      loader.mockResolvedValueOnce({ scene: new T.Group() } as Awaited<ReturnType<GLTFLoader["loadAsync"]>>);
      await expect(detail.hydrate!(signal)).rejects.toThrow(/Invalid route prop/);
      expect(replaced).not.toHaveBeenCalled();
      loader.mockResolvedValueOnce(mockedModel(slot) as unknown as Awaited<ReturnType<GLTFLoader["loadAsync"]>>);
      await detail.hydrate!(signal);
      await detail.hydrate!(signal);
      expect(replaced).toHaveBeenCalledTimes(1);
      expect(detail.near.children).toHaveLength(1);
    } finally { loader.mockRestore(); }
  });

  it("keeps a 2.8 m pedestrian strip on 3/2 and does not reach the market doorway", () => {
    for (const s of [...ROUTE_SIDEWALK_PROP_SLOTS, ...THREE_FEBRUARY_SHOP_PROPS].filter(slot => slot.id.startsWith("three-february"))) {
      expect(s.z - s.maxDepth / 2 - (-70)).toBeGreaterThan(2.8);
      expect(s.z + s.maxDepth / 2).toBeLessThan(-65.6);
      expect(s.x + s.maxWidth / 2 < 47 || s.x - s.maxWidth / 2 > 67).toBe(true); // outside both intersection throats
    }
    const market = ROUTE_MARKET_CARGO_BIKE;
    expect(market.z + market.maxDepth / 2).toBeLessThan(-138.5);
    // Architectural shutter trim projects 0.384m outside the market envelope.
    expect(market.x - market.maxWidth / 2).toBeGreaterThan(BINH_TAY.x1 + .384);
    expect(-12.56 - (market.x + market.maxWidth / 2)).toBeGreaterThan(5.5);
  });

  it("preserves old static colliders and adds only three surveyed back-of-sidewalk pockets", () => {
    const contexts = {
      clearRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(),
      closePath: vi.fn(), fill: vi.fn(),
    };
    const context = vi.spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockImplementation((() => contexts) as unknown as HTMLCanvasElement["getContext"]);
    try {
      const base: Solid[] = [], withModels: Solid[] = [];
      const register = vi.fn<(chunk: StreamChunk) => void>();
      buildSaigonStreetProps(new T.Group(), base, true);
      const contacts = buildSaigonStreetProps(new T.Group(), withModels, true, { register } as unknown as WorldStreamer);
      expect(contacts.some(p => ROUTE_SIDEWALK_PROP_SLOTS.some(slot =>
        slot.x >= p.x0 && slot.x <= p.x1 && slot.z >= p.z0 && slot.z <= p.z1))).toBe(false);
      expect(withModels.slice(0, base.length)).toEqual(base);
      expect(withModels.slice(base.length)).toEqual(THREE_FEBRUARY_SHOP_PROPS.map(routePropFootprint));
      expect(register.mock.calls.map(([chunk]) => chunk.id)).toEqual([...ROUTE_SIDEWALK_PROP_SLOTS,...THREE_FEBRUARY_SHOP_PROPS].map(s => `route-prop:${s.id}`));
    } finally { context.mockRestore(); }
  });

  it("respects the approved map asphalt and sidewalk cuts", () => {
    const plan = activeSaigonMap("")!;
    for(const slot of newSlots.filter(s=>s!==BINH_TAY_LOADED_TROLLEY)) {
      expect(fitsApprovedSidewalk(slot, plan), slot.id).toBe(true);
    }
    expect(fitsApprovedSidewalk({ ...ROUTE_PLASTIC_TABLE, z: -75 }, plan)).toBe(false);
    expect(fitsApprovedSidewalk({...ROUTE_PLASTIC_TABLE, z: -65.1},plan)).toBe(false);
  });

  it("keeps the original service-cart collider and hides duplicate crate stock only after fit", () => {
    const hall = new T.Group(), frame = new T.Group(), stock = new T.Group();
    frame.name = "BinhTay-service-cart"; stock.name = "BinhTay-service-stock";
    hall.add(frame, stock);
    expect(installBinhTayLoadedTrolley(hall, new T.Group())).toBe(false);
    expect(frame.visible && stock.visible).toBe(true);
    expect(installBinhTayLoadedTrolley(hall, mockedModel(BINH_TAY_LOADED_TROLLEY).scene)).toBe(true);
    const aabb = new T.Box3().setFromObject(hall.getObjectByName("BinhTay-real-trolley")!, true);
    expect(aabb.min.x).toBeGreaterThanOrEqual(BINH_TAY_SERVICE_CART.x0);
    expect(aabb.max.x).toBeLessThanOrEqual(BINH_TAY_SERVICE_CART.x1);
    expect(aabb.min.z).toBeGreaterThanOrEqual(BINH_TAY_SERVICE_CART.z0);
    expect(aabb.max.z).toBeLessThanOrEqual(BINH_TAY_SERVICE_CART.z1);
    expect(frame.visible || stock.visible).toBe(false);
  });

  it("keeps the two-sided HY3D chalkboard textured inside the existing 3/2 sign budget", () => {
    const bytes = readFileSync("public/assets/saigon/local-props/com-tam-board.glb");
    const doc = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
    const mesh = doc.meshes[0];
    expect(mesh.name).toBe("Ba-Thang-Hai-HY3D-Com-Tam");
    expect(mesh.primitives).toHaveLength(1);
    const primitive = mesh.primitives[0];
    expect(primitive.attributes.TEXCOORD_0).toBeDefined();
    expect(doc.accessors[primitive.indices].count / 3).toBeLessThan(12_000);
    const material = doc.materials[primitive.material];
    const pbr = material.pbrMetallicRoughness;
    expect(new Set([material.normalTexture.index, pbr.baseColorTexture.index,
      pbr.metallicRoughnessTexture.index]).size).toBe(3);
    expect(doc.images).toHaveLength(3);
  });

  it.each(slots)("ships optimized embedded GLB for $kind", (slot) => {
    const {kind} = slot;
    const bytes = readFileSync(`public/assets/saigon/local-props/${kind}.glb`);
    expect(bytes.toString("ascii", 0, 4)).toBe("glTF");
    expect(bytes.length).toBeLessThan(500_000);
    const doc = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
    expect(doc.extensionsUsed).toContain("EXT_meshopt_compression");
    expect(doc.images?.every((img: { uri?: string, mimeType: string }) => !img.uri && img.mimeType === "image/webp") ?? true).toBe(true);
    expect(doc.meshes.flatMap((mesh: { primitives: unknown[] }) => mesh.primitives).length).toBeLessThanOrEqual(legacySlots.includes(slot) ? 5 : 17);
  });
});
