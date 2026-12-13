import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { CURB_HEIGHT } from "./boarding";
import { attachHumanGroundShadow } from "./humanGroundShadow";
import type { HumanPresenceSystem } from "./humanPresence";
import { upgradeHumanMaterials } from "./humanRealism";
import { CART_CROSSING_X, CART_CROSSING_Z, type MarketGuideState } from "./marketGuide";
import { batch, box, disposeScene, material, rod, rounded } from "./scene-kit";
import { marketTrolleyPush } from "./marketTrolley";
import { streetClips } from "./streetClips";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const ground = CURB_HEIGHT + .011;
const smooth = T.MathUtils.smootherstep;

/** Reach to a hand-off in world space, bending the elbow down and outward.
 * Work on the sampled walk/idle pose and keep every segment's original length. */
export function reach(actor: T.Object3D, side: "r" | "l") {
  const arm = actor.getObjectByName("upperarm_" + side);
  const fore = actor.getObjectByName("lowerarm_" + side);
  const hand = actor.getObjectByName("hand_" + side);
  const shoulder = new T.Vector3(), elbow = new T.Vector3(), wrist = new T.Vector3();
  const axis = new T.Vector3(), pole = new T.Vector3(), turn = new T.Quaternion(), q = new T.Quaternion();
  function aim(bone: T.Object3D, from: T.Vector3, to: T.Vector3, weight: number) {
    bone.parent!.getWorldQuaternion(q).invert();
    turn.setFromUnitVectors(from.normalize().applyQuaternion(q), to.normalize().applyQuaternion(q));
    q.copy(bone.quaternion).premultiply(turn);
    bone.quaternion.slerp(q, weight);
  }
  return (point: T.Vector3, weight = 1) => {
    if (!arm || !fore || !hand || weight <= 0) return;
    arm.getWorldPosition(shoulder);
    fore.getWorldPosition(elbow);
    hand.getWorldPosition(wrist);
    const a = shoulder.distanceTo(elbow), b = elbow.distanceTo(wrist);
    const len = T.MathUtils.clamp(axis.copy(point).sub(shoulder).length(), Math.abs(a - b) + .001, a + b - .001);
    const along = (a*a - b*b + len*len) / (2*len);
    axis.normalize();
    pole.set(side === "r" ? -.42 : .42, -1, 0).applyQuaternion(actor.quaternion);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    pole.multiplyScalar(Math.sqrt(Math.max(0, a*a - along*along))).addScaledVector(axis, along);
    aim(arm, elbow.sub(shoulder), pole, weight);
    fore.getWorldPosition(elbow);
    hand.getWorldPosition(wrist);
    aim(fore, wrist.sub(elbow), axis.copy(point).sub(elbow), weight);
  };
}

async function loadWorker(file: string, height: number) {
  const { scene, animations } = await loader.loadAsync("/assets/testbus/ow/models/" + file);
  const clips = await streetClips(file, scene, animations);
  if (!clips.idle || !clips.walk) {
    disposeScene(scene);
    return null;
  }
  const bounds = new T.Box3().setFromObject(scene, true);
  const scale = height / (bounds.max.y - bounds.min.y);
  scene.scale.multiplyScalar(scale);
  scene.position.copy(bounds.getCenter(new T.Vector3())).setY(bounds.min.y).multiplyScalar(-scale);
  upgradeHumanMaterials(scene);
  const root = new T.Group();
  root.add(scene);
  attachHumanGroundShadow(root, { sheltered: true });
  const mixer = new T.AnimationMixer(scene);
  const walk = mixer.clipAction(clips.walk).play(), idle = mixer.clipAction(clips.idle).play();
  let weight = 0;
  return {
    root, model: scene, left: reach(root, "l"), right: reach(root, "r"),
    advance(dt: number, speed: number) {
      weight = T.MathUtils.damp(weight, speed > .02 ? 1 : 0, 9, dt);
      walk.setEffectiveWeight(weight).setEffectiveTimeScale((speed || 1) / clips.walkSpeedAt(height));
      idle.setEffectiveWeight(1 - weight);
      mixer.update(dt);
    },
  };
}

