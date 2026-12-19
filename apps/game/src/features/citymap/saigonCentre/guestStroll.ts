import { MathUtils as M, type Group } from 'three';
import type { Place, Stroll } from './galleryPeople';
import { humanRig } from './guestPose';

// Both the small neighborhood rig and the unanimated gallery rigs face +Z.
// Solve in metres before the floor transform, keeping each stance foot fixed.
export function createGuestWalkPose(model: Group, place: Place, distance: number) {
  const { pos, pivot } = humanRig(model);
  const local = !!model.getObjectByName('RootHip');
  const look = local && pivot('Look');
  const rest = model.position.y;
  let steps = 0, stride = 0;
  function setDistance(length: number) {
    steps = 2 * Math.max(1, Math.round(length / 0.88));
    stride = Math.max(0.001, length / steps);
  }
  setDistance(distance);
  const legs = ['l', 'r'].map((side, i) => {
    const names = local
      ? ['Leg', 'Knee', 'Foot', 'Arm'].map((n) => side + n)
      : ['thigh_', 'calf_', 'foot_', 'upperarm_'].map((n) => n + side);
    const [hip, knee, foot, arm] = names.map(pivot);
    const a = pos(names[1]).sub(pos(names[0])),
      b = pos(names[2]).sub(pos(names[1]));
    const upper = Math.hypot(a.y, a.z),
      lower = Math.hypot(b.y, b.z);
    const u = Math.atan2(a.z, -a.y),
      v = Math.atan2(b.z, -b.y);
    let height = 0,
      z = 0;
    // A long stride or an asymmetric rest pose can exceed the reach
    // of a straight leg. Lower both hips together before solving.
    function reach(q: number) {
      const last = Math.floor((q + 0.5 - i) / 2) * 2 + i;
      const swing = M.smoothstep(q, Math.max(0, last + 0.5), Math.min(steps, last + 1.5));
      const target = M.lerp(Math.max(0, last), Math.min(steps, last + 2), swing);
      height = -a.y - b.y - 0.058 * Math.sin(Math.PI * swing);
      z = a.z + b.z + (target - q) * stride;
      return height - Math.sqrt(Math.max(0, (upper + lower) ** 2 - z * z));
    }
    function pose(drop: number, wave: number) {
      const down = height - drop;
      const bend = Math.acos(
        M.clamp((down * down + z * z - upper * upper - lower * lower) / (2 * upper * lower), -1, 1),
      );
      const angle = Math.atan2(z, down) + Math.atan2(lower * Math.sin(bend), upper + lower * Math.cos(bend));
      hip(u - angle);
      knee(v - u + bend);
      foot(angle - v - bend);
      arm((local ? 0.18 : 0) + wave * (i ? 0.12 : place.role === 'browse' ? -0.045 : -0.12));
    }
    return { reach, pose };
  });
  function tick(travel: number, time: number) {
    const q = travel / stride;
    const wave = Math.sin(Math.PI * q);
    const drop = Math.max(
      legs[0].reach(q),
      legs[1].reach(q),
      (0.018 + 0.021 * wave * wave) * M.smoothstep(Math.min(q, steps - q), 0, 0.45),
    );
    model.position.y = rest - drop;
    for (const leg of legs) leg.pose(drop, wave);
    if (look) look(0.035 + 0.02 * Math.sin(time * 1.8), 0.12 * Math.sin(time * 0.81 + place.x));
  }
  return { setDistance, tick };
}

export function guestStroll(root: Group, model: Group, p: Place, route: Stroll) {
  const dx = route.x - p.x,
    dz = route.z - p.z;
  const distance = Math.hypot(dx, dz),
    heading = Math.atan2(dx, dz);
  // Grounded clip speeds at B2 display height.
  const clipSpeed = p.asset === 'juno3' ? 1.29 : p.asset === 'rowan' ? 1.39 : 0;
  const pose = clipSpeed ? null : createGuestWalkPose(model, p, distance);
  let wait = route.delay,
    travel = 0,
    speed = 0,
    returning = false;
  let arrival = p.yaw;
  const turn = (a: number, b: number, t: number) =>
    a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * M.smoothstep(t, 0, 0.8);
  return {
    clipSpeed,
    tick(dt: number, px: number, pz: number, time: number) {
      const facing = heading + (returning ? Math.PI : 0);
      if (wait > 0) {
        wait = Math.max(0, wait - dt);
        const stop = returning ? heading + Math.PI / 2 : p.yaw;
        root.rotation.y = turn(turn(arrival, stop, route.dwell - wait), facing, 0.8 - wait);
      } else {
        const remaining = distance - travel;
        speed = Math.min(route.pace, speed + dt * 3, Math.sqrt(6 * remaining));
        const step = Math.min(remaining, speed * dt);
        const t = (travel + step) / distance;
        const x = p.x + dx * (returning ? 1 - t : t),
          z = p.z + dz * (returning ? 1 - t : t);
        const gap = Math.hypot(px - x, pz - z);
        if (gap < 0.94 && gap < Math.hypot(px - root.position.x, pz - root.position.z)) speed = 0;
        else {
          root.position.set(x, root.position.y, z);
          travel += step;
          if (step >= remaining) {
            returning = !returning;
            arrival = facing;
            wait = route.dwell;
            speed = travel = 0;
          }
        }
      }
      pose?.tick(travel, time);
      return speed;
    },
  };
}
