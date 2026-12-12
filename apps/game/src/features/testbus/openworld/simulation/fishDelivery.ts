import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { closestHand, wetStallWorker, type DeliveryPose } from "../world/binhTayFishWorker";
import { CURB_HEIGHT } from "./boarding";
import { BOX_HEIGHT, catchBox, coolerStack, deliverySlip, dressWetFloor } from "./fishDeliveryProps";
import { streetClips, type StreetClips } from "./streetClips";
import { attachHumanGroundShadow } from "./humanGroundShadow";
import type { HumanPresenceSystem } from "./humanPresence";
import { upgradeHumanMaterials } from "./humanRealism";
import { disposeScene } from "./scene-kit";

// North end of the working hall. Local +Z points from the trolley toward the
// existing striped seller. Keep the east aisle clear for Alex and Auntie Ba.
const stall = new T.Vector3(-47.50, CURB_HEIGHT + .011, -147);
const platform = .212; // top of the wooden deck of market-platform-trolley.glb
const reach = .43;
const step = .26;
const { smoothstep, damp } = T.MathUtils;
const firstLine = "fish_vendor.01";
const deliveryPrefix = "m02.s02.";

export function liftPose(t: number) {
  const lifted = smoothstep(t, .08, .85);
  const turning = smoothstep(t, .65, 2.35);
  const lower = smoothstep(t, 2.37, 3.26);
  const release = smoothstep(t, 3.27, 3.96);
  const yaw = Math.PI * (1 - turning);
  const z = -step * (1 - smoothstep(t, 1.44, 2.42));
  const base = BOX_HEIGHT * 2 + platform * (1 - lower) + .143 * lifted * (1 - lower);
  return {
    yaw, z, release, base,
    xBox: Math.sin(yaw) * reach,
    zBox: z + Math.cos(yaw) * reach,
    lean: .50 - .26 * lifted + .55 * lower - .75 * release,
    stride: smoothstep(t, .58, .88) * (1 - smoothstep(t, 2.05, 2.46)),
  };
}

export const FISH_PORTER_MODEL = "saigon/binh-tay/fixtures/fish-porter.optimized.glb";
const FISH_PORTER_BONES = ["spine_02", "head", "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r"] as const;

function bindPorter(actor: T.Group, body: T.Group, clips: StreetClips, crate: T.Object3D) {
  const {idle:idleClip,walk:walkClip}=clips;
  const bounds = new T.Box3().setFromObject(body, true);
  if (bounds.isEmpty() || !idleClip || !walkClip || !FISH_PORTER_BONES.every(name => body.getObjectByName(name) instanceof T.Bone)) {
    disposeScene(body);
    throw new Error("Missing skinned delivery rig or clips");
  }
  const scale = 1.72 / (bounds.max.y - bounds.min.y);
  body.scale.multiplyScalar(scale);
  body.position.set(0, -bounds.min.y * scale, 0);
  upgradeHumanMaterials(body);
  actor.add(body);
  attachHumanGroundShadow(actor, { sheltered: true });
  const mixer = new T.AnimationMixer(body);
  const idle = mixer.clipAction(idleClip).play();
  const walk = mixer.clipAction(walkClip).play();
  const joint = (name: string) => body.getObjectByName(name) as T.Bone;
  const spine = joint("spine_02"), head = joint("head");
  const hand = (side: "l" | "r") => closestHand({
    upper: joint("upperarm_" + side), fore: joint("lowerarm_" + side), hand: joint("hand_" + side),
  });
  const left = hand("l"), right = hand("r");
  const grip = new T.Vector3(), free = new T.Vector3();
  const spineRest = spine.quaternion.clone(), headRest = head.quaternion.clone();
  let speak = 0, check = 0, returnToWork = 0;
  return {
    update(dt: number, time: number, pose: ReturnType<typeof liftPose>, line: string, finished: boolean) {
      speak = damp(speak, Number(line === "delivery.01"), 5, dt);
      check = damp(check, Number(line === "fish_vendor.05"), 3, dt);
      returnToWork = damp(returnToWork, Number(finished), 1.5, dt);
      const { release, stride } = pose;
      actor.position.z = pose.z;
      actor.rotation.y = pose.yaw + release * (.22 + returnToWork * 2.86);
      const stepping = Math.max(stride, Math.sin(returnToWork * Math.PI));
      idle.setEffectiveWeight(1 - stepping * .58);
      walk.setEffectiveWeight(stepping * .58);
      mixer.update(dt);
      spine.quaternion.copy(spineRest);
      spine.rotateX(pose.lean + .015 * Math.sin(time * 2));
      head.quaternion.copy(headRest);
      head.rotateX(.12 - .45 * pose.lean + check * .33 + .064 * speak * Math.sin(time * 7));
      head.rotateY(.28 * release * (1 - speak) * (1 - returnToWork));

      for (const side of [-1, 1]) {
        const point = side === -1 ? speak : check * .52;
        crate.localToWorld(grip.set(.305 * side, .173, -.038));
        actor.localToWorld(free.set(
          side * (.31 - .17 * point),
          .88 + .31 * point + .017 * Math.cos(time * 2),
          .075 + .30 * point,
        ));
        const solve = side === 1 ? left : right;
        solve(grip.lerp(free, release), -side, actor.rotation.y);
      }
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(body);
      body.traverse(o => { if (o instanceof T.SkinnedMesh) o.skeleton.dispose(); });
    },
  };
}

