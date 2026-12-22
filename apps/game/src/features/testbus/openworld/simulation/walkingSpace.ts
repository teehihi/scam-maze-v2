/** Horizontal foot positions in world metres. A walker may only change its own step. */
export interface WalkingBody {
  x: number;
  z: number;
  radius: number;
}

export const WALKER_RADIUS = 0.34;
export const PLAYER_RADIUS = 0.26;

/**
 * Fraction of a proposed step before the first circle contact. Sweeping the
 * whole segment also handles glancing hits between two valid endpoints.
 * A late spawn or a restored overlap may walk out, never further in.
 */
export function stepFraction(
  x: number, z: number, dx: number, dz: number,
  otherX: number, otherZ: number, gap: number,
): number {
  const ox = otherX - x, oz = otherZ - z;
  const toward = ox * dx + oz * dz;
  if (toward <= 0) return 1;
  const outside = ox * ox + oz * oz - gap * gap;
  if (outside <= 0) return 0;
  const lengthSq = dx * dx + dz * dz;
  const discriminant = toward * toward - lengthSq * outside;
  if (discriminant <= 0) return 1;
  return Math.min(1, outside / (toward + Math.sqrt(discriminant)));
}

export function clearFraction(
  from: WalkingBody, dx: number, dz: number, nearby: readonly WalkingBody[], buffer = 0,
): number {
  let fraction = 1;
  for (const body of nearby) {
    fraction = Math.min(fraction, stepFraction(
      from.x, from.z, dx, dz, body.x, body.z, from.radius + body.radius + buffer,
    ));
  }
  return fraction;
}

// Both walkers try their own right first, so head-on traffic splits into
// opposite lanes. Prefer the smaller turn when one side is already clear.
const turns = [30, -30, 50, -50, 70, -70, 90, -90].map(degrees => {
  const angle = degrees * Math.PI / 180;
  return { cos: Math.cos(angle), sin: Math.sin(angle) };
});

/** Steer early, then let the caller check the actual smoothed step as well. */
export function passingVelocity(
  from: WalkingBody, vx: number, vz: number, nearby: readonly WalkingBody[],
  walkable: (x: number, z: number) => boolean, goalDistance: number,
) {
  const speed = Math.hypot(vx, vz);
  if (speed < 1e-5) return { vx, vz };
  // Someone beyond the waypoint should not trigger an early detour.
  const look = Math.min(goalDistance, 1.3, 0.65 + speed * 0.5) / speed;
  if (clearFraction(from, vx * look, vz * look, nearby, 0.1) === 1) return { vx, vz };
  for (const { cos, sin } of turns) {
    const sx = vx * cos - vz * sin, sz = vx * sin + vz * cos;
    const dx = sx * look, dz = sz * look;
    // Check a full stride ahead for people. A turn need only fit the next
    // part of the sidewalk, since its tangent changes with each step.
    if (clearFraction(from, dx, dz, nearby, 0.1) === 1 &&
        walkable(from.x + dx / 3, from.z + dz / 3)) {
      return { vx: sx, vz: sz };
    }
  }
  return { vx: 0, vz: 0 };
}
