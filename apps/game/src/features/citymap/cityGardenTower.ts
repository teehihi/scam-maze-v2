import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { disposeScene } from "../testbus/openworld/simulation/scene-kit";
import type { CityGardenSlot } from "./cityGardenPlan";
import type { StageCityAsset } from "./cityAssetReveal";

const LOAD_DISTANCE = 120;
const HIDE_DISTANCE = 165;

export function fitCityGardenShaft(model: THREE.Object3D, slot: CityGardenSlot) {
  const bounds = new THREE.Box3().setFromObject(model, true);
  const size = bounds.getSize(new THREE.Vector3());
  if (![size.x, size.y, size.z].every(n => n > 0 && Number.isFinite(n))) return;
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = .997 * Math.min(slot.width / size.x, slot.depth / size.z);
  const pivot = new THREE.Group();
  pivot.name = `city-garden:${slot.id}`;
  pivot.position.set(slot.x, slot.baseY, slot.z);
  pivot.scale.set(scale, (slot.topY - slot.baseY) / size.y, scale);
  model.position.sub(center.setY(bounds.min.y));
  model.traverse(node => { if (node instanceof THREE.Mesh) node.receiveShadow = true; });
  pivot.add(model);
  return pivot;
}

export function mountCityGardenTowers(root: THREE.Group, slots: readonly CityGardenSlot[],
  legacyGroups: ReadonlyMap<string, THREE.Group>, stage: StageCityAsset,
  read: () => Promise<THREE.Object3D> = () =>
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(`${import.meta.env.BASE_URL}assets/saigon/buildings/city-garden.glb`)
      .then(gltf => gltf.scene)) {
  const entries = slots.flatMap(slot => {
    const legacy = legacyGroups.get(slot.id);
    return legacy?.children.length ? [{ slot, legacy, distance: Infinity, shaft: undefined as THREE.Group | undefined }] : [];
  });
  let stopped = false, requested = false;
  let shared: THREE.Object3D | undefined;
  const present = () => {
    for (const entry of entries) {
      if (!entry.shaft) continue;
      entry.shaft.visible = entry.distance <= HIDE_DISTANCE;
      entry.legacy.visible = !entry.shaft.visible;
    }
  };
  const nearest = () => Math.min(...entries.map(e => e.distance));

  return {
    update(x: number, z: number) {
      if (stopped) return;
      for (const entry of entries) {
        const { x: cx, z: cz, width, depth } = entry.slot;
        entry.distance = Math.hypot(Math.max(Math.abs(x - cx) - width / 2, 0),
          Math.max(Math.abs(z - cz) - depth / 2, 0));
      }
      present();
      if (requested || nearest() > LOAD_DISTANCE) return;
      requested = true;
      void read().then(model => {
        if (stopped) { disposeScene(model); return; }
        const fits = entries.map(entry => fitCityGardenShaft(model.clone(true), entry.slot));
        const preview = fits.find(Boolean);
        if (!preview) { disposeScene(model); return; }
        // Clones share geometry and maps; stage and dispose the shared resources only once.
        stage(preview, () => {
          if (stopped) { disposeScene(model); return; }
          shared = model;
          entries.forEach((entry, i) => {
            const shaft = fits[i];
            if (shaft) { entry.shaft = shaft; root.add(shaft); }
          });
          present();
        }, () => disposeScene(model), () => nearest() < 90);
      }).catch((err: unknown) => console.warn("[city garden] keeping legacy shafts", err));
    },
    stop() {
      stopped = true;
      for (const entry of entries) {
        entry.legacy.visible = true;
        if (entry.shaft) root.remove(entry.shaft);
      }
      if (shared) { disposeScene(shared); shared = undefined; }
    },
  };
}
