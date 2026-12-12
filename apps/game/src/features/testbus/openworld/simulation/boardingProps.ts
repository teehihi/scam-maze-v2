import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export type BoardingProp = "vehicles/motorbike.glb" | "bike-pcx.optimized.glb" |
  "bike-supercub.optimized.glb" | "table-set.optimized.glb";
export type LoadBoardingProp = (file: BoardingProp) => Promise<{ scene: T.Group }>;

// The courtyard and traffic are mounted together and share a disposal lifetime.
// Three's FileLoader already coalesces the HTTP request, but each GLTFLoader
// callback would parse the same file and decode its embedded bitmaps again.
// Share only in-flight work inside this world; no warm cache across retries.
export function createBoardingPropLoader(loadParkedBike?: (url: string) => Promise<{scene: T.Group}>): LoadBoardingProp {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const pending = new Map<BoardingProp, Promise<{ scene: T.Group }>>();
  return (file) => {
    if (file === "vehicles/motorbike.glb" && loadParkedBike) return loadParkedBike(`/assets/testbus/ow/models/${file}`);
    const active = pending.get(file);
    if (active) return active.then(({scene}) => ({scene: copyModel(scene)}));
    const request = loader.loadAsync(`/assets/testbus/ow/models/${file}`)
      .then(({scene}) => ({scene}))
      .finally(() => pending.delete(file));
    pending.set(file, request);
    return request;
  };
}

// These are rigid props. Share immutable geometry/textures, never transforms
// or material state: a moving bike's brake lamps must not affect parked ones.
export function copyModel(source: T.Group): T.Group {
  const model = source.clone(true);
  const materials = new Map<T.Material, T.Material>();
  const copy = (material: T.Material) => {
    let clone = materials.get(material);
    if (!clone) {
      clone = material.clone();
      materials.set(material, clone);
    }
    return clone;
  };
  model.traverse(node => {
    if (node instanceof T.Mesh) node.material = Array.isArray(node.material)
      ? node.material.map(copy) : copy(node.material);
  });
  return model;
}
