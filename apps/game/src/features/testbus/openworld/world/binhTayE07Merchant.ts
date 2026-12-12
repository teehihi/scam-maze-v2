import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { attachHumanGroundShadow } from "../simulation/humanGroundShadow";
import { disposeScene } from "../simulation/scene-kit";
import { indoorStallAt, type IndoorStall } from "./binhTayIndoorStalls";
import { E07_MERCHANT_ID, e07Activity, e07WorkPosition } from "./binhTayE07Schedule";

export async function mountE07Merchant(parent: T.Group, stall: IndoorStall, floor: number, signal: AbortSignal) {
  if (signal.aborted || stall.id !== E07_MERCHANT_ID || stall.merchantId === null) return;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene, animations } = await loader.loadAsync(
    `${import.meta.env.BASE_URL}assets/saigon/binh-tay/merchants/e07-banh-mut.glb`,
  );
  const idle = T.AnimationClip.findByName(animations, "E07Idle");
  const work = T.AnimationClip.findByName(animations, "E07CheckStock");
  const bounds = new T.Box3().setFromObject(scene, true);
  let skinned = false;
  scene.traverse(object => {
    if (object instanceof T.SkinnedMesh) skinned = true;
    if (object instanceof T.Mesh) {
      object.castShadow = false; // Do not dirty the cached district shadow map every pose.
      object.receiveShadow = true;
    }
  });
  if (signal.aborted || !idle || !work || !skinned || bounds.isEmpty() || !Number.isFinite(bounds.min.y)) {
    disposeScene(scene);
    if (!signal.aborted) throw new Error("Missing geometry, rig or work clips for Bình Tây merchant E07");
    return;
  }
  const actor = new T.Group();
  actor.name = "BinhTay-indoor-seller-E07";
  actor.userData.merchantId = stall.merchantId;
  actor.userData.stallId = stall.id;
  const pos = e07WorkPosition(stall);
  actor.position.set(pos.x, floor, pos.z);
  // This asset faces +Z; rotate its front toward the customer aisle.
  actor.rotation.y = stall.facing * Math.PI / 2;
  scene.position.y -= bounds.min.y;
  actor.add(scene);
  attachHumanGroundShadow(actor, { sheltered: true, width: .62, length: .52 });
  actor.visible = false;
  parent.add(actor);

  const mixer = new T.AnimationMixer(scene);
  const actions = { idle: mixer.clipAction(idle), stock: mixer.clipAction(work) };
  let active: T.AnimationAction | undefined;
  let lastStep = -1;
  const stepSeconds = 1 / 20;
  return (hour: number, time: number, px: number, pz: number) => {
    const activity = parent.visible ? e07Activity(stall, hour, time, px, pz) : null;
    actor.visible = activity !== null;
    if (!activity) {
      if (active) mixer.stopAllAction();
      active = undefined;
      lastStep = -1;
      return;
    }
    actor.userData.activity = activity;
    actor.userData.phase = indoorStallAt(stall, hour).phase;
    const next = actions[activity];
    const step = Math.floor(time / stepSeconds);
    if (active !== next) {
      next.reset().setEffectiveWeight(1).play();
      if (active) next.crossFadeFrom(active, .24, false);
      active = next;
      if (lastStep === -1) mixer.update(0);
    }
    if (lastStep >= 0 && step > lastStep) mixer.update(Math.min((step - lastStep) * stepSeconds, .10));
    lastStep = step;
  };
}
