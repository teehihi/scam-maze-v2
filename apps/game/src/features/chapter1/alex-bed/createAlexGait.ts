import { Euler, MathUtils, Matrix4, Object3D, Quaternion, SkinnedMesh, Vector3 } from "three";

const up = new Vector3(0, 1, 0);
const angle = (r: number) => Math.atan2(Math.sin(r), Math.cos(r));
const turn = (r: number) => new Quaternion().setFromAxisAngle(up, r);
const facing = (r: number) => new Vector3(Math.sin(r), 0, Math.cos(r));
const along = (yaw: number, offset: number) => new Vector3(offset * Math.cos(yaw), 0, -offset * Math.sin(yaw));
const smooth = (t: number) => t * t * (3 - 2 * t);

function frame(link: Vector3, normal: Vector3) {
  const x = link.clone().normalize();
  const z = x.clone().cross(normal).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
}

function leg(actor: Object3D, sign: 1 | -1) {
  const side = sign === 1 ? "_l" : "_r";
  const bone = (name: string) => actor.getObjectByName(name + side)!;
  const thigh = bone("thigh"), calf = bone("calf"), foot = bone("foot");
  const a = calf.position.length(), b = foot.position.length();
  const normal = calf.position.clone().cross(foot.position);
  const bindUpper = frame(calf.position, normal).invert();
  const bindLower = frame(foot.position, normal).invert();
  const arm = bone("upperarm"), forearm = bone("lowerarm");
  const armRest = arm.quaternion.clone(), elbowRest = forearm.quaternion.clone();
  const target = new Vector3();
  return {
    sign, thigh, target, yaw: 0,
    reach: a + b - .003,
    solve(parent: Object3D, heading: number, swing: number, lift: number) {
      const axis = target.clone().sub(thigh.position.clone().applyQuaternion(parent.quaternion).add(parent.position));
      const d = MathUtils.clamp(axis.length(), Math.abs(a - b) + .0001, a + b - .0001);
      axis.normalize();
      const pole = facing(heading + .07 * sign).lerp(facing(this.yaw), .66);
      const side = pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      const x = (a * a - b * b + d * d) / (2 * d);
      const upper = axis.clone().multiplyScalar(x).addScaledVector(side, Math.sqrt(Math.max(0, a * a - x * x)));
      const lower = axis.multiplyScalar(d).sub(upper);
      const plane = upper.clone().cross(lower);
      const q1 = frame(upper, plane).multiply(bindUpper);
      const q2 = frame(lower, plane).multiply(bindLower);
      thigh.quaternion.copy(parent.quaternion).invert().multiply(q1);
      calf.quaternion.copy(q1).invert().multiply(q2);
      foot.quaternion.copy(q2).invert().multiply(turn(this.yaw))
        .multiply(new Quaternion().setFromEuler(new Euler(lift, 0, 0)));
      arm.quaternion.setFromEuler(new Euler(sign * swing * .25, 0, sign * Math.abs(swing) * .019)).multiply(armRest);
      forearm.quaternion.setFromEuler(new Euler(-Math.max(0, -sign * swing) * .11, 0, 0)).multiply(elbowRest);
    },
  };
}

// The existing woven rug sits 12 mm above the boards in apartment.ts.
function floorAt(p: Vector3) {
  const x = p.x + .4, z = p.z - .2;
  return Math.abs(.99755 * x - .06994 * z) < .8 && Math.abs(.06994 * x + .99755 * z) < 1.15 ? .012 : 0;
}

// The optional local walk comparison uses this same leg solve and floor.
export { angle, along, facing, floorAt, leg, smooth };

// Alex's heel, ball and toe depths in the foot joint's local Y/Z plane.
// Roll about the contact point instead of spinning a planted foot about its ankle.
const sole = [
  [-.041, .06783], [-.0322, .07003], [-.0152, .07002], [.0976, .07114],
  [.1239, .07111], [.1697, .07038], [.1825, .06946], [.1881, .06804],
] as const;
const clearance = .00025;
const soleHeight = (pitch: number) => {
  const c = Math.cos(pitch), s = Math.sin(pitch);
  let height = 0;
  for (const [z, down] of sole) height = Math.max(height, c * down + s * z);
  return height + clearance;
};
const flat = soleHeight(0);
const { clamp, smoothstep } = MathUtils;

// Integrate a smooth acceleration, short cruise and braking into heel strike.
function travelCurve(u: number) {
  const a = .226;
  const x = Math.min(u, 1 - u);
  const t = x / a;
  const s = (x < a ? a * t ** 3 * (1 - t * .5) : x - a * .5) / (1 - a);
  return u < .5 ? s : 1 - s;
}

type Foot = ReturnType<typeof leg>;