// The weigher's bind hand points along +Y. Place the supporting palm
// below the clipboard with the fingers running along it, not through it.
const slipGrip = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2);
export function setFishSlipGrip(board: T.Object3D, wrist: T.Vector3, orientation: T.Quaternion) {
  board.localToWorld(wrist.set(.09, -.033, -.094));
  board.getWorldQuaternion(orientation).multiply(slipGrip);
}

/** Authored tick, in clipboard coordinates. Keep the tip on the ink layer
 * (2 mm above the paper) and follow the short return stroke, not a straight
 * pass offset to the right. The transfer flag still comes from the VO line. */
export function deliveryTickPoint(out: T.Vector3, seconds: number) {
  const a = smoothstep(seconds, .91, 1.12);
  const b = smoothstep(seconds, 1.12, 1.24);
  return out.set(-.075 + .018 * a + .008 * b, .013, -.055 - .017 * a + .008 * b);
}

/** The tracked hand point is near the top of a 135 mm pen. During contact,
 * seat the nib on the page instead of subtracting a fixed 85 mm from the
 * fingers. On approach/lift let it come free, never stretch the prop. */
export function seatDeliveryNib(pen: T.Object3D, axis: T.Vector3, grip: T.Vector3,
  target: T.Vector3, writing: number, scratch: T.Vector3) {
  const aligned = smoothstep(writing, .58, 1);
  let length = .085;
  if (aligned > 0) {
    scratch.copy(grip).sub(target);
    const reach = scratch.length();
    axis.lerp(scratch.normalize(), aligned).normalize();
    length += (Math.min(.13, reach) - length) * smoothstep(writing, .78, 1);
  }
  pen.quaternion.setFromUnitVectors(penUpAxis, axis);
  pen.position.copy(grip).addScaledVector(axis, -length);
}
const penUpAxis = new T.Vector3(0, 1, 0);

