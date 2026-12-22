import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from "three";
import type { Engine } from "../../roomv2/game/engine";

type Inspection = Pick<NonNullable<Engine["inspect"]>, "id" | "from" | "t" | "dir">;

// Room-local coordinates. Keep the lens above the clear aisle and inside the walls.
// Both the standing mark and the pillow fit without a second cut on confirmation.
const eye = new Vector3(-1.34, 1.52, 1.19);
const target = new Vector3(1.28, .78, -.79);
const fixed = new PerspectiveCamera();
fixed.position.copy(eye);
fixed.lookAt(target);

/** Read the room's inspection clock. Never animate (or take ownership of) the player camera. */
export function createAlexBedCamera() {
  const origin = new Vector3();
  const rotation = new Quaternion();
  let fov = 68;
  const screen = new Vector3();
  // Extremes of the two poses that can cross the first-person transition.
  const ends = [
    new Vector3(.71, 1.80, -.89), new Vector3(.94, 1.80, -.65),
    new Vector3(.5, 0, -.59), new Vector3(.5, 0, -1.02),
    new Vector3(2.1, .94, -1.99), new Vector3(2.13, .79, .02),
  ];
  let entering: Inspection | null = null;
  let last = 0;

  function reset() {
    entering = null;
    last = 0;
  }

  function frame(camera: PerspectiveCamera, inspect: Inspection) {
    if (inspect.id !== "bed") return null;
    if (inspect.dir === 1 && entering !== inspect) {
      entering = inspect;
      // Room replaces 'from' with its internal ceiling pose on the way out.
      origin.copy(inspect.from.pos);
      rotation.copy(inspect.from.q);
      fov = inspect.from.fov;
    }
    if (!entering) return null;
    const ease = MathUtils.smootherstep(inspect.t, 0, 1);
    if (inspect.dir === 1) last = ease;
    // A partial Back reverses from the last displayed frame, including before inspect-ready.
    const u = inspect.dir === 1 ? last : last * (1 - ease);
    const halfHeight = Math.max(1.22, 1.09 / camera.aspect);
    const angle = 2 * MathUtils.radToDeg(Math.atan(halfHeight / eye.distanceTo(target)));
    camera.clearViewOffset();
    camera.up.set(0, 1, 0);
    camera.position.lerpVectors(origin, eye, u);
    // Level the horizon before narrowing the lens. Looking down at the near
    // mattress corner otherwise briefly puts the crown above the frame.
    camera.quaternion.slerpQuaternions(rotation, fixed.quaternion, 1 - (1 - u) ** 1.7);
    camera.fov = MathUtils.lerp(fov, angle, u ** 1.8);
    camera.updateProjectionMatrix();
    // The first-person position can be inside the standing body. Reveal it only
    // after the camera has cleared the mark, and hide it before returning there.
    if (u <= .77) return 0;
    if (u === 1) return 1;
    camera.updateMatrixWorld();
    let edge = 0;
    for (const point of ends) {
      screen.copy(point).project(camera);
      if (screen.z < -1 || screen.z > 1) return 0;
      edge = Math.max(edge, Math.abs(screen.x), Math.abs(screen.y));
    }
    return MathUtils.smoothstep(u, .77, .999) * (1 - MathUtils.smoothstep(edge, .92, .98));
  }

  return { frame, reset };
}