function ground(target: Vector3, yaw: number) {
  const forward = facing(yaw);
  target.y = flat + Math.max(floorAt(target),
    floorAt(target.clone().addScaledVector(forward, .17)),
    floorAt(target.clone().addScaledVector(forward, -.032)));
}

function swingFoot(foot: Foot, support: Foot, start: Vector3, goal: Vector3, startYaw: number,
  endYaw: number, heading: number, phase: number, straight: number, pivoting: number) {
  const strength = smoothstep(start.distanceTo(goal), .06, .83);
  const roll = Math.sin(Math.min(1, phase / .32) * Math.PI * .5) * (1 - smoothstep(phase, .32, .705));
  const heel = smoothstep(phase, .57, .884) * (1 - smoothstep(phase, .918, 1));
  const pitch = (.338 * roll - .177 * heel) * strength * straight;
  // Roll over the toes before translating. Stop translating before the heel loads.
  const u = travelCurve(clamp((phase - .076) / .826, 0, 1));
  foot.yaw = startYaw + angle(endYaw - startYaw) * u;
  foot.target.copy(start).lerp(goal, u);
  const pivot = pitch > 0 ? .183 : -.032;
  foot.target.addScaledVector(facing(foot.yaw), pivot * (1 - Math.cos(pitch)) + .07 * Math.sin(pitch));
  const arc = smoothstep(phase, 0, .29) * (1 - smoothstep(phase, .527, .963));
  foot.target.y += soleHeight(pitch) - flat + arc * (.016 + .016 * strength);
  const side = along(heading, foot.sign);
  const gap = foot.target.clone().sub(support.target).dot(side);
  const crossing = smoothstep(u, 0, .40) * (1 - smoothstep(u, .60, 1));
  foot.target.addScaledVector(side, crossing * (.165 - gap) * strength * straight * (1 - pivoting));
  // On a tight pivot, lift over the other foot when the sole segments approach.
  if (pivoting > 0) {
    const current = facing(foot.yaw), fixed = facing(support.yaw);
    let distance = 1;
    for (const a of [0, .075, .15]) {
      for (const b of [0, .075, .15]) {
        distance = Math.min(distance, Math.hypot(
          foot.target.x - support.target.x + current.x * a - fixed.x * b,
          foot.target.z - support.target.z + current.z * a - fixed.z * b,
        ));
      }
    }
    const close = 1 - smoothstep(distance, .074, .16);
    foot.target.y += close * .115 * Math.min(1, arc * 2) * pivoting;
  }
  return { pitch, sway: support.sign * Math.sin(Math.PI * phase) * (.31 + .69 * strength) };
}

/**
 * No locomotion track and no write access to the player. Follow resolved x/z, including
 * collisions, coasting and strafe. Only the airborne ankle is allowed to change its plant.
 */
