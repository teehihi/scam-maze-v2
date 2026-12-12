import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { afterEach, expect, it, vi } from "vitest";
import { parkMarketBikes } from "./binhTayParkedBikes";
import { BINH_TAY_APPROACH_PROPS, routePropFootprint } from "./saigonNeighborhoodProps";
import { ROUTE_MARKET_CARGO_BIKE, ROUTE_MARKET_CYCLO } from "./saigonRouteProps";
import { rect, type Solid } from "../simulation/boarding";
import { placeStreetFurniture, propSize } from "../../../khupho/world/streetFurniture";
import type { StreamChunk, WorldStreamer } from "./WorldStreamer";

vi.mock("../../../khupho/world/streetFurniture", () => ({
  propSize: vi.fn(), queueWorldProp: vi.fn(), placeStreetFurniture: vi.fn(),
}));
afterEach(() => { vi.restoreAllMocks(); vi.resetAllMocks(); });

function mount(solids: Solid[] = []) {
  const chunk = new T.Group(), chunks: StreamChunk[] = [];
  const streamer = { register: (c: StreamChunk) => chunks.push(c) } as unknown as WorldStreamer;
  parkMarketBikes(chunk, streamer, solids, true);
  return { chunk, chunks, solids };
}

it("keeps the cyclo bay clear during streaming and fits preloaded bikes within the former pockets", () => {
  const dimensions = { "bike-pcx": new T.Vector3(.753,1.178,1.94), "bike-supercub": new T.Vector3(.753,1.073,1.82) };
  vi.mocked(propSize).mockImplementation(kind => dimensions[kind as keyof typeof dimensions] ?? null);
  vi.mocked(placeStreetFurniture).mockReturnValue(1);
  const { solids, chunks } = mount();
  expect(BINH_TAY_APPROACH_PROPS.map(s => s.kind)).not.toContain("cyclo");
  expect(BINH_TAY_APPROACH_PROPS.map(s => s.kind)).not.toContain("wave-cargo");
  expect(chunks.map(c => c.id)).toEqual(["route-prop:binh-tay-market-delivery-bike", "route-prop:binh-tay-parked-cyclo"]);
  expect(solids).toHaveLength(3);
  expect(solids[1].x0).toBeGreaterThan(500);
  const bikes = vi.mocked(placeStreetFurniture).mock.calls.map(([,items]) => items![0]);
  expect(bikes.map(p => p.kind)).toEqual(["bike-pcx", "bike-supercub"]);
  expect(bikes[1]).toMatchObject({ x: -17.83, y: .182, z: -116.1, yaw: Math.PI });
  for (const [i,bike] of bikes.entries()) {
    const bytes = readFileSync(`public/assets/3d/optimized/props/${bike.kind}.optimized.glb`);
    const doc = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
    expect(doc.images.length).toBeGreaterThan(0);
    expect(doc.materials.some((mat: {pbrMetallicRoughness?: {baseColorTexture?: unknown}}) =>
      mat.pbrMetallicRoughness?.baseColorTexture)).toBe(true);
    const size = dimensions[bike.kind as keyof typeof dimensions];
    expect(bike.scale).toBeGreaterThan(.9);
    expect(solids[i * 2]).toEqual(rect(bike.x,bike.z,size.x*bike.scale!,size.z*bike.scale!));
    expect(solids[i * 2].z0 > -117.52 || solids[i * 2].z1 < -119.98).toBe(true);
  }
  expect(solids[2].x1 - solids[2].x0).toBeCloseTo(.73);
});

it("keeps a failed or already occupied bike pocket clear of ghost collisions and box substitutes", async () => {
  vi.mocked(propSize).mockReturnValue(new T.Vector3(.75,1.1,1.85));
  vi.mocked(placeStreetFurniture).mockReturnValue(0);
  const wall = rect(-17.83, -116.10, .28, .30);
  const { chunk, chunks, solids } = mount([wall]);
  const copied = [...solids]; // OpenWorldEngine holds a shallow copy before streaming.
  expect(placeStreetFurniture).toHaveBeenCalledTimes(1);
  const loader = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockRejectedValueOnce(new Error("offline"));
  const signal = new AbortController().signal;
  await expect(chunks[0].hydrate!(signal)).rejects.toThrow("offline");
  expect(copied.filter(s => s.x0 < 500)).toEqual([wall]);
  expect(chunk.getObjectsByProperty("isMesh", true)).toHaveLength(0);
  const scene = new T.Group();
  scene.add(new T.Mesh(new T.BoxGeometry(1,.7,.4)));
  loader.mockResolvedValueOnce({scene} as Awaited<ReturnType<GLTFLoader["loadAsync"]>>);
  await chunks[0].hydrate!(signal);
  expect(copied.filter(s => s.x0 < 500)).toEqual([wall, routePropFootprint(ROUTE_MARKET_CARGO_BIKE)]);
  expect(chunk.getObjectByName("BinhTay-preloaded-pcx")?.visible).toBe(false);
});

it("only collides with the original HY3D cyclo when mounted and skips an occupied bay", async () => {
  const slot = ROUTE_MARKET_CYCLO;
  const footprint = routePropFootprint(slot);
  expect(mount([footprint]).chunks.some(c => c.id.endsWith(slot.id))).toBe(false);
  const { chunk, chunks, solids } = mount();
  const copied = [...solids];
  const cyclo = chunks.find(c => c.id.endsWith(slot.id))!;
  const signal = new AbortController().signal;
  const loader = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockRejectedValueOnce(new Error("offline"));
  await expect(cyclo.hydrate!(signal)).rejects.toThrow("offline");
  expect(copied.every(s => s.x0 > 500)).toBe(true);
  expect(chunk.getObjectsByProperty("isMesh", true)).toHaveLength(0);

  const bytes = readFileSync("public/assets/saigon/local-props/cyclo-hy3d.glb");
  const doc = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
  expect(doc.images).toHaveLength(3);
  expect(doc.materials[0].pbrMetallicRoughness.baseColorTexture).toBeDefined();
  expect(doc.materials[0].pbrMetallicRoughness.metallicRoughnessTexture).toBeDefined();
  expect(doc.materials[0].normalTexture).toBeDefined();
  expect(doc.meshes[0].primitives[0].attributes.TEXCOORD_0).toBeDefined();
  const scene = new T.Group();
  scene.add(new T.Mesh(new T.BoxGeometry(1.13334, .68255, .42508)));
  loader.mockResolvedValueOnce({scene} as Awaited<ReturnType<GLTFLoader["loadAsync"]>>);
  await cyclo.hydrate!(signal);
  expect(loader).toHaveBeenLastCalledWith(expect.stringMatching(/\/cyclo-hy3d\.glb$/));
  expect(copied.filter(s => s.x0 < 500)).toEqual([footprint]);
  expect(chunk.getObjectByName("saigon-route-prop:binh-tay-parked-cyclo")).toBeDefined();
});
