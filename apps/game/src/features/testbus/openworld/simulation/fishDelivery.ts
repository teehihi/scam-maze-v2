import { chapter1Names } from "../../../../game/narrative/chapter1/characterNames";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { closestHand, wetStallWorker, type DeliveryPose } from "../world/binhTayFishWorker";
import { createMarketFace, type MarketClip } from "./marketFace";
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
    lean: (.59 + (.915 - base) * 1.87) * (1 - release),
    stride: smoothstep(t, .58, .88) * (1 - smoothstep(t, 2.05, 2.46)),
  };
}

export const FISH_PORTER_MODEL = "saigon/binh-tay/fixtures/fish-porter.optimized.glb";
const FISH_PORTER_BONES = ["spine_01", "spine_02", "head", "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r"] as const;

export function bindPorter(actor: T.Group, body: T.Group, clips: StreetClips, crate: T.Object3D) {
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
  const face = createMarketFace(body, "delivery");
  const attention = new T.Vector3();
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
  const lumbar = joint("spine_01"), lumbarRest = lumbar.quaternion.clone();
  const palm = (side: number) => new T.Quaternion()
    .setFromEuler(new T.Euler(.60, -side * Math.PI / 2, 0));
  const grips = [
    { side: -1, solve: right, wrist: joint("hand_r"), orientation: palm(-1) },
    { side: 1, solve: left, wrist: joint("hand_l"), orientation: palm(1) },
  ];
  const parent = new T.Quaternion(), box = new T.Quaternion();
  // The scan faces +Z. Aim from the neck in the actor frame, then solve in
  // the animated parent's space so idle spine motion cannot steer the eyes.
  const direction = new T.Vector3(), neck = new T.Vector3();
  const aimed = new T.Quaternion(), angles = new T.Euler(0, 0, 0, "YXZ");
  let turn = 0, pitch = 0, engage = 0;
  let speak = 0, check = 0, returnToWork = 0;
  return {
    update(dt: number, time: number, pose: ReturnType<typeof liftPose>, line: string, finished: boolean, clock: MarketClip,
      player?: T.Vector3, ba?: T.Vector3, sellerEyes?: T.Vector3) {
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
      // Hinge at the waist before the chest. Bending only spine_02
      // put the dropped cooler ~20 cm past the right wrist's reach.
      const bend = pose.lean;
      lumbar.quaternion.copy(lumbarRest);
      lumbar.rotateX(bend);
      spine.rotateX(.20 * (1-release) + .235 * release + .015 * Math.sin(time * 2));
      head.quaternion.copy(headRest);
      spine.rotateZ(.14*(1-release)+.036*check-.052*speak);
      head.rotateX(.12 + .26 * release - .55 * bend + check * .21 - .05 * speak);
      head.rotateY(.28 * release * (1 - speak) * (1 - returnToWork));

      // Track the load through release. Only once his hands are clear does
      // he follow the interview, inspecting the catch during the stock check
      // and addressing the seller directly for the payment exchange.
      if (release < .94 || line === "fish_vendor.05" || finished) {
        crate.localToWorld(attention.set(0,.25,0));
      } else if (line.startsWith("alex.") && player) attention.copy(player);
      else if (line.startsWith("coba.") && ba) attention.copy(ba).y += 1.47;
      else if (sellerEyes) attention.copy(sellerEyes);
      else {
        attention.copy(actor.position).add(direction.set(-.02,1.44,.97));
        actor.parent?.localToWorld(attention);
      }

      engage = damp(engage, line && !finished && release >= .94 ? 1 : 0, 7, dt);
      if (engage > .001) {
        head.getWorldPosition(neck);
        actor.getWorldQuaternion(parent);
        direction.copy(attention).sub(neck).applyQuaternion(parent.invert());
        const { x, y, z } = direction;
        // Eyes lead the slower neck turn. Clamp to the front hemisphere even
        // if Alex steps behind him, and leave the last few degrees to the eyes.
        const yaw = Math.atan2(x, Math.max(.12,z));
        const tilt = Math.atan2(.09-y, Math.hypot(x,z));
        turn = damp(turn,T.MathUtils.clamp(.84*yaw,-.81,.81),6,dt);
        pitch = damp(pitch,T.MathUtils.clamp(.85*tilt,-.28,.63),6,dt);
        aimed.setFromEuler(angles.set(pitch,turn,0,"YXZ")).premultiply(parent.invert());
        aimed.premultiply(head.parent!.getWorldQuaternion(parent).invert());
        head.quaternion.slerp(aimed,engage);
      }
      face?.(dt,time,line ? deliveryPrefix+line : null,clock,attention);
      crate.getWorldQuaternion(box);
      for (const {side, wrist, solve, orientation} of grips) {
        const point = side === -1 ? speak : check * .52;
        // Keep the gloved palms on the outer edge of the foam rim;
        // the left glove moves in a few mm as that elbow extends.
        const width = side === 1 ? .344 - .018 * (.915 - pose.base) : .350;
        crate.localToWorld(grip.set(width * side, .274, -.167));
        actor.localToWorld(free.set(
          side * (.31 - .17 * point),
          .88 + .31 * point + .017 * Math.cos(time * 2),
          .075 + .30 * point,
        ));
        // Lift clear of the rim, then relax back beside the hips.
        const clear = Math.sin(release * Math.PI);
        grip.lerp(free, release);
        grip.x += side * .045 * clear;
        grip.y += .072 * clear;
        solve(grip, -side, actor.rotation.y);
        if (release < 1) {
          wrist.parent!.getWorldQuaternion(parent).invert().multiply(box).multiply(orientation);
          wrist.quaternion.slerp(parent, 1 - release);
        }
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
  board.localToWorld(wrist.set(.09, -.030, -.143));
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

// A streamed worker can outlive a delivery. Do not stack shader hooks if
// a replay or a fresh director borrows the same live rig.
const sellerFaces = new WeakMap<T.Group,ReturnType<typeof createMarketFace>>();
function fishSellerFace(holder: T.Group) {
  if (!sellerFaces.has(holder)) sellerFaces.set(holder,createMarketFace(holder,"fish_vendor"));
  return sellerFaces.get(holder);
}

export function directSeller(group: T.Group, slip: ReturnType<typeof deliverySlip>, presence?: HumanPresenceSystem) {
  const { board, pen, mark } = slip;
  board.visible = pen.visible = false;
  group.add(board, pen);
  const cue: DeliveryPose = {
    yaw: -.93, lean: .6, pitch: .2, glance: 0,
    left: new T.Vector3(), right: new T.Vector3(), leftGrip: new T.Quaternion(),
  };
  let worker: ReturnType<typeof wetStallWorker>;
  let removeBody: (() => void) | undefined;
  let face: ReturnType<typeof createMarketFace>;
  const attention = new T.Vector3();
  let inspecting = 0, writing = 0, pointing = 0, countTime = 0, turnSpeed = 0;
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
    update(dt: number, time: number, line: string, elapsed: number, done: boolean, clock: MarketClip = null, player?: T.Vector3, ba?: T.Vector3) {
      const rig = wetStallWorker(group);
      if (worker !== rig) {
        cleanup();
        worker = rig;
        face = rig && fishSellerFace(rig.holder);
        if (rig) removeBody = presence?.register({
          id: "market_fish_vendor", object: rig.holder, radius: .30, canSidestep: false,
          label: chapter1Names.fishVendor, isConversing: () => true,
        });
      }
      if (!worker || !line || done || !worker.holder.parent?.visible) {
        board.visible = pen.visible = false;
        if (worker?.delivery === cue) delete worker.delivery;
        if (worker?.holder.visible) face?.(dt,time,null,null);
        return;
      }
      worker.delivery = cue;
      worker.holder.getWorldPosition(spot);
      // Watch Alex ask the question before checking the fish. Finish counting,
      // then look up to explain payment instead of staring at the tub for 14 s.
      const checking = (line === "alex.02" && elapsed > 1.35) ||
        (line === "fish_vendor.05" && elapsed < 2.85);
      const record = line === "fish_vendor.06";
      const givingDirections = line === firstLine;
      if ((record && elapsed > 1.25) || ["alex.03", "fish_vendor.07", "coba.03", "alex.04", "coba.04"].includes(line)) {
        mark.visible = true;
      }
      const facingBox = givingDirections || checking || record || line === "delivery.01";
      // The actor turns through the open north side, never through the scale.
      const destination = facingBox ? -2.87 : -4.97;
      const error = destination - cue.yaw;
      turnSpeed = damp(turnSpeed,T.MathUtils.clamp(error*5,-2.45,2.45),12,dt);
      cue.yaw += T.MathUtils.clamp(turnSpeed*dt,Math.min(0,error),Math.max(0,error));
      inspecting = damp(inspecting, Number(checking), 4, dt);
      writing = T.MathUtils.clamp(writing + dt * (record && elapsed < 1.75 ? 1.25 : -1.25), 0, 1);
      // Indicate once and retract before the porter leans in to set down the catch.
      pointing = damp(pointing, givingDirections ? 1 - smoothstep(elapsed, .99, 1.62) : 0, 5, dt);
      cue.lean = .06 + .235 * inspecting + .108 * writing + .016 * Math.cos(time * 2.4);
      const explaining = line === "fish_vendor.04" || line === "fish_vendor.02";
      const emphasis = explaining ? smoothstep(elapsed,.2,.67)-smoothstep(elapsed,1.12,1.87) : 0;
      cue.balance = .035 * inspecting - .026 * writing + .026 * emphasis;
      const c = Math.cos(cue.yaw), s = Math.sin(cue.yaw);
      const local = (out: T.Vector3, x: number, y: number, z: number) =>
        out.set(spot.x + c * x + s * z, spot.y + y, spot.z - s * x + c * z);
      board.visible = pen.visible = worker.holder.visible;
      local(target, .115 + .03 * inspecting, 1.020 + .072 * writing + .008 * Math.sin(time * 2),
        .32 + .042 * inspecting + .027 * writing);
      board.position.copy(group.worldToLocal(target));
      board.rotation.set(-.32 - .12 * writing, cue.yaw, 0, "YXZ");
      setFishSlipGrip(board, cue.left, cue.leftGrip);

      // With the pen still in her right hand she indicates the landing spot,
      // counts across the three fish, then ticks the deferred-transfer row.
      local(cue.right, -.185, 1.003 + .012 * Math.cos(time * 2), .245);
      cue.right.lerp(local(target, -.166, 1.125, .389), pointing);
      cue.right.lerp(local(target, -.274, line === "fish_vendor.02" ? 1.18 : 1.01, .321), emphasis);
      // Count along the near rim on her *right*. A world-space target on
      // the far side of the catch used to pull her arm through both the
      // ledger and her apron, well beyond the length of the arm.
      countTime = checking ? countTime + dt : 0;
      const count = smoothstep(countTime, .6, 1.1) + smoothstep(countTime, 1.4, 1.85)
        - 1.5 * smoothstep(countTime, 2.4, 3.3);
      cue.right.lerp(local(target, -.19 + .049 * count, .988 + .036 * count, .405), inspecting);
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
            target.set(-.119 + .025 * stroke, .076, -.064),
            smoothstep(writing, .58, 1),
          );
        }
        board.localToWorld(cue.right.copy(wrist));
      }
      // Shift the eyes first, then turn the head in the torso frame. After
      // Ba introduces Alex, follow her gesture. The warning looks down at
      // the water once; the pen stroke retains priority over eye contact.
      if (writing > .2) board.getWorldPosition(attention);
      else if (checking) attention.copy(cue.right);
      else if (facingBox) attention.set(stall.x,stall.y+1.55,stall.z);
      else if (ba && (line.startsWith("coba.") || line === "fish_vendor.02")) {
        attention.copy(ba).y += 1.47;
        if (player && line === "coba.02" && elapsed > .75 && elapsed < 3.55) attention.copy(player);
      } else if (player) attention.copy(player);
      else local(attention,0,1.44,1);
      if (line === "fish_vendor.04" && elapsed > .62 && elapsed < 1.46) attention.copy(cue.right);
      const dx = attention.x - spot.x, dz = attention.z - spot.z;
      const yaw = Math.atan2(c*dx - s*dz, Math.max(.10,s*dx + c*dz));
      const pitch = Math.atan2(spot.y+1.44-attention.y,Math.hypot(dx,dz)) - cue.lean;
      cue.glance = damp(cue.glance,T.MathUtils.clamp(.83*yaw,-.68,.68),6.5,dt);
      cue.pitch = damp(cue.pitch,T.MathUtils.clamp(.88*pitch,-.32,.59),6,dt);
      // Apply props and hands in the same frame, not on the 20 Hz ambient clock.
      worker.applyDelivery?.(cue);
      face?.(dt,time,deliveryPrefix+line,clock,attention);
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
    eyeTarget(out: T.Vector3) {
      if (!worker?.holder.visible || !worker.holder.parent?.visible) return;
      worker.head.getWorldPosition(out);
      out.y += .085;
      return out;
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

  const sellerEyes = new T.Vector3();
  let time = 0, lift = 0, line = "", elapsed = 0;
  return {
    update(dt: number, voiceId: string | null, finished: boolean, savedLine?: string | null, clock: MarketClip = null, player?: T.Vector3, ba?: T.Vector3) {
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
      // Keep the same pose and ledger through gaps between two voice clips.
      // Only the actual audio clock can drive visemes; never replay a line.
      const beat = active || (!finished && line ? line : "");
      seller.update(dt, time, beat, elapsed, finished,clock,player,ba);
      if (actor.visible) porter?.update(dt,time,pose,beat,finished,clock,player,ba,seller.eyeTarget(sellerEyes));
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
