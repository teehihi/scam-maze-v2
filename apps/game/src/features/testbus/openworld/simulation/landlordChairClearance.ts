import { LANDLORD_DESK as desk } from "./landlordFurniture";

type Requests = Readonly<{ drawer: number; door: number }>;
type Frame = Readonly<{ drawer: number; door: number; offsetZ: number }>;

// Desk-local metres. The asymmetric chair reaches 208 mm forward at the feet
// and 224.7 mm sideways at the seat piping. Reserve another 25 mm for motion.
const halfSeat = .225, frontFoot = .208, pad = .025;

function travelNeeded(x: number, z: number) {
  const left = x - halfSeat - pad, right = x + halfSeat + pad;
  if (right < desk.hingeX || left > desk.hingeX + desk.doorWidth) return { drawer: 0, door: 0 };
  const gap = desk.frontZ - (z + frontFoot + pad);
  // The door sweeps a quadrant, not the entire square behind the drawer.
  // Its edge comes closest to the chair at the nearest shared X coordinate.
  const dx = Math.max(0, left - desk.hingeX);
  const arc = Math.sqrt(Math.max(0, desk.doorWidth ** 2 - dx ** 2));
  return {
    drawer: Math.max(0, desk.drawerTravel - gap),
    door: Math.max(0, arc - gap),
  };
}

function ease(value: number, target: number, dt: number) {
  const remaining = (target - value) * Math.exp(-9 * dt);
  return Math.abs(remaining) < .0005 ? target : target - remaining;
}

/**
 * Supply the chair's REST centre relative to the desk, in their shared axes.
 * Apply offsetZ from rest to the seated rig, chair and its contact shadows,
 * not to the desk. No scene mutations, world coordinates or animation clock.
 */
export function createLandlordChairClearance(chairX = .22, chairZ = -.561) {
  const travel = travelNeeded(chairX, chairZ);
  let shown: Frame = { offsetZ: 0, drawer: 0, door: 0 };
  function update(dt: number, requests: Requests): Frame {
    if (!(dt > 0)) return shown;
    const { offsetZ, drawer, door } = shown;
    const wantsDrawer = requests.drawer > 0, wantsDoor = requests.door > 0;
    const retreat = Math.max(wantsDrawer ? travel.drawer : 0, wantsDoor ? travel.door : 0);
    const short = -offsetZ < retreat;
    if (drawer === 0 && door === 0) {
      const home = !wantsDrawer && !wantsDoor && offsetZ < 0;
      if (short || home) {
        // Do not start a hinge or slide on a frame that also moves the seat.
        const step = .67 * dt;
        const z = short ? Math.max(-retreat, offsetZ - step) : Math.min(0, offsetZ + step);
        return shown = { offsetZ: z, drawer: 0, door: 0 };
      }
    }
    // A new request can need more room while the other part is halfway out.
    // Retract it first; keep both requests pending and reopen once safe.
    const nextDrawer = short || !wantsDrawer ? 0 : 1;
    const nextDoor = short || !wantsDoor ? 0 : 1;
    if (drawer === nextDrawer && door === nextDoor) return shown;
    return shown = {
      offsetZ,
      drawer: ease(drawer, nextDrawer, dt),
      door: ease(door, nextDoor, dt),
    };
  }
  return { update };
}