function directSeller(group: T.Group, slip: ReturnType<typeof deliverySlip>, presence?: HumanPresenceSystem) {
  const { board, pen, mark } = slip;
  board.visible = pen.visible = false;
  group.add(board, pen);
  const cue: DeliveryPose = {
    yaw: -.93, lean: .6, pitch: .2, glance: 0,
    left: new T.Vector3(), right: new T.Vector3(), leftGrip: new T.Quaternion(),
  };
  let worker: ReturnType<typeof wetStallWorker>;
  let removeBody: (() => void) | undefined;
  let inspecting = 0, writing = 0, pointing = 0;
  const spot = new T.Vector3(), target = new T.Vector3(), wrist = new T.Vector3(), detour = new T.Vector3();
  const penAxis = new T.Vector3(), penGrip = new T.Vector3();
  const penIdle = new T.Euler(0, 0, 0, "YXZ");
  const cleanup = () => {
    if (worker?.delivery === cue) delete worker.delivery;
    removeBody?.();
    worker = undefined;
    removeBody = undefined;
  };
  return {
    update(dt: number, time: number, line: string, elapsed: number, done: boolean) {
      const rig = wetStallWorker(group);
      if (worker !== rig) {
        cleanup();
        worker = rig;
        if (rig) removeBody = presence?.register({
          id: "market_fish_vendor", object: rig.holder, radius: .30, canSidestep: false,
          label: { en: "Fish vendor", vi: "Bà bán cá" }, isConversing: () => true,
        });
      }
      if (!worker || !line || done || !worker.holder.parent?.visible) {
        board.visible = pen.visible = false;
        if (worker?.delivery === cue) delete worker.delivery;
        return;
      }
      worker.delivery = cue;
      worker.holder.getWorldPosition(spot);
      const checking = line === "alex.02" || line === "fish_vendor.05";
      const record = line === "fish_vendor.06";
      const givingDirections = line === firstLine;
      const speaking = line.startsWith("fish_vendor.");
      if ((record && elapsed > 1.25) || ["alex.03", "fish_vendor.07", "coba.03", "alex.04", "coba.04"].includes(line)) {
        mark.visible = true;
      }
      const facingBox = givingDirections || checking || record || line === "delivery.01";
      // The actor turns through the open north side, never through the scale.
      cue.yaw = damp(cue.yaw, facingBox ? -3.57 : -4.97, 3.7, dt);
      inspecting = damp(inspecting, Number(checking), 4, dt);
      writing = T.MathUtils.clamp(writing + dt * (record && elapsed < 1.75 ? 1.25 : -1.25), 0, 1);
      pointing = damp(pointing, Number(givingDirections), 4, dt);
      cue.lean = .06 + .40 * inspecting + .14 * writing + .016 * Math.cos(time * 2.4);
      cue.pitch = .09 + .17 * inspecting + .34 * writing + (speaking ? .046 * Math.sin(time * 6) : 0);
      cue.glance = .07 * Math.sin(time * 1.4) - .18 * pointing;
      const c = Math.cos(cue.yaw), s = Math.sin(cue.yaw);
      const local = (out: T.Vector3, x: number, y: number, z: number) =>
        out.set(spot.x + c * x + s * z, spot.y + y, spot.z - s * x + c * z);
      board.visible = pen.visible = worker.holder.visible;
      local(target, .115, 1.006 + .084 * writing - .034 * inspecting + .008 * Math.sin(time * 2), .30);
      board.position.copy(group.worldToLocal(target));
      board.rotation.set(-.32 - .12 * writing, cue.yaw, 0, "YXZ");
      setFishSlipGrip(board, cue.left, cue.leftGrip);

      // With the pen still in her right hand she indicates the landing spot,
      // counts across the three fish, then ticks the deferred-transfer row.
      local(cue.right, -.185, 1.003 + .03 * Math.cos(time * 3), .245);
      cue.right.lerp(local(target, -.166, 1.125, .395), pointing);
      const count = Math.sin(time * 2.25);
      target.copy(stall);
      target.x += .15 * count;
      target.y += .918 + .030 * Math.cos(time * 4.5);
      target.z += reach + .072;
      cue.right.lerp(target, inspecting);
      if (writing > 0) {
        // Go around the left edge before lifting the pen over the page.
        // Reverse the same path when she lowers the writing hand.
        board.worldToLocal(wrist.copy(cue.right));
        const stroke = smoothstep(elapsed, .91, 1.24);
        detour.set(Math.min(wrist.x, -.29), wrist.y, wrist.z);
        if (writing <= .28) wrist.lerp(detour, smoothstep(writing, 0, .28));
        else if (writing <= .58) {
          wrist.copy(detour).lerp(target.set(detour.x, .13, -.064), smoothstep(writing, .28, .58));
        } else {
          wrist.set(detour.x, .13, -.064).lerp(
            target.set(-.119 + .025 * stroke, .076, -.064 + .008 * Math.sin(time * 11)),
            smoothstep(writing, .58, 1),
          );
        }
        board.localToWorld(cue.right.copy(wrist));
      }
      // Apply props and hands in the same frame, not on the 20 Hz ambient clock.
      worker.applyDelivery?.(cue);
      // The pen should move with the fingers, not the IK target at her wrist.
      worker.right.hand.localToWorld(penGrip.set(.014, .067, -.018));
      group.worldToLocal(penGrip);
      penAxis.copy(penUpAxis).applyEuler(penIdle.set(-.79, cue.yaw, .76));
      if (writing > .58) {
        board.localToWorld(deliveryTickPoint(target, elapsed));
        group.worldToLocal(target);
      }
      seatDeliveryNib(pen, penAxis, penGrip, target, writing, wrist);
    },
    visible: () => !!worker?.holder.visible && !!worker.holder.parent?.visible,
    dispose: cleanup,
  };
}

