// @vitest-environment node
import * as T from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { afterEach, expect, it, vi } from "vitest";
import { createStreetFleet } from "./streetFleet";

afterEach(() => vi.restoreAllMocks());

function fixture() {
  const scene = new T.Group();
  scene.add(new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({map: new T.Texture()})));
  return {scene} as GLTF;
}

it("does not block a parked model behind moving traffic or start traffic before entry", async () => {
  const parse = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(async () => fixture());
  const fleet = createStreetFleet();
  const taxi = fleet.load("taxi"), bike = fleet.load("bike");
  expect(parse).not.toHaveBeenCalled();
  await Promise.all([fleet.load("suv", true), fleet.load("bike", true), bike]);
  expect(parse.mock.calls.map(([url]) => url)).toEqual(["suv", "bike"]);
  fleet.start();
  fleet.start();
  await taxi;
  expect(parse.mock.calls.map(([url]) => url)).toEqual(["suv", "bike", "taxi"]);
});

it("decodes serially and shares templates across layers without sharing transforms or lamp state", async () => {
  let active = 0, peak = 0;
  const parse = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(async () => {
    peak = Math.max(peak, ++active);
    await Promise.resolve();
    active--;
    return fixture();
  });
  const fleet = createStreetFleet();
  fleet.start();
  const [native, expanded] = await Promise.all([fleet.load("taxi"), fleet.load("taxi"), fleet.load("van"), fleet.load("rider")]);
  const city = await fleet.load("taxi");
  expect(peak).toBe(1);
  expect(parse).toHaveBeenCalledTimes(3);
  const cars = [native, expanded, city].map(({scene}) => scene.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>);
  cars[0].position.z = 5;
  cars[1].material.emissive.setHex(0xff0000);
  expect(cars[2].position.z).toBe(0);
  expect(cars[2].material.emissive.getHex()).toBe(0);
  expect(new Set(cars.map(m => m.geometry)).size).toBe(1);
  expect(new Set(cars.map(m => m.material.map)).size).toBe(1);
});

it("does not poison retries or attach to another world after disposal", async () => {
  const parse = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockRejectedValueOnce(new Error("offline"))
    .mockImplementation(async () => fixture());
  const fleet = createStreetFleet(), next = createStreetFleet();
  await expect(fleet.load("suv", true)).rejects.toThrow("offline");
  await fleet.load("suv", true);
  const parked = fleet.load("bike", true), taxi = fleet.load("taxi");
  fleet.dispose();
  fleet.start();
  for (const pending of [parked, taxi, fleet.load("van")]) await expect(pending).rejects.toMatchObject({name:"AbortError"});
  await next.load("suv", true);
  expect(parse.mock.calls.map(([url]) => url)).toEqual(["suv", "suv", "bike", "suv"]);
});

it("only uses the local texture plugin for low-tier fleets", async () => {
  const register = vi.spyOn(GLTFLoader.prototype, "register");
  const {fleetTextureLOD, fleetJpegBounds} = await import("./streetFleetTexture");
  createStreetFleet();
  expect(register).not.toHaveBeenCalledWith(fleetTextureLOD);
  createStreetFleet(true);
  expect(register).toHaveBeenCalledWith(fleetTextureLOD);
  const jpeg = (w: number, h: number, sof = 0xc0) =>
    new Uint8Array([255,216,255,224,0,4,12,13,255,sof,0,8,8,h>>8,h,w>>8,w,1]);
  expect(fleetJpegBounds(jpeg(1024,512))).toEqual({resizeWidth:512});
  expect(fleetJpegBounds(jpeg(1024,2048,0xc2))).toEqual({resizeHeight:512});
  expect(fleetJpegBounds(jpeg(512,512))).toBeUndefined();
  expect(fleetJpegBounds(jpeg(1024,512).subarray(0,17))).toBeUndefined();
  expect(fleetJpegBounds(new Uint8Array(128))).toBeUndefined();
});
