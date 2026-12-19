import type { Point } from './geometry';
import type { Place } from './galleryPeople';

type Clear = (x: number, z: number) => boolean;
type Leg = { end: Point; distance: number; yaw: number };
const separation = 0.69;
const turnDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function canRoamMall(place: Place) {
  return ['walk', 'browse', 'queue', 'talk', 'chat'].includes(place.role) &&
    place.asset !== 'cashier-vy' && place.asset !== 'server-an';
}

function chooseLeg(x: number, z: number, yaw: number, recent: Point[], clear: Clear, random: () => number): Leg | undefined {
  // Sample directions, not a list of destinations. Short clear legs can carry
  // a shopper around the next corner before they choose their next direction.
  const offset = random() * Math.PI * 2;
  let best: Leg | undefined, score = -Infinity;
  for (let i = 0; i < 12; i++) {
    const angle = offset + i * Math.PI / 6;
    const dx = Math.sin(angle), dz = Math.cos(angle);
    const reach = 2.8 + 5.2 * random();
    const probes = Math.ceil(reach / 0.14), spacing = reach / probes;
    let distance = 0;
    for (let j = 1; j <= probes; j++) {
      const step = j * spacing;
      if (!clear(x + dx * step, z + dz * step)) break;
      distance = step;
    }
    if (distance < 1.25) continue;
    const end: Point = [x + dx * distance, z + dz * distance];
    const revisiting = recent.some(([a, b]) => Math.hypot(a - end[0], b - end[1]) < 1.35);
    const value = random() * 4 + Math.min(distance, 5) * 0.45
      + 0.9 * Math.cos(turnDelta(yaw, angle)) - (revisiting ? 3.5 : 0);
    if (value > score) {
      score = value;
      best = { end, distance, yaw: angle };
    }
  }
  return best;
}

export function createMallRoaming(start: Point, facing: number, clear: Clear, random = Math.random) {
  let [x, z] = start;
  let yaw = facing, speed = 0, travel = 0;
  let wait = 0.4 + 2.8 * random(), idleYaw = yaw, stalled = 0, serial = 0;
  let leg: Leg | undefined;
  const recent: Point[] = [start];
  function pause(seconds: number, look: number) {
    leg = undefined;
    speed = 0;
    stalled = 0;
    wait = seconds;
    idleYaw = look;
  }
  return {
    tick(dt: number, player: Point, occupied: (x: number, z: number, fromX: number, fromZ: number) => boolean) {
      dt = Math.max(0, Math.min(dt, 0.1));
      if (!leg) {
        wait -= dt;
        if (wait <= 0) {
          leg = chooseLeg(x, z, yaw, recent, clear, random);
          if (leg) { serial++; travel = 0; }
          else wait = 1.5 + 1.5 * random();
        }
      }
      if (leg) {
        const angle = turnDelta(yaw, leg.yaw);
        yaw += Math.max(-3.8 * dt, Math.min(3.8 * dt, angle));
        if (Math.abs(angle) <= 0.09) {
          const distance = leg.distance, remaining = distance - travel;
          const nextSpeed = Math.min(1.05, speed + 2.3 * dt, Math.sqrt(4.6 * remaining));
          const step = Math.min(remaining, nextSpeed * dt);
          const nx = x + Math.sin(leg.yaw) * step, nz = z + Math.cos(leg.yaw) * step;
          const before = Math.hypot(x - player[0], z - player[1]);
          const after = Math.hypot(nx - player[0], nz - player[1]);
          if (!clear(nx, nz) || (after < separation + 0.16 && after < before) || occupied(nx, nz, x, z)) {
            speed = 0;
            stalled += dt;
            if (stalled > 1.35) pause(0.3 + 0.9 * random(), yaw);
            return { x, z, yaw, speed, travel, distance, serial, idle: !leg };
          }
          stalled = 0;
          x = nx;
          z = nz;
          travel += step;
          speed = nextSpeed;
          if (step >= remaining) {
            recent.push(leg.end);
            if (recent.length > 4) recent.shift();
            const linger = random() < 0.33;
            pause(linger ? 2.6 + 4 * random() : 0.12 + 0.62 * random(), yaw + (random() - 0.5) * (linger ? 1.9 : 0.7));
          }
          return { x, z, yaw, speed, travel, distance, serial, idle: !leg };
        }
      } else yaw += Math.max(-1.25 * dt, Math.min(1.25 * dt, turnDelta(yaw, idleYaw)));
      return { x, z, yaw, speed: 0, travel, distance: leg?.distance, serial, idle: !leg };
    },
  };
}
