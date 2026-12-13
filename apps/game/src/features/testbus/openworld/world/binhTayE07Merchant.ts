import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { attachHumanGroundShadow } from "../simulation/humanGroundShadow";
import { disposeScene } from "../simulation/scene-kit";
import { indoorStallAt, type IndoorStall } from "./binhTayIndoorStalls";
import { E07_MERCHANT_ID, indoorMerchantActivity, e07WorkPosition } from "./binhTayE07Schedule";
import { mountCounterTask, mountPackPose } from "./binhTayMerchantTasks";
import { stallPackUp } from "./binhTayStallPackUp";
import type { MerchantArt } from "./binhTayMerchantRoster";

export async function mountBinhTayIndoorMerchant(parent: T.Group, stall: IndoorStall, art: MerchantArt, floor: number, signal: AbortSignal) {
  if (signal.aborted || stall.merchantId === null) return;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene, animations } = await loader.loadAsync(
    `${import.meta.env.BASE_URL}assets/saigon/binh-tay/merchants/${art.model}`,
  );
  const idle = T.AnimationClip.findByName(animations, art.idle);
  const work = T.AnimationClip.findByName(animations, art.stock);
  const bounds = new T.Box3().setFromObject(scene, true);
  let skin: T.SkinnedMesh | undefined;
  scene.traverse(object => {
    if (object instanceof T.SkinnedMesh) skin = object;
    if (object instanceof T.Mesh) {
      object.castShadow = false; // Do not dirty the cached district shadow map every pose.
      object.receiveShadow = true;
    }
  });
  if (signal.aborted || !idle || !work || !skin || bounds.isEmpty() || !Number.isFinite(bounds.min.y)) {
    disposeScene(scene);
    if (!signal.aborted) throw new Error(`Missing geometry, rig or work clips for Bình Tây merchant ${stall.id}`);
    return;
  }
  const actor = new T.Group();
  actor.name = `BinhTay-indoor-seller-${stall.id}`;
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

  const task = mountCounterTask(actor, skin, stall, bounds.max.y - bounds.min.y);
  const packPose = mountPackPose(actor,skin);
  actor.userData.job = task?.job;
  const mixer = new T.AnimationMixer(scene);
  const actions = { idle: mixer.clipAction(idle), stock: mixer.clipAction(work) };
  let active: T.AnimationAction | undefined;
  let lastStep = -1;
  const stepSeconds = 1 / 20;
  const offset = stall.id === E07_MERCHANT_ID ? 0 : (stall.id.charCodeAt(0) * 5 + Number(stall.id.slice(1)) * 7) % 29;
  return (hour: number, time: number, px: number, pz: number, secondsPerHour?: number) => {
    const near = (px-stall.x)**2 + (pz-stall.z)**2 < 22**2;
    const pack = near && parent.visible ? stallPackUp(stall,hour,secondsPerHour).pose : null;
    const activity = pack ? "idle" : parent.visible ? indoorMerchantActivity(stall, hour, time, px, pz, offset) : null;
    actor.visible = activity !== null;
    if (!activity) {
      if (active) mixer.stopAllAction();
      active = undefined;
      lastStep = -1;
      return;
    }
    if (pack) {
      actor.position.set(stall.x+stall.facing*pack.u,floor,stall.z+pack.v);
      actor.rotation.y=stall.facing*(Math.PI/2-pack.yaw);
    } else {
      actor.position.set(pos.x,floor,pos.z);
      actor.rotation.y=stall.facing*Math.PI/2;
    }
    actor.userData.activity = pack ? (pack.grip>.3 ? "pull-cart" : pack.shut>.3 ? "lower-shutter" : "close-shop") : activity;
    actor.userData.phase = indoorStallAt(stall, hour).phase;
    const next = actions[activity];
    const step = Math.floor(time / stepSeconds);
    const changed = active !== next;
    if (changed) {
      next.reset().setEffectiveWeight(1).play();
      if (active) next.crossFadeFrom(active, .24, false);
      active = next;
    }
    if (changed || step !== lastStep) {
      const dt = lastStep < 0 ? 0 : Math.max(0, Math.min((step - lastStep) * stepSeconds, .10));
      mixer.update(dt);
      if(pack) {
        if(task)task.prop.visible=false;
        packPose(pack.gait,pack.walking??false,pack.grip,pack.shut,pack.stride);
      } else {
        task?.apply(next.time / next.getClip().duration, activity === "stock",
          (px - stall.x)**2 + (pz - stall.z)**2 < 13.5**2, next.getEffectiveWeight());
      }
    }
    lastStep = step;
  };
}
