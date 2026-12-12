import { Group, Mesh, BoxGeometry, MeshStandardMaterial } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { afterEach, expect, it, vi } from "vitest";
import { placeStreetProps } from "./streetPropsGlb";

afterEach(() => { vi.restoreAllMocks(); });
const locker = { node:"Prop_BatterySwap", x:5, y:.16, z:-2, yaw:.8 } as const;
function parsed() {
  const scene = new Group();
  const model = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
  model.name = locker.node;
  scene.add(model);
  return { scene } as GLTF;
}

it("discards async inserts into a torn-down map and does not poison a rapid remount", async () => {
  let finish!: (data: GLTF) => void;
  const loader = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockResolvedValue(parsed())
    .mockImplementationOnce(() => new Promise<GLTF>(resolve => { finish = resolve; }));
  const old = new Group(), next = new Group();
  const prior = new AbortController(), current = new AbortController();
  const onStale = vi.fn();
  const first = placeStreetProps(old, [locker], onStale, prior.signal);
  prior.abort();
  await placeStreetProps(next, [locker], undefined, current.signal);
  finish(parsed());
  await first;
  expect(old.children).toHaveLength(0);
  expect(onStale).not.toHaveBeenCalled();
  expect(next.children[0].position.toArray()).toEqual([locker.x, locker.y, locker.z]);
  const later = new AbortController();
  await placeStreetProps(new Group(), [locker], undefined, later.signal);
  expect(loader).toHaveBeenCalledTimes(2);
  current.abort();
  later.abort();
  const finalOwner = new AbortController();
  await placeStreetProps(new Group(), [locker], undefined, finalOwner.signal);
  expect(loader).toHaveBeenCalledTimes(3);
  finalOwner.abort();
});

it("never adds later lockers if an insertion callback tears down the layer", async () => {
  vi.spyOn(GLTFLoader.prototype, "loadAsync").mockResolvedValue(parsed());
  const map = new Group();
  const owner = new AbortController();
  await placeStreetProps(map, [locker, locker], () => owner.abort(), owner.signal);
  expect(map.children).toHaveLength(1);
});