function makeStall() {
  const root = new T.Group(), stand = new T.Group(), chair = new T.Group();
  root.name = "A3-service";
  const red = material(0xb62f22), rim = material(0xd45435), wood = material(0x916442);
  const metal = material(0x80847d, .52, .44), label = material(0xf1dab2);
  const tins = [material(0x915228), material(0x498274), material(0xb4492f)];
  rounded(chair, [0, .36, 0], [.35, .052, .33], .019, red, false);
  rounded(chair, [-.154, .675, 0], [.036, .11, .34], .017, red, false);
  for (const sign of [-1, 1]) {
    for (const end of [-1, 1]) {
      rod(chair, [.124 * end, .347, sign * .124], [.15 * end, .015, sign * .148], .022, red, .014);
      rod(stand, [.126 * end, 0, sign * .30], [.126 * end, .794, sign * .30], .015, metal);
    }
    rod(chair, [-.123, .365, sign * .144], [-.154, .704, sign * .144], .016, red);
    rod(chair, [-.138, .14, sign * .137], [.138, .14, sign * .137], .012, rim);
  }
  for (const h of [.21, .79]) box(stand, [0, h, 0], [.32, .036, .72], wood, false);
  function teaTin(parent: T.Group, x: number, y: number, z: number, color: T.Material) {
    rod(parent, [x, y, z], [x, y+.147, z], .058, color, .058, 12);
    rod(parent, [x, y+.039, z], [x, y+.110, z], .059, label, .059, 12);
    rod(parent, [x, y+.145, z], [x, y+.161, z], .061, metal, .061, 12);
  }
  for (let i = 0; i < 5; i++) {
    teaTin(stand, -.07, .808, -.27 + .135 * i, tins[i%3]);
    teaTin(stand, .06, .228, -.27 + .135 * i, tins[(i+1)%3]);
  }
  const sale = new T.Group();
  teaTin(sale, 0, -.08, 0, tins[2]);
  sale.position.set(-18.83, CURB_HEIGHT + .89, -129.55);
  const note = box(root, [0, 0, 0], [.13, .004, .064], material(0x8caf92), false);
  note.visible = false;
  for (const obj of [stand, chair, sale]) {
    obj.traverse(o => { o.castShadow = false; });
    batch(obj);
    root.add(obj);
  }
  stand.position.set(-18.91, CURB_HEIGHT, -129.60);
  chair.position.set(-19.19, CURB_HEIGHT, -130.22);
  return { root, stand, sale, note, chair };
}

type Worker = NonNullable<Awaited<ReturnType<typeof loadWorker>>>;

