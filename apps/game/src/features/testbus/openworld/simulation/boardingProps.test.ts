// @vitest-environment node
import * as T from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { afterEach, expect, it, vi } from "vitest";
import { createBoardingPropLoader } from "./boardingProps";

afterEach(() => vi.restoreAllMocks());

function fixture() {
  const scene = new T.Group();
  const material = new T.MeshStandardMaterial({map: new T.Texture()});
  scene.add(new T.Mesh(new T.BoxGeometry(), material), new T.Mesh(new T.BoxGeometry(), [material]));
  return {scene} as GLTF;
}

it("shares one concurrent decode per bike, but not transforms or lamp materials", async () => {
  const parse = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(async () => fixture());
  const load = createBoardingPropLoader();
  expect(parse).not.toHaveBeenCalled();
  for (const file of ["vehicles/motorbike.glb", "bike-pcx.optimized.glb", "bike-supercub.optimized.glb"] as const) {
    const [parked, traffic] = await Promise.all([load(file), load(file)]);
    const a = parked.scene.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
    const b = traffic.scene.children[0] as typeof a;
    b.position.x = 5;
    b.material.emissive.setHex(0xff0000);
    expect(a.position.x).toBe(0);
    expect(a.material.emissive.getHex()).toBe(0);
    expect(a.geometry).toBe(b.geometry);
    expect(a.material.map).toBe(b.material.map);
    expect((traffic.scene.children[1] as T.Mesh).material).toEqual([b.material]);
  }
  expect(parse).toHaveBeenCalledTimes(3);
  await load("vehicles/motorbike.glb");
  expect(parse).toHaveBeenCalledTimes(4);
});

it("isolates engines and retries failed loads without a poisoned cache", async () => {
  const parse = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockRejectedValueOnce(new Error("offline"))
    .mockImplementation(async () => fixture());
  const first = createBoardingPropLoader(), second = createBoardingPropLoader();
  const asset = "vehicles/motorbike.glb";
  const result = await Promise.allSettled([first(asset), first(asset), second(asset)]);
  expect(result.map(r => r.status)).toEqual(["rejected", "rejected", "fulfilled"]);
  expect(parse).toHaveBeenCalledTimes(2);
  await first(asset);
  expect(parse).toHaveBeenCalledTimes(3);
});
