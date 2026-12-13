import * as T from "three";

// market-trolley-loaded.glb in metres at .85 scale. The tyres roll around
// this axle; the two low rubber feet on the far end are for parking.
const AXLE_Y = .085, AXLE_Z = -.0195;
const HANDLE_Y = 1.0421, HANDLE_Z = -.05175;
const pushAxis = new T.Vector3(1, 0, 0);

export function tipMarketTrolley(cart: T.Object3D, lift: number, grip: T.Vector3) {
  const pitch = -.105 * T.MathUtils.smootherstep(lift, 0, 1);
  cart.rotation.x = pitch;
  // Keep axle at the same .5005 m offset from the body and tyres on the ground.
  cart.position.set(0, AXLE_Y, .5005)
    .sub(grip.set(0, AXLE_Y, AXLE_Z).applyQuaternion(cart.quaternion));
  grip.set(0, HANDLE_Y, HANDLE_Z).applyQuaternion(cart.quaternion).add(cart.position);
}

type Reach = (point: T.Vector3) => void;

/** Only the man pushing the two-wheel trolley at A3, not the guide, stall
 * customer or S02 porter. Apply after the borrowed walking clip each frame. */
export function marketTrolleyPush(actor: T.Group, model: T.Object3D, cart: T.Object3D, left: Reach, right: Reach) {
  const grip = new T.Vector3();
  cart.scale.setScalar(.85);
  tipMarketTrolley(cart, 0, grip);
  // The bounds include asymmetric idle arms. Re-centre the boots between
  // the wheels and set them slightly back to clear the axle on toe-off.
  model.position.x += .045;
  model.position.z -= .03;
  const spine = model.getObjectByName("spine_01");
  const roll = new T.Quaternion(), local = new T.Quaternion();
  const inverse = new T.Quaternion(), world = new T.Quaternion();
  const point = new T.Vector3();
  let lift = 0;

  function hand(side: "l" | "r", reach: Reach) {
    const sign = side === "l" ? 1 : -1;
    const wrist = model.getObjectByName("hand_" + side);
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(-.10, -.085 * sign, .08 * sign));
    // Derive the grip from Alan's bind hand, not Mixamo's swinging fingers.
    // The thumb opposes the four fingers; all curls are in wrist space.
    const curls: { bone: T.Object3D; rotation: T.Quaternion }[] = [];
    if (wrist) for (const finger of ["index", "middle", "ring", "pinky", "thumb"]) {
      for (let i = 1; i <= 3; i++) {
        const bone = model.getObjectByName(finger + "_0" + i + "_" + side);
        if (!bone?.parent) continue;
        const pose = bone.quaternion.clone();
        if (finger !== "thumb") {
          bone.parent.getWorldQuaternion(local).invert().multiply(wrist.getWorldQuaternion(world));
          const axis = new T.Vector3(0, 0, 1).applyQuaternion(local);
          pose.premultiply(roll.setFromAxisAngle(axis, -sign * [0, .44, .54, .38][i]));
        }
        curls.push({ bone, rotation: pose });
      }
    }
    return () => {
      for (const c of curls) c.bone.quaternion.copy(c.rotation);
      // The contact is at the palm, not the wrist joint.
      reach(actor.localToWorld(point.set(sign * .165, grip.y + .060, grip.z - .077)));
      if (wrist?.parent) {
        wrist.parent.getWorldQuaternion(inverse).invert();
        wrist.quaternion.copy(inverse).multiply(world).multiply(rotation);
      }
    };
  }
  const pushLeft = hand("l", left), pushRight = hand("r", right);
  return (dt: number, rolling: boolean) => {
    if (dt <= 0) return;
    lift = T.MathUtils.clamp(lift + (rolling ? 1 : -1) * dt / .42, 0, 1);
    tipMarketTrolley(cart, lift, grip);
    actor.getWorldQuaternion(world);
    if (spine?.parent) {
      spine.parent.getWorldQuaternion(inverse).invert().multiply(world);
      // Lean over the parked grips; ease back as the grips come toward him.
      roll.setFromAxisAngle(pushAxis, .333 + 1.04 * cart.rotation.x);
      local.copy(inverse).multiply(roll).multiply(inverse.invert());
      spine.quaternion.premultiply(local);
    }
    pushLeft();
    pushRight();
  };
}