export function createAlexGait(actor: Object3D) {
  const pelvis = actor.getObjectByName("pelvis")!;
  const chest = actor.getObjectByName("spine_03")!;
  const neck = actor.getObjectByName("neck_01")!;
  const head = actor.getObjectByName("head")!;
  const joints = [chest, neck, head].map(node => ({ node, base: node.quaternion.clone() }));
  const lids: number[][] = [];
  actor.traverse(node => {
    if (node instanceof SkinnedMesh && node.morphTargetInfluences?.length) lids.push(node.morphTargetInfluences);
  });
  const feet = [leg(actor, 1), leg(actor, -1)];
  const last = new Vector3(), velocity = new Vector3(), start = new Vector3(), goal = new Vector3();
  let height = 0, clock = 0, attention = 0, frameTime = 0, abrupt = 0;
  let initialized = false, heading = 0, lastYaw = 0, turnRate = 0;
  let step = -1, next = 0, phase = 0, canStep = true, duration = 0;
  let startYaw = 0, endYaw = 0, swing = 0, weight = 0, drive = 0;

  function initialize(x: number, z: number, yaw: number) {
    initialized = true;
    height = swing = weight = drive = turnRate = phase = abrupt = 0;
    step = -1;
    next = 0;
    heading = yaw;
    last.set(x, 0, z);
    velocity.setScalar(0);
    for (const foot of feet) {
      foot.yaw = heading + .095 * foot.sign;
      ground(foot.target.copy(last).add(along(heading, .104 * foot.sign)), foot.yaw);
    }
  }

  function advance(x: number, z: number, yaw: number, dt: number, listening: boolean, present: boolean) {
    clock += dt;
    const pos = new Vector3(x, 0, z);
    const delta = pos.clone().sub(last).divideScalar(Math.max(dt, .0001));
    last.copy(pos);
    velocity.lerp(delta, 1 - Math.exp(-dt * 32)).clampLength(0, 2);
    const speed = velocity.length();
    const rate = clamp(angle(yaw - heading) * 11, -3.6, 3.6);
    turnRate += (rate - turnRate) * (1 - Math.exp(-dt * 15));
    heading += rate * dt;
    const lead = clamp(angle(yaw - heading), -.63, .63);
    const direction = facing(heading);
    const forward = velocity.dot(direction);
    const stride = smoothstep(speed, .09, 1.15);
    const snap = smoothstep(Math.abs(angle(yaw - heading)), .325, .81);
    const pivoting = Math.max(snap, abrupt * smoothstep(Math.abs(turnRate), .18, 2));
    const straight = smoothstep(forward / Math.max(speed, .001), .25, .88);
    const across = velocity.dot(along(heading, 1));
    const sideways = (1 - snap) * smoothstep(Math.abs(across) / Math.max(.01, speed), .40, .98);
    // Period is seconds between landings. Limit step length to Alex’s reach.
    const walking = Math.min(.514 - speed * .066, (.44 + .113 * straight) / Math.max(.01, speed))
      - .015 * stride * Math.min(1.7, Math.abs(turnRate));
    const period = MathUtils.lerp(walking, Math.min(.334, .29 / Math.max(.01, speed)), sideways);
    const travel = Math.min(speed * period, .551);
    const reach = .471 * travel;
    const width = .104 - .034 * stride * straight + sideways * .387 * travel;
    if (dt && step < 0 && canStep) {
      const scores = feet.map(foot => {
        const dest = pos.clone().add(along(heading, foot.sign * width)).addScaledVector(velocity, .1);
        const deltaYaw = angle(heading + foot.sign * .095 - foot.yaw);
        return Math.hypot(dest.x - foot.target.x, dest.z - foot.target.z) + .115 * Math.abs(deltaYaw);
      });
      // During a sidestep, open the stance on the leading side before the other leg catches up.
      const sideStart = sideways > .75 && Math.abs(scores[0] - scores[1]) < .052;
      const i = sideStart ? (across > 0 ? 0 : 1)
        : scores[next] + .034 >= scores[1 - next] ? next : 1 - next;
      if (scores[i] > .036 || speed > .12) {
        step = i;
        next = 1 - i;
        start.copy(feet[i].target);
        startYaw = endYaw = feet[i].yaw;
        phase = 0;
        const leadFoot = feet[next].target.clone().sub(pos);
        const available = (.274 + leadFoot.dot(velocity) / Math.max(.001, speed)) / Math.max(.001, speed);
        const time = snap > .56 && speed > .4 ? .174
          : speed < .3 ? .294 - .074 * sideways
          : Math.min(period, Math.max(.235, dt + available));
        duration = Math.max(1, Math.round(time / frameTime)) * frameTime;
        goal.copy(start);
      }
    }

    let pitch = 0, sway = 0;
    if (step >= 0) {
      const foot = feet[step], support = feet[1 - step];
      // Time left until the standing hip would overtake its support. Resolve the
      // lateral offset separately so a change of direction cannot skip a step.
      const planted = support.target.clone().sub(pos).sub(along(heading, support.sign * .102));
      const lag = -planted.dot(velocity) / Math.max(speed, .001);
      const offset = planted.x ** 2 + planted.z ** 2 - lag ** 2;
      const room = Math.sqrt(Math.max(.02, .285 ** 2 - offset)) - lag;
      const tempo = Math.min(duration, .236 + .34 * speed);
      const toPlant = Math.min((1 - phase) * tempo, Math.max(0, room / Math.max(speed, .001)) + dt);
      phase = Math.min(1, phase + Math.min(dt * (5.3 + snap * 1.2), dt * (1 - phase) / Math.max(toPlant, .00001)));
      // Predict from the resolved displacement only. Never turn the incoming foot
      // once the heel is loaded, even if the camera keeps rotating at a stop.
      if (phase < .87) {
        const seconds = toPlant - dt + reach * (1 - pivoting * .38) / Math.max(.01, speed);
        const bend = clamp(turnRate * (seconds + .048), -.8, .8) * straight * (1 - pivoting);
        const aim = heading + lead * .86 + .67 * bend;
        endYaw = aim + foot.sign * (.095 - .046 * stride);
        const chord = velocity.clone().applyAxisAngle(up, .5 * bend);
        goal.copy(pos).addScaledVector(chord, seconds * (1 - bend * bend / 24))
          .add(along(yaw + (1 - pivoting) * turnRate * duration * (1 - phase), width * foot.sign));
        const side = along(heading + lead, foot.sign);
        const gap = goal.clone().sub(support.target).dot(side);
        goal.addScaledVector(side, Math.max(0, .148 - gap) * sideways * (1 - pivoting));
        if (pivoting > 0) {
          const offset = goal.clone().sub(support.target);
          const near = 1 - smoothstep(Math.abs(offset.dot(facing(endYaw))), .11, .29);
          const steer = along(endYaw, foot.sign);
          goal.addScaledVector(steer, clamp(.154 - offset.dot(steer), 0, .18) * near * pivoting);
        }
        ground(goal, endYaw);
      }
      ({ pitch, sway } = swingFoot(foot, support, start, goal, startYaw, endYaw, heading, phase, straight, pivoting));
      if (phase >= 1 - 1e-8) {
        step = -1;
        canStep = false;
      }
    }
    const gain = 1 - Math.exp(-dt * 22);
    const split = feet[0].target.clone().sub(feet[1].target).dot(direction);
    weight += (sway - weight) * gain;
    const armTarget = clamp(split / .54, -1, 1);
    const rhythm = feet[next].sign * Math.cos(Math.PI * (phase + .095));
    swing += (MathUtils.lerp(armTarget, rhythm, step < 0 ? 0 : drive * straight * .74) - swing) * gain;
    drive += (stride - drive) * (1 - Math.exp(-dt * 9));
    const breath = Math.sin(clock * 1.62);
    attention += (Number(listening) - attention) * (1 - Math.exp(-dt * 3.5));
    pelvis.quaternion.setFromEuler(new Euler(0, heading - .137 * swing, .023 * weight, "YXZ"));
    pelvis.position.copy(pos).add(along(heading, .02 * weight + .0014 * breath))
      .addScaledVector(direction, -.013 * drive * straight * Math.sin(2 * Math.PI * phase));
    // The hip rises over the support leg, then sinks into the next heel contact.
    const supportArc = Math.sin(Math.PI * (phase + .086)) ** 2;
    pelvis.position.y = .918 - .031 * drive * (1 - supportArc) + floorAt(pos);
    for (const foot of feet) {
      const offset = foot.thigh.position.clone().applyQuaternion(pelvis.quaternion);
      const d = pelvis.position.clone().add(offset).sub(foot.target);
      const limit = Math.sqrt(Math.max(.40, foot.reach ** 2 - d.x ** 2 - d.z ** 2));
      const ceiling = foot.target.y - offset.y + limit;
      pelvis.position.y -= .005 * Math.log1p(Math.exp((pelvis.position.y - ceiling) / .005));
    }
    if (height) pelvis.position.y = Math.min(pelvis.position.y, height + dt * .27);
    height = pelvis.position.y;
    if (!present) return;
    const headTurn = lead * .51 + .034 * Math.sin(clock * 1.04) + attention * .11;
    const nod = attention * (.039 + .034 * Math.sin(clock * 3.6));
    const adjust: [number, number, number][] = [
      [.009 * breath + .024 * speed, .195 * swing + lead * .28, .019 * weight],
      [-.033 + nod * .44, headTurn * .44 - .025 * swing, -.009 * weight],
      [-.041 - .007 * breath + nod * .56, headTurn * .56 - .022 * swing, -.024 * attention],
    ];
    joints.forEach(({ node, base }, i) => node.quaternion.copy(base)
      .multiply(new Quaternion().setFromEuler(new Euler(...adjust[i], "YXZ"))));
    const t = clock % 7.42;
    const blink = Math.min(Math.abs(t - 2.7), Math.abs(t - 6.81));
    for (const morph of lids) morph[0] = smooth(Math.max(0, 1 - blink / .122));
    feet.forEach((foot, i) => foot.solve(pelvis, heading, .794 * swing, step === i ? pitch : 0));
  }

  function update(x: number, z: number, yaw: number, dt: number, listening: boolean) {
    if (![x, z, yaw, dt].every(Number.isFinite) || dt < 0) return;
    if (!initialized || dt > .2 || Math.hypot(x - last.x, z - last.z) > .6) {
      initialize(x, z, yaw);
      advance(x, z, yaw, 0, listening, true);
    } else if (dt) {
      // Subdivide resolved travel, including turns, but only hand off the planted
      // ankle once per displayed frame. Solve the skeleton on the final substep.
      canStep = true;
      frameTime = dt;
      const count = Math.ceil(dt * 120 - 1e-7);
      const x0 = last.x, z0 = last.z, turnBy = angle(yaw - lastYaw);
      abrupt = Math.max(smoothstep(Math.abs(turnBy) / dt, 4.8, 10), abrupt - 1.6 * dt);
      for (let i = 1; i <= count; ++i) {
        const a = i / count;
        advance(x0 + (x - x0) * a, z0 + (z - z0) * a, lastYaw + turnBy * a, dt / count, listening, i === count);
      }
    }
    lastYaw = yaw;
    actor.updateMatrixWorld(true);
  }
  return { update, reset: () => { initialized = false; } };
}
