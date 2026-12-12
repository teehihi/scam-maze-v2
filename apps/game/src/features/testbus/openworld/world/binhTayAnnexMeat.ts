import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { disposeScene } from "../simulation/scene-kit";
import { browserFrameWork } from "../../../../game/world/streaming/frameWorkQueue";
import { MARKET_ASSETS } from "./binhTayMarket";

export type AnnexMeatBay = { x: number; z: number; y: number; depth: number; fallback: T.Group };

/** Place the owner's complete meat stall in the existing bench footprint.
 * The long source X axis runs along each bay and the front faces the aisle (west). */
export function installAnnexMeat(parent: T.Group, source: T.Group, bays: readonly AnnexMeatBay[]) {
  source.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(source);
  const size = bounds.getSize(new T.Vector3());
  if (bounds.isEmpty() || !size.toArray().every(v => Number.isFinite(v) && v > .05) || !bays.length) return false;
  const center = bounds.getCenter(new T.Vector3());
  const models = new T.Group();
  models.name = "BinhTay-annex-HY3D-meat";
  for (const [index, bay] of bays.entries()) {
    const fit = new T.Group();
    fit.name = `BinhTay-annex-meat-model-${index + 1}`;
    fit.position.set(bay.x, bay.y, bay.z);
    fit.rotation.y = -Math.PI / 2;
    fit.scale.set((bay.depth - .08) / size.x, 1.84 / size.y, .88 / size.z);
    const model = source.clone(true);
    const centered = new T.Group();
    centered.position.set(-center.x, -bounds.min.y, -center.z);
    centered.add(model);
    fit.add(centered);
    models.add(fit);
  }
  parent.add(models);
  for (const bay of bays) bay.fallback.visible = false;
  return true;
}

export async function mountAnnexMeat(parent: T.Group, bays: readonly AnnexMeatBay[], signal: AbortSignal) {
  if (!bays.length || signal.aborted) return;
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${MARKET_ASSETS}meat.glb`);
  if (signal.aborted) {
    disposeScene(scene);
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const cancel = browserFrameWork.enqueue("hydrate", () => {
      signal.removeEventListener("abort", abort);
      if (installAnnexMeat(parent, scene, bays)) resolve();
      else {
        disposeScene(scene);
        reject(new Error("Bình Tây meat stall GLB has invalid geometry"));
      }
    }, true);
    function abort() {
      cancel();
      disposeScene(scene);
      resolve();
    }
    signal.addEventListener("abort", abort, { once: true });
  });
}
