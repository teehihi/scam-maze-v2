import * as T from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createStreetPropSource } from "./streetPropSource";

function model() {
  const scene = new T.Group();
  const holder = new T.Group();
  holder.name = "Prop_TrashBin";
  const map = new T.Texture({ close: vi.fn() } as unknown as ImageBitmap);
  const material = new T.MeshStandardMaterial({ roughness: .21, map, alphaMap: map });
  const mesh = new T.Mesh(new T.BoxGeometry(), material);
  holder.add(mesh, mesh.clone());
  holder.position.set(8,2,-3);
  scene.add(holder);
  return {scene, mesh};
}

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });

it("parses once across the furniture warmup and both placement passes, with independent resource ownership", async () => {
  const source = model();
  const load = vi.fn(async () => source.scene);
  const acquire = createStreetPropSource(load);
  const warm = await acquire();
  const bin = warm("Prop_TrashBin")!;
  bin.position.setScalar(0);
  const prepared = bin.children[0] as typeof source.mesh;
  prepared.material.roughness = .35;
  prepared.material.map!.offset.x = .6;
  prepared.geometry.translate(10, 0, 0);
  vi.advanceTimersByTime(5000);
  const road = new AbortController(), district = new AbortController();
  const street = await acquire(road.signal);
  vi.advanceTimersByTime(45_000);
  const city = await acquire(district.signal);
  expect(load).toHaveBeenCalledTimes(1);
  expect(city("missing")).toBeUndefined();
  const first = street("Prop_TrashBin")!;
  const second = city("Prop_TrashBin")!;
  expect(first.position.toArray()).toEqual([8,2,-3]);
  expect(first.parent).toBeNull();
  expect(source.scene.children).toHaveLength(1);
  const a = first.children[0] as typeof source.mesh;
  const b = second.children[0] as typeof source.mesh;
  const sibling = first.children[1] as typeof source.mesh;
  expect(a.material).toBe(sibling.material);
  expect(a.geometry).toBe(sibling.geometry);
  expect(a.material.alphaMap).toBe(a.material.map);
  expect(a.material).not.toBe(b.material);
  expect(a.geometry).not.toBe(b.geometry);
  expect(a.geometry.getAttribute("position").getX(0)).toEqual(source.mesh.geometry.getAttribute("position").getX(0));
  expect(a.material.map).not.toBe(b.material.map);
  expect(a.material.map!.source).toBe(b.material.map!.source);
  expect(a.material.map!.offset.x).toBe(0);
  expect(a.material.roughness).toBe(.21);
  const disposed = vi.fn();
  for (const resource of [b.material, b.geometry, b.material.map!]) resource.addEventListener("dispose", disposed);
  road.abort();
  a.material.map!.dispose();
  a.material.dispose();
  a.geometry.dispose();
  vi.advanceTimersByTime(20_000);
  expect(disposed).not.toHaveBeenCalled();
  expect(b.material.map!.image.close).not.toHaveBeenCalled();
  await acquire();
  expect(load).toHaveBeenCalledTimes(1);
  district.abort();
  await acquire();
  expect(load).toHaveBeenCalledTimes(2);
});

it("does not expire an in-flight parse when one consumer goes away", async () => {
  let finish!: (scene: T.Group) => void;
  const load = vi.fn(() => new Promise<T.Group>(resolve => { finish = resolve; }));
  const acquire = createStreetPropSource(load);
  const a = new AbortController(), b = new AbortController();
  const abandoned = acquire(a.signal);
  vi.advanceTimersByTime(40_000);
  const waiting = acquire(b.signal);
  a.abort();
  finish(model().scene);
  expect((await abandoned)("Prop_TrashBin")).toBeUndefined();
  expect((await waiting)("Prop_TrashBin")).toBeDefined();
  b.abort();
  expect(load).toHaveBeenCalledTimes(1);
});

it("shares the failure, but never caches a rejected load", async () => {
  const load = vi.fn(async () => model().scene).mockRejectedValueOnce(new Error("bad glb"));
  const acquire = createStreetPropSource(load);
  const failures = await Promise.allSettled([acquire(), acquire()]);
  expect(failures.map(f => f.status)).toEqual(["rejected", "rejected"]);
  expect((await acquire())("Prop_TrashBin")).toBeDefined();
  expect(load).toHaveBeenCalledTimes(2);
});

it("drops unused furniture preloads, not the users' image data", async () => {
  const load = vi.fn(async () => model().scene);
  const acquire = createStreetPropSource(load);
  const warmed = (await acquire())("Prop_TrashBin")!;
  vi.advanceTimersByTime(20_000);
  await acquire();
  expect(load).toHaveBeenCalledTimes(2);
  expect((warmed.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>).material.map!.image.close)
    .not.toHaveBeenCalled();
});

it("does not let a stale aborted owner release or republish a restarted world", async () => {
  let fail!: (e: unknown) => void;
  const load = vi.fn(async () => model().scene)
    .mockImplementationOnce(() => new Promise<T.Group>((_, reject) => { fail = reject; }));
  const acquire = createStreetPropSource(load);
  const stale = new AbortController(), live = new AbortController();
  const abandoned = acquire(stale.signal);
  stale.abort();
  await acquire(live.signal);
  fail(new Error("old world failed"));
  await expect(abandoned).rejects.toThrow("old world failed");
  expect((await acquire())("Prop_TrashBin")).toBeDefined();
  expect(load).toHaveBeenCalledTimes(2);
  live.abort();
  await acquire(stale.signal);
  expect(load).toHaveBeenCalledTimes(2);
  await acquire();
  expect(load).toHaveBeenCalledTimes(3);
});
