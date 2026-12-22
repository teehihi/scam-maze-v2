import { landing } from "../traffic/pedestrianBrain";
import { upgradeHumanMaterials, createHumanRealismRig, type HumanActivity } from "./humanRealism";
import { attachHumanGroundShadow, type HumanGroundLight } from "./humanGroundShadow";
import type { HumanPresenceSystem } from "./humanPresence";
import { streetClips } from "./streetClips";
import { actorDetail } from "./detail";
import { sidewalkAt, type Solid } from "./boarding";
import { WALKER_RADIUS } from "./walkingSpace";
import { boundsAt, makeClearanceIndex } from "../../../citymap/cityRoadFurnitureClearance";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import {
  disposeScene,
  rounded,
  material,
  tube,
} from "./scene-kit";
import { type BusRouteController } from "./transit";
import type { SaigonTrafficManager, SmartPedestrianAgent } from "../traffic";
import { fleetTextureLOD } from "./streetFleetTexture";
const names = [
  "npc-alice",
  "npc-alan",
  "npc-sofia",
  "npc-nguoigia",
  "manvn",
  "juno3",
  "rowan",
  "banhmi-vendor",
  "npc-arthur",
  "npc-freya",
  "npc-linmei",
  "npc-napole",
  "npc-yoshida",
  "npc-archetype",
  "npc-blackguy",
];
const places = [
  [2.7, -2.9],
  [2.7, 2.9],
  [1.3, -1.3],
  [3.44, 0.27],
  [1, -15],
  [-14, -4],
  [2.5, 15],
  [4.2, -17],
  [-13, 9],
  [2, -33],
  [2.7, -129],
  [1.1, -134],
  [-13, -111],
  [-13.2, -44],
  [1.35, -140],
];
export function castStreet(
  scene: T.Scene,
  bus: T.Group,
  route: BusRouteController,
  onChange: () => void,
  onCore: () => void,
  solids: Solid[],
  trafficMgr?: SaigonTrafficManager,
  humanPresence?: HumanPresenceSystem,
  pedestrianGround?: (x: number, z: number) => number | undefined,
  lowTextures = false,
) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  if (lowTextures) loader.register(fleetTextureLOD);
  let disposed = false;
  const details: Awaited<ReturnType<typeof actorDetail>>[] = [];
  const groundShadows: ReturnType<typeof attachHumanGroundShadow>[] = [];
  const presenceCleanups: (() => void)[] = [];
  const others: T.Group[] = [];
  const fixtures = makeClearanceIndex(solids);
  const sidewalkClear = (x: number, z: number) =>
    sidewalkAt({ x, z }) && !fixtures.hits(boundsAt(x, z, WALKER_RADIUS));
  if (trafficMgr && humanPresence) {
    trafficMgr.pedestrians.walkingObstacles = humanPresence.walkingObstacles;
    presenceCleanups.push(() => { trafficMgr.pedestrians.walkingObstacles = undefined; });
  }
  let groundLight: HumanGroundLight | undefined;
  let rainIntensity = 0;
  const busFocus = new T.Vector3();
  const actors: ((dt: number, t: number, cam: T.Vector3) => void)[] = [];
  async function load(file: string, height: number, parent: T.Object3D, actor = true) {
    const data = await loader
      .loadAsync(`/assets/testbus/ow/models/${file}.glb`)
      .catch((error) => {
        console.warn(`Skipping unavailable street asset ${file}`, error);
        return null;
      });
    if (!data) return;
    if (disposed) {
      disposeScene(data.scene);
      return;
    }
    const clips = await streetClips(file, data.scene, data.animations);
    if (disposed) {
      disposeScene(data.scene);
      return;
    }
    const root = new T.Group(),
      obj = data.scene;
    const bounds = new T.Box3().setFromObject(obj, true);
    const scale = height / (bounds.max.y - bounds.min.y);
    obj.scale.multiplyScalar(scale);
    obj.position.set(
      (-(bounds.max.x + bounds.min.x) * scale) / 2,
      -bounds.min.y * scale,
      (-(bounds.max.z + bounds.min.z) * scale) / 2,
    );
    root.add(obj);
    parent.add(root);
    root.updateMatrixWorld(true);
    upgradeHumanMaterials(obj, !actor);
    onChange();
    return { root, obj, data, clips, height };
  }
  function aim(obj: T.Object3D, a: string, b: string, to: T.Vector3) {
    const bone = obj.getObjectByName(a),
      child = obj.getObjectByName(b);
    if (!bone || !child || !bone.parent) return;
    const q = bone.parent.getWorldQuaternion(new T.Quaternion()).invert(),
      dir = child
        .getWorldPosition(new T.Vector3())
        .sub(bone.getWorldPosition(new T.Vector3()))
        .normalize()
        .applyQuaternion(q);
    bone.quaternion.premultiply(
      new T.Quaternion().setFromUnitVectors(
        dir,
        to.normalize().applyQuaternion(q),
      ),
    );
    bone.updateMatrixWorld(true);
  }
  const task = async () => {
    const driver = await load("taixe", 1.6, bus);
    if (driver) {
      driver.root.rotation.y = Math.PI;
      const hip = driver.obj.getObjectByName("Hips"),
        head = driver.obj.getObjectByName("Neck"),
        arm = driver.obj.getObjectByName("Elbow1");
      driver.obj.scale.setScalar(1.39);
      driver.root.updateWorldMatrix(true, true);
      if (hip) {
        const local = bus.worldToLocal(hip.getWorldPosition(new T.Vector3()));
        driver.root.position.set(-0.65, 1.105, -4.61).sub(local);
      }
      const rest = arm?.rotation.x ?? 0;
      actors.push((_dt, t) => {
        if (head)
          head.rotation.y =
            0.15 * Math.sin(t * 0.51) + (route.doors.front.target ? 0.27 : 0);
        if (arm) arm.rotation.x = rest + 0.1 * Math.sin(t * 0.72);
      });
    }
    for (let i = 0; i < names.length && !disposed; i++) {
      // The vendor file is authored 1.18 m tall; the neighborhood stands her at 1.55 m beside the cart (khupho humans.ts).
      const actor = await load(
        names[i] + ".optimized",
        names[i] === "banhmi-vendor" ? 1.55 : 1.62 + (i % 4) * 0.045,
        scene,
      );
      if (!actor) {
        if (i === 3) onCore();
        continue;
      }
      const { root, obj, data, clips: streetSet, height: actorHeight } = actor;
      const [x, z] = places[i],
        crosswalkWalker = Boolean(trafficMgr) && (i === 12 || i === 14),
        walker = i === 4 || i === 5 || i === 6 || crosswalkWalker,
        seated = i === 3,
        queue = i === 0 || i === 2;
      for (const [side, s] of [
        ["l", 1],
        ["r", -1],
      ] as const) {
        aim(
          obj,
          "upperarm_" + side,
          "lowerarm_" + side,
          new T.Vector3(s * 0.17, -1, 0.03),
        );
        aim(
          obj,
          "lowerarm_" + side,
          "hand_" + side,
          new T.Vector3(-s * 0.12, -0.9, 0.38),
        );
        if (seated) {
          aim(
            obj,
            "thigh_" + side,
            "calf_" + side,
            new T.Vector3(s * 0.1, -0.13, 0.98),
          );
          aim(obj, "calf_" + side, "foot_" + side, new T.Vector3(0, -1, -0.14));
        }
      }
      // Seated people hold nothing: the old phone box in the hand read as a floating prop (owner).
      const held = !seated && (i === 3 || i === 2) ? new T.Group() : null,
        hand = obj.getObjectByName("hand_r"),
        handPos = new T.Vector3();
      if (held) {
        root.add(held);
        rounded(
          held,
          [0, -0.25, 0],
          [0.22, 0.27, 0.095],
          0.021,
          material(0x96532d),
        );
        tube(
          held,
          [
            [-0.07, -0.12, 0],
            [-0.06, -0.045, 0],
            [0, -0.018, 0],
            [0.06, -0.045, 0],
            [0.07, -0.12, 0],
          ],
          0.008,
          material(0x584435),
          9,
        );
      }
      const groundShadow = attachHumanGroundShadow(root, seated
        ? { height: .398, sheltered: true }
        : { length: .5 });
      groundShadows.push(groundShadow);
      held?.traverse(node => { if (node instanceof T.Mesh) node.castShadow = false; });
      root.position.set(x, seated ? -0.23 : 0.16, z);
      root.rotation.y = seated ? -Math.PI / 2 : -1.8 + (i % 3) * 0.34;
      const detail = await actorDetail(obj);
      if (disposed) {
        detail.dispose();
        return;
      }
      details.push(detail);
      others.push(root);
      let walkZ = z,
        walkSide = 1;
      const thigh = ["thigh_l", "thigh_r"].map((k) => obj.getObjectByName(k)),
        neutral = thigh.map((b) => b?.rotation.x ?? 0);
      let mixer: T.AnimationMixer | undefined;
      let walkAction: T.AnimationAction | undefined;
      const walkClipSpeed = streetSet.walkSpeedAt(actorHeight);
      // Walkers borrow a retargeted walk when their file has none; everyone else keeps their own pose / idle.
      const clip = walker ? streetSet.walk : data.animations.find((a) => /idle/i.test(a.name));
      if (clip) {
        mixer = new T.AnimationMixer(obj);
        const action = mixer.clipAction(clip);
        walkAction = action;
        if (walker) action.timeScale = 0.72 / walkClipSpeed;
        action.play();
        action.time = clip.duration * ((i * 0.618) % 1);
      }
      // Register walkers with the unified Social Force + Crosswalk PedestrianBrain!
      let smartPed: SmartPedestrianAgent | null = null;
      if (walker && trafficMgr) {
        const walk = crosswalkWalker ? trafficMgr.graph.crosswalks.get(i===12?"CW_LTT_PED":"CW_LTT_DBP_NS") : undefined;
        const start = walk && landing(walk, Math.abs(walk.a.x-x)<Math.abs(walk.b.x-x));
        const junction = walk && trafficMgr.graph.intersections.get(walk.intersectionId);
        // Patrol away from the side road, turning around on the landing side.
        // Old fixed ranges could send walkers straight across an unmarked T mouth.
        const sign = start && junction && start.z<junction.center.z ? -1 : 1;
        const near = start?.z??z, far = near+sign*7;
        const patrolZMin = start ? Math.min(near,far) : z-7;
        const patrolZMax = start ? Math.max(near,far) : z+7;
        smartPed = trafficMgr.pedestrians.registerSidewalkWalker({
          id: `LTT_PED_${i}`,
          x:start?.x??x,
          z:start?near+sign*1.1:z,
          crossingAxis:walk?.pedAxis,
          patrolZMin,
          patrolZMax,
          baseSpeed: crosswalkWalker ? 1.05 : 0.78,
          canCross: Boolean(walk),
          canStep: sidewalkClear,
          seed: i + 1,
        });
        presenceCleanups.push(() => trafficMgr.pedestrians.unregisterSidewalkWalker(`LTT_PED_${i}`));
      }
      const realism = createHumanRealismRig(root, obj, i + 1);
      if (humanPresence) {
        const resLabel =
          i === 2
            ? { en: "Bánh Mì Vendor", vi: "Cô bán bánh mì" }
            : seated
              ? { en: "Bus Stop Passenger", vi: "Khách chờ xe buýt" }
              : queue
                ? { en: "Bus Commuter", vi: "Hành khách xe buýt" }
                : walker
                  ? { en: "Passerby", vi: "Người đi bộ" }
                  : { en: "Resident", vi: "Người dân phố" };
        presenceCleanups.push(
          humanPresence.register({
            id: `resident_${i}`,
            label: resLabel,
            object: root,
            radius: seated ? 0.42 : WALKER_RADIUS,
            pedestrian: smartPed ?? undefined,
            canSidestep: walker,
            onBump: (dx, dz, strength) => realism.triggerBump(dx, dz, strength),
            onPersonalSpace: (closeness) => realism.setPersonalSpace(closeness),
          }),
        );
      }
      const idleClip = data.animations.find((a) => /idle/i.test(a.name)) ?? streetSet.idle;
      let idleAction: T.AnimationAction | undefined;
      if (walker && mixer && idleClip && idleClip !== clip) {
        idleAction = mixer.clipAction(idleClip);
        idleAction.setEffectiveWeight(0);
        idleAction.play();
      }
      // The bánh mì vendor works as in the neighborhood (khupho people.ts, Vendor): her own idle, now and then a look
      // for customers or bread preparation, and a welcome when the player comes close. No procedural layer on top:
      // her rig is not the street NPCs' one, and the gesture layer bent her arms up.
      const vendor = names[i] === "banhmi-vendor" && mixer ? mixer : null;
      const vendorClip = (name: string) => data.animations.find((a) => a.name === name);
      let vendorNext = 4,
        vendorGreetT = 0,
        vendorNear = false,
        vendorBusy = false;
      const vendorOnce = (name: string) => {
        const clipOnce = vendorClip(name);
        if (!vendor || !clipOnce || !walkAction) return;
        const one = vendor.clipAction(clipOnce);
        one.reset().setLoop(T.LoopOnce, 1);
        one.clampWhenFinished = true;
        one.crossFadeFrom(walkAction, 0.35, false).play();
        vendorBusy = true;
        const done = (ev: { action: T.AnimationAction }) => {
          if (ev.action !== one) return;
          vendor.removeEventListener("finished", done);
          walkAction!.reset().play();
          walkAction!.crossFadeFrom(one, 0.45, false);
          vendorBusy = false;
        };
        vendor.addEventListener("finished", done);
      };
      let moveBlend = walker ? 1 : 0;
      let approach = 0;
      if (i === 3) onCore();
      actors.push((dt, t, cam) => {
        let curSpeed = 0;
        let onRoad = false;
        if (queue && route.phase === "approaching") approach = 0;
        if (queue) {
          const active =
            route.phase === "boarding" && route.doors.front.passable;
          approach = T.MathUtils.clamp(
            approach + ((active ? 1 : 0) * dt) / (i === 0 ? 8 : 12),
            0,
            1,
          );
          const f = T.MathUtils.smoothstep(approach, 0, 1);
          root.position.x = T.MathUtils.lerp(x, -0.63, f);
          root.position.z = T.MathUtils.lerp(z, -4.44, Math.min(1, f * 2));
          root.position.y = 0.16 + 0.46 * Math.max(0, (f - 0.8) * 5);
          if (approach >= 1) {
            root.position.set(route.x + 0.11, 0.62, route.z - 3.12 + i * 0.48);
            root.rotation.y = Math.PI;
          } else if (active) {
            curSpeed = 0.8;
            root.rotation.y = -Math.PI / 2;
            thigh.forEach((bone, j) => {
              if (bone)
                bone.rotation.x =
                  neutral[j] + 0.22 * Math.sin(t * 5 + j * Math.PI);
            });
          }
        }
        if (walker) {
          if (smartPed) {
            root.position.x = smartPed.x;
            root.position.z = smartPed.z;
            // Smooth curb step-down when crossing asphalt roadway (x ∈ [-12.6, -0.2]) vs sidewalk (0.16)
            onRoad = smartPed.x > -12.6 && smartPed.x < -0.2;
            const targetY = pedestrianGround?.(smartPed.x, smartPed.z) ?? (onRoad ? 0.0 : 0.16);
            root.position.y += (targetY - root.position.y) * Math.min(1, dt * 10);
            root.rotation.y = smartPed.yaw;
            curSpeed = smartPed.speed;
            const targetMove = smartPed.speed > 0.08 ? 1 : 0;
            moveBlend = T.MathUtils.damp(moveBlend, targetMove, 7.5, dt);
            if (walkAction) {
              walkAction.setEffectiveWeight(moveBlend);
              walkAction.timeScale = Math.max(0.15, smartPed.speed / walkClipSpeed);
            }
            if (idleAction) {
              idleAction.setEffectiveWeight(1 - moveBlend);
            }
          } else {
            const rainBoost = 1 + rainIntensity * 0.22;
            curSpeed = 0.72 * rainBoost;
            const next = walkZ + walkSide * curSpeed * dt;
            if (Math.abs(next - z) > 7) walkSide *= -1;
            let lane = x;
            for (const r of solids) {
              if (
                next > r.z0 - 0.5 &&
                next < r.z1 + 0.5 &&
                lane > r.x0 - 0.33 &&
                lane < r.x1 + 0.33
              )
                lane =
                  Math.abs(lane - r.x0) < Math.abs(lane - r.x1)
                    ? r.x0 - 0.48
                    : r.x1 + 0.48;
            }
            for (const n of others) {
              if (
                n !== root &&
                Math.abs(n.position.z - next) < 0.9 &&
                Math.abs(n.position.x - lane) < 0.49
              )
                lane += n.position.x > lane ? -0.48 : 0.48;
            }
            root.position.x = T.MathUtils.damp(root.position.x, lane, 5, dt);
            walkZ += walkSide * curSpeed * dt;
            root.position.z = walkZ;
            const targetYaw = walkSide > 0 ? 0 : Math.PI;
            let diff = targetYaw - root.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            root.rotation.y += diff * Math.min(1, dt * 6.5);
            if (walkAction) walkAction.timeScale = curSpeed / walkClipSpeed;
          }
        }
        const distance = root.position.distanceTo(cam);
        root.visible = distance < 52;
        detail.update(distance);
        if (!root.visible) return;
        groundShadow.update(approach >= 1 ? Infinity : distance, groundLight);
        mixer?.update(dt);
        if (vendor) {
          vendorGreetT -= dt;
          const near = distance < 3.2 && cam.y < 1.9;
          if (near && !vendorNear && vendorGreetT <= 0 && !vendorBusy) {
            vendorGreetT = 25;
            vendorOnce(Math.random() < 0.5 ? "Welcome" : "Invite");
            vendorNext = 9;
          }
          vendorNear = near;
          vendorNext -= dt;
          if (vendorNext <= 0 && !vendorBusy) {
            vendorNext = 9 + Math.random() * 7;
            vendorOnce(Math.random() < 0.55 ? "LookForCustomer" : "PrepareBread");
          }
          return;
        }
        if (held && hand) {
          root.worldToLocal(hand.getWorldPosition(handPos));
          held.position.copy(handPos);
        }
        let activity: HumanActivity = "idle";
        let focusPoint: T.Vector3 | null = null;
        if (seated) {
          activity = "idle";
        } else if (queue && approach < 1) {
          activity = "waiting_bus";
          if (route.phase === "approaching" || route.phase === "boarding") {
            busFocus.set(route.x, 1.5, route.z - 4.2);
            focusPoint = busFocus;
          }
        } else if (onRoad) {
          activity = "crossing";
        } else if (curSpeed > 0.12) {
          activity = "walking";
        } else if (i % 3 === 1) {
          activity = "talking";
        } else if (i % 3 === 2) {
          activity = "listening";
        }
        realism.update({
          dt,
          time: t,
          playerPos: cam,
          focusPoint,
          moveSpeed: curSpeed,
          activity,
          rain: seated ? rainIntensity * 0.25 : rainIntensity,
          hasActiveMixer: Boolean(mixer),
        });
      });
    }
    for (const [name, h, x, z] of [
      ["bike-pcx", 1.12, 4.4, -9],
      ["bike-supercub", 1.02, 4.0, 8],
      ["table-set", 0.72, 4.4, -19],
    ] as const) {
      const prop = await load(name + ".optimized", h, scene, false);
      if (prop) {
        prop.root.position.set(x, 0.16, z);
        prop.root.rotation.y = -0.95;
      }
    }
  };
  task().catch((e) => {
    console.error("Street cast:", e);
    onCore();
  });
  return {
    update(dt: number, t: number, cam: T.Vector3, rain = 0, light?: HumanGroundLight) {
      rainIntensity = rain;
      groundLight = light;
      actors.forEach((f) => f(dt, t, cam));
    },
    dispose() {
      disposed = true;
      for (const cleanup of presenceCleanups) cleanup();
      presenceCleanups.length = 0;
      details.forEach((d) => d.dispose());
      groundShadows.forEach(shadow => shadow.dispose());
      groundShadows.length = 0;
      actors.length = 0;
    },
  };
}
