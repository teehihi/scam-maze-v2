import { buildStreet } from "../simulation/street";
import { expect, it, vi } from "vitest";
import * as T from "three";
import { buildSaigonDistricts } from "./saigonDistricts";
import { WorldStreamer, type StreamChunk } from "./WorldStreamer";
import { courierApronClear, SAIGON_STREET_PEOPLE } from "./saigonStreetPeople";
import { CURB_HEIGHT } from "../simulation/boarding";

it("registers approved near-streamed people beside actual playable routes, and never unsets the story cast", () => {
  const noop = () => undefined;
  const canvas = new Proxy({}, { get: (_target, key) => {
    if (key === "measureText") return () => ({ width: 0 });
    if (key === "createRadialGradient" || key === "createLinearGradient") return () => ({ addColorStop: noop });
    if (key === "createImageData") return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (key === "getImageData") return (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) });
    return noop;
  }, set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(canvas as never);
  vi.spyOn(T.FileLoader.prototype, "load").mockImplementation(function (this: T.FileLoader) { return this; });
  const streamer = new WorldStreamer();
  const chunks: StreamChunk[] = [];
  vi.spyOn(streamer, "register").mockImplementation(chunk => {chunks.push(chunk);});
  const scene = new T.Scene();
  const street = buildStreet(scene, true, undefined, noop, undefined,{thdLink:true,lttSouthSetback:true,missionHouses:true});
  const district = buildSaigonDistricts(scene, streamer, true, undefined, undefined, undefined,
    { cityExpansion: true, useApprovedSaigonMap:true, horizon: false, deferOptionalLife: true });
  try {
    const people = chunks.filter(chunk=>chunk.id.startsWith("saigon-street-person-chunk:"));
    expect(courierApronClear(SAIGON_STREET_PEOPLE[0].pads[0],district.solids)).toBe(true);
    expect(people.map(chunk => chunk.id.split(":")[1])).toEqual(SAIGON_STREET_PEOPLE.map(p=>p.key));
    for(const chunk of people) {
      expect(chunk.near.children).toHaveLength(0);
      expect(chunk.near.visible).toBe(false);
      expect(chunk.nearDist).toBeLessThanOrEqual(32);
      expect(chunk.hydrate).toBeTypeOf("function");
      // The actual sidewalk/floor mesh exists at each spot; .24m upper bound
      // ignores roofs and checks the layer on which the real character stands.
      scene.updateMatrixWorld(true);
      const down = new T.Raycaster(new T.Vector3(chunk.cx,.24,chunk.cz), new T.Vector3(0,-1,0), 0,.13);
      const [floor] = down.intersectObject(scene,true);
      const person = SAIGON_STREET_PEOPLE.find(p => chunk.id.endsWith(p.key))!;
      const intendedHeight = CURB_HEIGHT + ("sheltered" in person ? .011 : .004);
      expect(floor,chunk.id).toBeDefined();
      expect(Math.abs(floor.point.y-intendedHeight),chunk.id).toBeLessThan(.005);
      if (person.model === "hy3d-courier") {
        for (const offset of [.35,.70,1.05,1.40]) {
          down.ray.origin.z=chunk.cz-offset;
          const [apron] = down.intersectObject(scene,true);
          expect(Math.abs(apron.point.y-intendedHeight)).toBeLessThan(.005);
        }
      }
    }
    expect(district.choLon.cobaStall.x).toBeCloseTo(-19.45);
    expect(district.choLon.cobaStall).toMatchObject({ z:-130, yaw:-Math.PI/2 });
    expect(district.choLon.busStops.map(stop=>stop.z)).toEqual([-126.5,9.4]);
  } finally {
    district.dispose(); street.dispose(); streamer.dispose(); vi.restoreAllMocks();
  }
}, 20_000);
