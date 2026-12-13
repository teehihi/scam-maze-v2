import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { STREET_PROPS_GLB } from "../../../config/assetPaths";

/** One picker per consumer. Preserve aliases within a batch but never share a
 * mutable scene node, geometry, material or sampler across owners. Only the
 * decoded pixel sources stay shared; disposing a view is safe in Three.js. */
function picker(scene: T.Group) {
  const geometries = new Map<T.BufferGeometry, T.BufferGeometry>();
  const materials = new Map<T.Material, T.Material>();
  const views = new Map<T.Texture, T.Texture>();
  function copyMaterial(source: T.Material) {
    const hit = materials.get(source);
    if (hit) return hit;
    const material = source.clone();
    for (const [slot, value] of Object.entries(source)) {
      if (!(value instanceof T.Texture)) continue;
      const view = views.get(value) ?? value.clone();
      views.set(value, view);
      Reflect.set(material, slot, view);
    }
    materials.set(source, material);
    return material;
  }
  return (name: string) => {
    // This file contains only rigid props. Do not clone or upload unused nodes.
    const model = scene.getObjectByName(name)?.clone(true);
    model?.traverse((mesh) => {
      if (!(mesh instanceof T.Mesh)) return;
      const source = mesh.geometry;
      mesh.geometry = geometries.get(source) ?? source.clone();
      geometries.set(source, mesh.geometry);
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(copyMaterial) : copyMaterial(mesh.material);
    });
    return model;
  };
}

/** A warmup without a world (furniture preload) is bounded. The first
 * mounted street takes ownership, allowing a city that mounts much later
 * to share its parse. Drop the template when the last world releases it;
 * never close images or cancel work another consumer may still need. */
export function createStreetPropSource(load: () => Promise<T.Group>) {
  type Entry = { scene: Promise<T.Group>; users: number; expiry?: ReturnType<typeof setTimeout> };
  let current: Entry | undefined;
  function start(): Entry {
    const entry: Entry = { users: 0, scene: load().then((scene) => {
      if (current === entry && !entry.users) {
        entry.expiry = setTimeout(() => { if (current === entry) current = undefined; }, 20_000);
      }
      return scene;
    }, (error: unknown) => {
      if (current === entry) current = undefined;
      throw error;
    }) };
    return entry;
  }
  return async (owner?: AbortSignal) => {
    if (owner?.aborted) return () => undefined;
    const entry = current ??= start();
    if (owner) {
      if (entry.expiry !== undefined) clearTimeout(entry.expiry);
      entry.users++;
      owner.addEventListener("abort", () => {
        if (--entry.users === 0 && current === entry) current = undefined;
      }, { once: true });
    }
    const scene = await entry.scene;
    return owner?.aborted ? () => undefined : picker(scene);
  };
}

export const streetPropNodes = createStreetPropSource(async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return (await loader.loadAsync(STREET_PROPS_GLB)).scene;
});
