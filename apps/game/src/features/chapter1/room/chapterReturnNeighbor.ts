import * as T from "three";
import type { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { returnLine, type ReturnRide } from "../../../game/narrative/chapter1/returnRide";
import type { OpenWorldEngine } from "../../testbus/openworld/world/OpenWorldEngine";
import { attachHumanGroundShadow } from "../../testbus/openworld/simulation/humanGroundShadow";
import { createHumanRealismRig, upgradeHumanMaterials } from "../../testbus/openworld/simulation/humanRealism";
import { disposeScene } from "../../testbus/openworld/simulation/scene-kit";

// The neighbor stays clear of Alex's landing spot and only approaches if asked.
const GARDEN = new T.Vector3(2.66, .16, -13.1);
const CURB = new T.Vector3(.87, .16, -12.95);
const POT = new T.Vector3(2.15, .16, -13.82);
const NOZZLE = new T.Vector3(2.71, .18, -13.52);
const TAIL = new T.Vector3(4.1, .175, -13.55);

export function mountReturnNeighbor(world: OpenWorldEngine, loader: GLTFLoader, bike: T.Group) {
  let disposed = false, requested = false;
  let play: ((r: ReturnRide, dt: number) => T.Vector3 | undefined) | undefined;
  let release: (() => void) | undefined;

  async function load() {
    const [person, potted] = await Promise.all([
      loader.loadAsync("/assets/testbus/ow/models/manvn.optimized.glb").catch(() => null),
      loader.loadAsync("/assets/saigon/residences/potted_02.glb").catch(() => null),
    ]);
    if (disposed || !person) {
      if (person) disposeScene(person.scene);
      if (potted) disposeScene(potted.scene);
      return;
    }
    const group = new T.Group(), actor = new T.Group(), body = person.scene;
    group.name = "chapter1-alley-neighbor";
    group.visible = false;
    actor.position.copy(GARDEN);
    actor.rotation.y = -2.52;
    function fit(obj: T.Object3D, height: number, point = new T.Vector3()) {
      const box = new T.Box3().setFromObject(obj, true);
      const s = height / Math.max(.01, box.max.y - box.min.y);
      obj.scale.multiplyScalar(s);
      obj.position.set(point.x - (box.min.x + box.max.x) * s / 2, point.y - box.min.y * s, point.z - (box.min.z + box.max.z) * s / 2);
    }
    fit(body, 1.665);
    upgradeHumanMaterials(body);
    actor.add(body);
    group.add(actor);
    const shade = attachHumanGroundShadow(actor, { sheltered: true });
    if (potted) {
      fit(potted.scene, .79, POT);
      group.add(potted.scene);
    }
    world.outdoorRoot.add(group);
    const mixer = new T.AnimationMixer(body);
    const motions = (name: string) => {
      const clip = person.animations.find(item => item.name === name);
      return clip && mixer.clipAction(clip).play();
    };
    const idle = motions("Idle"), walk = motions("Walk");
    const rig = createHumanRealismRig(actor, body, 275);
    const hand = body.getObjectByName("RightHand");
    const nozzle = NOZZLE.clone(), target = new T.Vector3(), down = new T.Vector3();
    const hose = new T.Mesh(new T.CylinderGeometry(.011, .011, 1, 7), new T.MeshStandardMaterial({ color: 0x398268, roughness: .78 }));
    const jet = new T.Mesh(new T.CylinderGeometry(.003, .01, 1, 5), new T.MeshBasicMaterial({ color: 0xb6dbed, opacity: .55, transparent: true, depthWrite: false }));
    const trail = hose.clone();
    group.add(hose, trail, jet);
    const alexEyes = new T.Vector3(), driverEyes = new T.Vector3();
    const up = new T.Vector3(0, 1, 0), axis = new T.Vector3();
    function connect(tube: T.Mesh, a: T.Vector3, b: T.Vector3) {
      axis.subVectors(b, a);
      tube.scale.y = axis.length();
      tube.position.lerpVectors(a, b, .5);
      tube.quaternion.setFromUnitVectors(up, axis.normalize());
    }
    let time = 0, weight = 0, holding = 1;
    play = (r, dt) => {
      group.visible = world.feet.distanceTo(GARDEN) < 26;
      if (!group.visible) return;
      time += dt;
      const engaged = r.scene === "neighbor";
      const close = engaged && r.index >= 3;
      const speaking = !!returnLine(r)?.includes(".neighbor.");
      const goal = close ? CURB : GARDEN;
      const remaining = actor.position.distanceTo(goal);
      const walking = remaining > .01;
      // Look at Alex while listening, then address the seated driver during
      // his objection. The gaze controller takes eye positions, not feet.
      alexEyes.copy(world.feet);
      alexEyes.y += 1.62;
      driverEyes.copy(bike.position);
      driverEyes.y += 1.5;
      const listener = engaged && r.index >= 5 && r.index <= 7 ? driverEyes : alexEyes;
      const facing = walking ? goal : engaged ? listener : POT;
      const yaw = Math.atan2(facing.x - actor.position.x, facing.z - actor.position.z);
      const delta = yaw - actor.rotation.y;
      actor.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 7));
      const speed = walking && Math.cos(delta) > .56 ? Math.min(1.1, .5 + remaining) : 0;
      if (speed) actor.position.lerp(goal, Math.min(1, dt * speed / remaining));
      weight = T.MathUtils.damp(weight, speed > 0 ? 1 : 0, 9, dt);
      idle?.setEffectiveWeight(1 - weight);
      walk?.setEffectiveWeight(weight).setEffectiveTimeScale(.84);
      mixer.update(dt);
      holding = T.MathUtils.damp(holding, close || walking ? 0 : 1, 8, dt);
      rig.update({ dt, time, playerPos: alexEyes, moveSpeed: speed, focusPoint: engaged ? listener : POT,
        activity: walking ? "walking" : speaking ? "talking" : engaged ? "listening" : "idle",
        hasActiveMixer: true, holdingProp: holding > .5 });
      if (hand) {
        hand.getWorldPosition(target);
        nozzle.lerpVectors(NOZZLE, target, holding);
        down.copy(nozzle).setY(.175);
        down.x += .24;
        connect(hose, down, nozzle);
        connect(trail, TAIL, down);
        target.copy(POT).setY(.41);
        connect(jet, nozzle, target);
      }
      hose.visible = trail.visible = !!hand && !!potted;
      jet.visible = hose.visible && !engaged && holding > .9;
      return actor.position;
    };
    release = () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(body);
      shade.dispose();
      group.removeFromParent();
      disposeScene(group);
    };
  }
  return {
    update(ride: ReturnRide, dt: number) {
      if (ride.route !== "cub") return;
      if (!requested) { requested = true; void load(); }
      return play?.(ride, dt);
    },
    dispose() { disposed = true; release?.(); },
  };
}