/** The supporting cast only exists near the market in this mission. */
export function createMarketWork(parent: T.Group, ba: T.Group, presence?: HumanPresenceSystem) {
  const { root, chair, stand, sale, note } = makeStall();
  const target = new T.Vector3(), right = reach(ba, "r"), left = reach(ba, "l");
  const unbind: (() => void)[] = [];
  const register = (object: T.Object3D, radius: number) => {
    if (!presence) return;
    unbind.push(presence.register({
      id: "market-" + unbind.length, object, radius, canSidestep: false,
      label: { en: "Bình Tây", vi: "Bình Tây" }, isConversing: () => true,
    }));
  };
  parent.add(root);
  register(chair, .205);
  register(stand, .247);
  let customer: Worker | undefined, porter: Worker | undefined;
  let disposed = false;
  let chairTime = 0, saleTime = 0, crossing = 0, placing = 0;
  let served = false, greeting = 0;
  const cleanup = (obj: T.Object3D) => { obj.removeFromParent(); disposeScene(obj); };

  void loadWorker("npc-linmei.optimized.glb", 1.57).then(actor => {
    if (!actor) return;
    if (disposed) return cleanup(actor.root);
    customer = actor;
    actor.root.name = "A3-customer";
    actor.root.visible = false;
    root.add(actor.root);
    register(actor.root, .31);
  }).catch(() => { /* A missing extra cannot gate a story turn. */ });

  let push: ReturnType<typeof marketTrolleyPush> | undefined;
  async function preparePorter() {
    const worker = await loadWorker("npc-alan.optimized.glb", 1.69);
    if (!worker) return;
    const cart = await loader.loadAsync("/assets/saigon/local-props/market-trolley-loaded.glb").catch(() => null);
    if (disposed || !cart) {
      cleanup(worker.root);
      if (cart) cleanup(cart.scene);
      return;
    }
    porter = worker;
    worker.root.name = "A3-crossing-porter";
    worker.root.visible = false;
    root.add(worker.root);
    register(worker.root, .32);
    push = marketTrolleyPush(worker.root, worker.model, cart.scene, worker.left, worker.right);
    worker.root.add(cart.scene);
    const load = new T.Object3D();
    load.position.z = .72;
    load.visible = false;
    worker.root.add(load);
    register(load, .34);
    trolleyBody = load;
  }
  let trolleyBody: T.Object3D | undefined;
  void preparePorter().catch(() => { /* Walk through if the crossing is clear. */ });

  return {
    // A chair for Alex. The next question brings a shopper to the counter;
    // both actors reach for the same objects on the exchange beats.
    updateStall(dt: number, line: string | null, time: number) {
      chairTime = line === "m02.s00.coba.01" ? chairTime + dt : line || chairTime ? 3 : 0;
      const pull = smooth(chairTime, .48, 1.66);
      chair.position.x = -19.19 + .205 * pull;
      chair.position.z = -130.22 - .30 * pull;
      chair.rotation.y = -.17 * pull;
      const serve = line && /^m02\.s00\.coba\.0[3-9]$/.test(line);
      if (customer && (serve || saleTime)) saleTime = Math.min(10, saleTime + dt);
      if (!serve && !saleTime) placing += dt;
      const s = saleTime;
      if (customer) {
        const entering = Math.min(1, s / 2.55), leaving = smooth(s, 5.5, 9.8);
        customer.root.visible = !served || s < 10;
        customer.root.position.set(-18.38, CURB_HEIGHT, -126.50 - entering * 2.51 + leaving * 4.2);
        customer.root.rotation.y = Math.PI - Math.PI * smooth(s, 4.97, 5.61);
        customer.advance(dt, s > 0 && s < 2.55 || s > 5.5 && s < 9.8 ? .99 : 0);
      }
      const trade = smooth(s, 2, 2.61) - smooth(s, 4.7, 5.42);
      if (s >= 5) served = true;
      // Pull, re-stack, sell and put away the folded note.
      const tidy = line ? 0 : .5 - .5 * Math.cos(placing * 1.84);
      const pass = smooth(s, 3.49, 4.16);
      sale.position.set(-18.83 + .59*pass, CURB_HEIGHT + .89 + .16 * Math.sin(Math.PI * (pass || tidy)),
        -129.55 + .18*tidy + .15*pass);
      if (customer && s > 4.16) {
        const hand = customer.root.getObjectByName("hand_r");
        if (hand) hand.getWorldPosition(sale.position);
        sale.visible = customer.root.visible;
      }
      note.visible = s > 2.46 && s < 4.1;
      const pay = smooth(s, 2.8, 3.46);
      note.position.set(-18.48 - .21*pay, CURB_HEIGHT + 1.02 - .2*pay, -129.45 - .05*pay);
      if (trade && customer) {
        customer.left(note.position, trade * (1-pay));
        customer.right(sale.position, trade * smooth(s, 3.45, 4.13));
        left(sale.position, trade * (1-smooth(s, 4.07, 4.57)));
        right(note.position, trade * (1-smooth(s, 3.64, 4.05)));
      } else if (chairTime > 0 && chairTime < 2.1) {
        target.set(chair.position.x + .08, chair.position.y + .68, chair.position.z + .10);
        left(target, smooth(chairTime, .1, .5) - smooth(chairTime, 1.53, 2.1));
      } else if (!line && !served) {
        right(sale.position, .78 + .16 * Math.sin(time));
      }
      return trade > .05 ? 0 : chairTime > 0 && chairTime < 1.75 ? -2.28 : !line && !served ? -1.02 : null;
    },
    // Approach perpendicular to the guide and cross just in front of her. Do
    // not restart the crossing after a Continue beyond this aisle.
    updateCrossing(dt: number, guide: MarketGuideState, player: T.Vector3) {
      if (!porter || !trolleyBody) return false;
      const gap = guide.x - CART_CROSSING_X;
      if (!crossing && gap < 1.3) crossing = 10.1;
      const z = -137.1 - crossing;
      const wait = Math.hypot(player.x - CART_CROSSING_X, player.z - (z - 1.07)) < .76;
      const speed = !wait && gap < 4.7 && crossing < 10.1 ? 1.04 : 0;
      crossing += speed * dt;
      porter.root.visible = trolleyBody.visible = true;
      porter.root.position.set(CART_CROSSING_X, ground, z);
      porter.root.rotation.y = Math.PI;
      porter.advance(dt, speed);
      push?.(dt, speed > 0);
      if (gap < 1.85 && gap > .08) {
        greeting += dt;
        left(target.set(ba.position.x-.33, ground+1.50+.05*Math.sin(greeting*9), ba.position.z+.39),
          smooth(greeting, 0, .4) - smooth(greeting, 1.14, 1.55));
      }
      return gap < 1.49 && gap > .08 && z > CART_CROSSING_Z - .95;
    },
    dispose() {
      disposed = true;
      for (const remove of unbind) remove();
      cleanup(root);
    },
  };
}
