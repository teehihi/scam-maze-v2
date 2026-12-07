export type BusTicketView = "offer" | "paid" | "insufficient";
export interface BusTicketPassenger { x: number; z: number; seated: boolean }

const FRONT = -3.63;
const WALK_SPEED = 1.12;

/** Scalar bus-local visit. Works even if the optional model is still downloading. */
export function createBusTicketVisit(payFare: () => boolean) {
  let active = false;
  let sinceDeparture = 0;
  let confirmation = 0;
  let cueAge = 0;
  let z = FRONT;
  let direction: 1 | -1 = 1;
  let walks = false;
  let view: BusTicketView | null = null;
  function step(dt: number, traveling: boolean, passenger: BusTicketPassenger | null) {
    if (!passenger) {
      active = false; sinceDeparture = confirmation = cueAge = 0; z = FRONT; view = null; walks = false; direction = 1;
      return;
    }
    if (dt <= 0 || !traveling) return;
    if (!active) active = true;
    sinceDeparture += dt;
    if (view) cueAge += dt;
    if (view === "paid") confirmation += dt;
    const target = view === "paid" && confirmation > 2.45 ? FRONT
      : Math.max(-3.23, Math.min(4.1, passenger.z - .38));
    const dz = target - z;
    walks = sinceDeparture >= 1.1 && Math.abs(dz) > .055;
    if (walks) {
      direction = dz < 0 ? -1 : 1;
      z += Math.sign(dz) * Math.min(Math.abs(dz), dt * WALK_SPEED);
    }
    if (!view && sinceDeparture >= 1.4 && (!walks || Math.abs(target-z) < .2) &&
        (passenger.seated || sinceDeparture >= 4.3)) { view = "offer"; cueAge = 0; }
  }
  return {
    step,
    pay() {
      if (!active || (view !== "offer" && view !== "insufficient")) return false;
      const paid = payFare();
      if (paid || view !== "insufficient") cueAge = 0;
      view = paid ? "paid" : "insufficient";
      return paid;
    },
    get view(): BusTicketView | null { return view === "paid" && confirmation > 2.8 ? null : view; },
    get cueAge() { return cueAge; },
    get z() { return z; },
    get direction() { return direction; },
    get walks() { return walks; },
    get visible() { return active; },
    get looksAtPassenger() { return view === "offer" || view === "insufficient" || (view === "paid" && confirmation < 2.45); },
  };
}