/** This is scoped to the walk and the delivery. Closing and reopening the UI
 * keeps the crate where it was. Loading a later line starts with it delivered. */
export function createFishDelivery(parent: T.Object3D, presence?: HumanPresenceSystem) {
  const group = new T.Group();
  group.name = "BinhTay-fish-delivery";
  group.position.copy(stall);
  parent.add(group);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const crate = catchBox(), boxes = coolerStack(), actor = new T.Group();
  actor.name = "FishDelivery-porter";
  actor.visible = crate.visible = false;
  boxes.position.z = reach;
  group.add(crate, boxes, actor);
  dressWetFloor(group);
  const seller = directSeller(group, deliverySlip(), presence);
  const removals: (() => void)[] = [];
  const register = (object: T.Object3D, radius: number) => {
    if (!presence) return;
    removals.push(presence.register({
      id: "market_delivery_" + removals.length, object, radius, canSidestep: false,
      label: { en: "Delivery worker", vi: "Người giao hàng" }, isConversing: () => true,
    }));
  };
  register(boxes, .32);

  let disposed = false, cartReady = false, porter: ReturnType<typeof bindPorter> | undefined;
  const root = import.meta.env.BASE_URL + "assets/";
  void loader.loadAsync(root + FISH_PORTER_MODEL).then(async ({ scene, animations }) => {
    if (disposed) return disposeScene(scene);
    const clips = await streetClips(FISH_PORTER_MODEL, scene, animations);
    if (disposed) return disposeScene(scene);
    porter = bindPorter(actor, scene, clips, crate);
    register(actor, .32);
  }).catch(err => console.warn("Fish delivery worker unavailable", err));
  void loader.loadAsync(root + "saigon/binh-tay/fixtures/market-platform-trolley.glb").then(({ scene }) => {
    if (disposed) return disposeScene(scene);
    scene.position.z = -.87;
    const stock = coolerStack();
    stock.position.set(0, platform, -step - reach);
    group.add(scene, stock);
    cartReady = true;
    for (const x of [-.32, .32]) {
      const bumper = new T.Object3D();
      bumper.position.set(x, 0, scene.position.z);
      group.add(bumper);
      register(bumper, .36);
    }
  }).catch(err => console.warn("Fish delivery trolley unavailable", err));

  let time = 0, lift = 0, line = "", elapsed = 0;
  return {
    update(dt: number, voiceId: string | null, finished: boolean, savedLine?: string | null) {
      if (disposed || dt <= 0) return;
      time += dt;
      const active = voiceId?.startsWith(deliveryPrefix) ? voiceId.slice(deliveryPrefix.length) : "";
      const restored = savedLine?.startsWith(deliveryPrefix) ? savedLine.slice(deliveryPrefix.length) : "";
      // Restore a later line even before opening the UI again. A late asset
      // cannot cause an already-delivered box to fly back to the trolley.
      if (!line && (active || restored) && (active || restored) !== firstLine) lift = 4;
      if (active && active !== line) {
        line = active;
        elapsed = 0;
      }
      if (active) elapsed += dt;
      const ready = cartReady && !!porter;
      if (lift === 0 && !ready && line && line !== firstLine) lift = 4;
      if (line && ready) lift = Math.min(4, lift + dt);
      crate.visible = cartReady || lift === 4;
      actor.visible = !!porter && (ready || lift === 4);
      const pose = liftPose(lift);
      crate.position.set(pose.xBox, pose.base, pose.zBox);
      crate.rotation.y = pose.yaw;
      if (actor.visible) porter?.update(dt, time, pose, active, finished);
      seller.update(dt, time, active, elapsed, finished);
    },
    getFocus(voiceId: string, out: T.Vector3) {
      if (disposed || !voiceId.startsWith(deliveryPrefix) || voiceId.startsWith("m02.s02.coba.")) return false;
      if (!seller.visible() && !actor.visible) return false;
      const wide = voiceId === "m02.s02.delivery.01" || voiceId === "m02.s02.fish_vendor.01";
      const offset = !seller.visible() ? 0 : actor.visible && wide ? .31 : .73;
      out.set(stall.x, stall.y + 1.125, stall.z + offset);
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      seller.dispose();
      for (const remove of removals) remove();
      porter?.dispose();
      group.removeFromParent();
      disposeScene(group);
    },
  };
}
