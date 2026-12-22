import { MathUtils } from "three";

// Both cameras and testers consume this same trajectory of already-resolved
// positions. Travel is applied once by the presenter. Walk speed matches Room.
export function reviewPath(hz = 30, peak = 1.25) {
  const ease = MathUtils.smootherstep,
    dt = 1 / hz;
  let x = 1.9,
    z = 1.65,
    travel = 0;
  return Array.from({ length: Math.round(8 * hz) }, (_, i) => {
    const t = i / hz;
    const speed = peak * ease(t, 0.48, 1.01) * (1 - ease(t, 5.96, 6.65));
    const yaw = 1.396 - 1.31 * ease(t, 3.02, 4.7) + 0.57 * ease(t, 6.17, 6.97);
    x += Math.sin(yaw) * speed * dt;
    z += Math.cos(yaw) * speed * dt;
    travel += speed * dt;
    return { i, t, x, z, yaw, dt, speed, travel };
  });
}
