import { Euler, MathUtils, Quaternion, Vector3, type Object3D, type SkinnedMesh } from "three";
import { angle, along, facing, floorAt, leg as makeLeg, smooth } from "./createAlexGait";
import { jeansCycle, jeansDuration, sampleAlexStep, type AlexWalkKey } from "./alexJeansCycle";
import { createAlexWalkHands } from "./createAlexWalkHands";

interface WalkOptions {
  cycle?: readonly AlexWalkKey[];
  duration?: number;
  relaxed?: boolean;
}

/** Tee's walk on the original Alex. Room positions supply all root travel.
 * The file-based rehearsal passes its own fit and the earlier hand pose. */
export function createAlexJeansWalk(actor: Object3D, options: WalkOptions = {}) {
  const hands = options.relaxed === false ? undefined : createAlexWalkHands(actor);
  const profile = (id: number, u: number) =>
    sampleAlexStep(options.cycle ?? jeansCycle, options.duration ?? jeansDuration, id, u);
  const node = (n: string) => actor.getObjectByName(n)!;
  const hip = node("pelvis"),
    feet = [makeLeg(actor, 1), makeLeg(actor, -1)];
  const joints = ["spine_03", "neck_01", "head"].map((n) => ({
    joint: node(n),
    base: node(n).quaternion.clone(),
  }));
  const body = node("Body") as SkinnedMesh,
    lashes = node("Lashes") as SkinnedMesh;
  const clamp = MathUtils.clamp;
  const V = () => new Vector3();
  const last = V(),
    velocity = V(),
    anchor = [V(), V()],
    start = V(),
    aim = V();
  let initial = false,
    clock = 0,
    heading = 0,
    weight = 0,
    drive = 0,
    attention = 0,
    arm = 0;
  let startDrive = 0,
    mover = -1,
    next = 0,
    u = 0,
    startYaw = 0,
    duration = 0,
    profileSample = profile(0, 0),
    previousHeight = 0;
  const yawFoot = (i: number) => heading + feet[i].sign * 0.084;
  const position = (p: Vector3, i: number, amplitude: number) =>
    p.clone().add(along(heading, (0.104 - 0.033 * amplitude) * feet[i].sign));
  const supportPoint = (a: Vector3, leg: ReturnType<typeof makeLeg>, pitch: number, clearance: number) => {
    // Rotate the ankle about the actual heel or toe contact, not its central pivot.
    const co = Math.cos(pitch),
      si = Math.sin(pitch);
    // Support distances in metres from the local ankle to the heel, ball
    // and toe vertices on both Alex feet. Keep a 0.2 mm floor clearance.
    const front = pitch > 0,
      pivot = front ? 0.18248 : -0.03219;
    const h = front ? 0.06945 : 0.07002;
    const y = Math.max(
      0.07115,
      0.07002 * co - 0.03219 * si,
      0.06782 * co - 0.04101 * si,
      0.0711 * co + 0.12388 * si,
      0.07037 * co + 0.16974 * si,
      0.06945 * co + 0.18248 * si,
      0.06803 * co + 0.1881 * si,
    );
    leg.target.copy(a).addScaledVector(facing(leg.yaw), pivot * (1 - co) + h * si);
    leg.target.y = floorAt(a) + y + 0.0002 + clearance;
  };
  function advance(x: number, z: number, yaw: number, dt: number, listening: boolean) {
    const p = new Vector3(x, 0, z);
    if (!initial || p.distanceTo(last) > 0.6) {
      initial = true;
      heading = yaw;
      last.copy(p);
      velocity.setScalar(0);
      mover = -1;
      next = 0;
      u = 0;
      previousHeight = 0;
      drive = 0;
      weight = 0;
      arm = 0;
      attention = 0;
      profileSample = profile(0, 0);
      clock = 0;
      for (let i = 0; i < 2; i++) {
        anchor[i].copy(position(p, i, 0));
        feet[i].yaw = yawFoot(i);
      }
    }
    clock += dt;
    const dp = p.clone().sub(last);
    last.copy(p);
    velocity.lerp(dp.divideScalar(Math.max(0.001, dt)), 1 - Math.exp(-dt * 20)).clampLength(0, 2.1);
    const speed = velocity.length();
    const turning = angle(yaw - heading);
    heading += clamp(turning * (1 - Math.exp(-dt * 12)), -5 * dt, 5 * dt);
    const lead = clamp(angle(yaw - heading), -0.55, 0.55);
    drive += (MathUtils.smoothstep(speed, 0.05, 1.17) - drive) * (1 - Math.exp(-dt * 10));
    if (mover < 0) {
      const score = feet.map(
        (f, i) =>
          position(p, i, drive).addScaledVector(velocity, 0.11).distanceTo(anchor[i]) +
          0.1 * Math.abs(angle(yawFoot(i) - f.yaw)),
      );
      const i = score[next] + 0.06 >= score[1 - next] ? next : 1 - next;
      if (speed > 0.18 || score[i] > 0.054) {
        startDrive = drive;
        mover = i;
        next = 1 - i;
        u = 0;
        startYaw = feet[i].yaw;
        start.copy(anchor[i]);
        aim.copy(start);
        const supportDistance = anchor[next].clone().sub(p).dot(velocity.clone().normalize());
        duration = speed > 0.22 ? clamp((supportDistance + 0.328) / speed, 0.245, 0.56) : 0.31;
      }
    }
    let sway = 0;
    const toe = [0, 0],
      rise = [0, 0];
    if (mover >= 0) {
      const f = feet[mover],
        support = feet[next];
      const half = clamp(0.22 + 0.088 * speed, 0.18, 0.335);
      const lag = p.clone().sub(anchor[next]).dot(velocity.clone().normalize());
      const remaining =
        speed > 0.32 ? clamp((half - lag) / speed + dt, dt, (1 - u) * duration * 1.2) : duration * (1 - u);
      const rate = Math.max(1 / duration, (1 - u) / Math.max(remaining, 0.0001));
      u = clamp(u + dt * rate, 0, 1);
      profileSample = profile(mover, u);
      const { roll, lift: clearance, progress } = profileSample;
      const stepStrength = MathUtils.smoothstep(speed, 0.1, 1.13);
      const travel = position(p, mover, drive);
      travel.addScaledVector(velocity, (1 - u) * duration + Math.min(0.259, half / Math.max(speed, 0.001)));
      const target = travel
        .sub(p)
        .clampLength(0, 0.238 + 0.052 * startDrive + 0.61 * Math.max(0, 0.92 - u))
        .add(p);
      if (u <= 0.18) aim.copy(target);
      else if (u < 0.92) aim.lerp(target, 1 - Math.exp(-dt * (21 + 55 * MathUtils.smoothstep(u, 0.42, 0.9))));
      const reach = clamp(aim.distanceTo(start) / 0.77, 0, 1);
      // Leave a double-support interval for toe release and heel loading.
      const swingTime = clamp((u - 0.08) / 0.84, 0, 1);
      const window = MathUtils.smoothstep(swingTime, 0, 0.24) * MathUtils.smoothstep(1 - swingTime, 0, 0.24);
      const time = smooth(swingTime) + 0.42 * drive * window * (progress - smooth(swingTime));
      anchor[mover].copy(start).lerp(aim, time);
      const yawEnd = yawFoot(mover) + 0.48 * lead;
      if (u <= 0.92) f.yaw = startYaw + angle(yawEnd - startYaw) * smooth(swingTime);
      const air = Math.sin(swingTime * Math.PI);
      toe[mover] = clamp(roll[mover], -0.2, 0.405) * drive;
      toe[next] = clamp(roll[next], -0.2, 0.405) * drive;
      if (Math.abs(toe[next]) < 0.035) toe[next] *= MathUtils.smoothstep(Math.abs(toe[next]), 0.012, 0.035);
      const arc = 0.028 + clamp(clearance[mover], 0, 0.084 * 0.13);
      // Leave the ground just before translating the foot. Finish the horizontal
      // transfer before loading the heel so the toes do not scrape at touchdown.
      const lift = Math.sin(Math.PI * clamp((u - 0.035) / 0.93, 0, 1));
      rise[mover] =
        lift * (0.58 + 0.42 * lift) * ((0.017 + 0.019 * reach) * (1 - stepStrength) + arc * stepStrength);
      sway = support.sign * air;
    }
    // Resolve height only after the swing leg has a position. Both anchors
    // remain in room coordinates, independent of actor and camera transforms.
    for (let i = 0; i < 2; i++) supportPoint(anchor[i], feet[i], toe[i], rise[i]);
    const state = profileSample;
    const gain = 1 - Math.exp(-dt * 18);
    weight += (sway - weight) * gain;
    const breath = Math.sin(clock * 1.62);
    arm += (clamp(state.swing, -1, 1) * drive - arm) * gain;
    attention += (Number(listening) - attention) * (1 - Math.exp(-dt * 3.5));
    hip.quaternion.setFromEuler(
      new Euler(
        state.tilt * drive,
        heading + state.turn * drive,
        state.lean * drive + 0.022 * weight,
        "YXZ",
      ),
    );
    hip.position.copy(p).add(along(heading, 0.021 * weight + 0.0018 * breath));
    // Keep the stance leg tall through mid-stride. Place the low point just
    // before heel loading, so the knee yields instead of staying crouched.
    const vertical = state.rise - 0.016 - 0.01 * Math.cos(2 * Math.PI * (u + 0.097));
    hip.position.y = 0.918 + floorAt(p) + drive * vertical;
    for (const f of feet) {
      const offset = f.thigh.position.clone().applyQuaternion(hip.quaternion);
      const s = hip.position.clone().add(offset).sub(f.target);
      const maxHeight = f.target.y - offset.y + Math.sqrt(Math.max(0.42, f.reach ** 2 - s.x ** 2 - s.z ** 2));
      hip.position.y -= 0.005 * Math.log1p(Math.exp((hip.position.y - maxHeight) / 0.005));
    }
    if (previousHeight) hip.position.y = Math.min(previousHeight + 0.282 * dt, hip.position.y);
    previousHeight = hip.position.y;
    const gaze = lead * 0.48 + 0.034 * Math.sin(clock * 1.04) + attention * 0.11;
    const nod = attention * (0.039 + 0.034 * Math.sin(clock * 3.6));
    const upper: [number, number, number][] = [
      [
        0.009 * breath + 0.019 * speed + state.chest * drive,
        state.twist * drive + lead * 0.28,
        0.015 * weight,
      ],
      [-0.033 + nod * 0.44, gaze * 0.44 - 0.025 * arm, -0.012 * weight],
      [-0.041 - 0.007 * breath + nod * 0.56, gaze * 0.56 - 0.022 * arm, -0.024 * attention],
    ];
    for (const [i, { joint, base }] of joints.entries())
      joint.quaternion.copy(base).multiply(new Quaternion().setFromEuler(new Euler(...upper[i], "YXZ")));
    const t = clock % 7.42;
    const blink = Math.min(Math.abs(t - 2.7), Math.abs(t - 6.81));
    for (const o of [body, lashes]) o.morphTargetInfluences![0] = smooth(Math.max(0, 1 - blink / 0.122));
    feet.forEach((f, i) => f.solve(hip, heading, arm, toe[i]));
    hands?.advance(dt, lead, drive);
    if (u === 1) mover = -1;
  }
  let lastYaw = 0;
  function update(x: number, z: number, yaw: number, dt: number, listening: boolean) {
    if (![x, z, yaw, dt].every(Number.isFinite) || dt < 0) return;
    if (!initial || dt > 0.2 || Math.hypot(x - last.x, z - last.z) > 0.6) {
      initial = false;
      hands?.reset();
      advance(x, z, yaw, 0, listening);
    } else if (dt > 0) {
      // Advance through the resolved displacement in small increments.
      const n = Math.ceil(dt * 120 - 1e-7);
      const x0 = last.x,
        z0 = last.z,
        dy = angle(yaw - lastYaw);
      for (let i = 1; i <= n; i++) {
        const a = i / n;
        advance(x0 + (x - x0) * a, z0 + (z - z0) * a, lastYaw + dy * a, dt / n, listening);
      }
    }
    lastYaw = yaw;
    hands?.pose(drive, arm);
    actor.updateMatrixWorld(true);
  }
  return {
    update,
    reset() {
      hands?.reset();
      initial = false;
    },
  };
}
