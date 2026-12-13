import type { Point } from "./boarding";

// A3 frontage -> main gate -> between the gate plinth and roof post -> dry goods
// aisle -> approach the weigher from the east. The live hall test samples the
// entire centreline against buildChoLon's solid geometry in both directions.
const path = [
  [-18.35, -130], [-18.35, -135.25], [-18.54, -135.77], [-19.15, -136],
  [-25.25, -136], [-25.92, -136.24], [-26.2, -136.95], [-26.2, -140.22],
  [-26.55, -140.84], [-27.24, -141.06], [-44.88, -141.06],
  [-45.68, -141.36], [-46, -142.02], [-46, -144.42],
] as const;

let length = 0;
const legs = path.slice(1).map(([x, z], i) => {
  const [x0, z0] = path[i];
  const distance = Math.hypot(x - x0, z - z0);
  length += distance;
  return { x, z, dx: (x - x0) / distance, dz: (z - z0) / distance, end: length };
});
export const MARKET_GUIDE_LENGTH = length;
export const MARKET_GUIDE_SPEED = 1.19;
export const CART_CROSSING_X = -32.85;
export const CART_CROSSING_Z = -141.06;

function clampMetres(value: number) {
  return Number.isFinite(value) ? Math.max(0, Math.min(value, MARKET_GUIDE_LENGTH)) : 0;
}

export function marketGuidePoint(metres: number): Point {
  const s = clampMetres(metres);
  const leg = legs.find(l => s <= l.end)!;
  return { x: leg.x + (s - leg.end) * leg.dx, z: leg.z + (s - leg.end) * leg.dz };
}

export interface MarketGuideState extends Point {
  metres: number;
  arrived: boolean;
  strayed: boolean;
}

export function marketGuideAt(distance = 0): MarketGuideState {
  const metres = clampMetres(distance);
  return { ...marketGuidePoint(metres), metres, arrived: metres === MARKET_GUIDE_LENGTH, strayed: false };
}

/** One call per separation. A new call requires both catching up and waiting for the cooldown. */
export function createMarketGuide(savedMetres = 0) {
  let state = marketGuideAt(savedMetres);
  let nextCall = 0;
  let called = false;
  return {
    current: () => state,
    step(dt: number, time: number, player: Point, returning: boolean, blocked: (p: Point) => boolean) {
      const distance = Math.hypot(player.x - state.x, player.z - state.z);
      const strayed = !returning && distance > (state.strayed ? 3.15 : 5.8);
      const call = strayed && !called && time >= nextCall && distance < 19;
      if (!strayed) called = false;
      if (call) {
        called = true;
        nextCall = time + 18;
      }
      // No catch-up jumps after backgrounding the tab. Slow to give Alex time to catch up.
      const speed = returning ? -MARKET_GUIDE_SPEED : strayed ? 0 : distance > 4.5 ? .86 : MARKET_GUIDE_SPEED;
      const step = speed * Math.max(0, Math.min(.1, dt));
      const target = marketGuideAt(state.metres + step);
      const moving = target.metres !== state.metres && !blocked(target);
      if (moving) state = target;
      state.strayed = strayed;
      const look = !strayed && (returning ? state.metres > 0 : !state.arrived)
        ? marketGuidePoint(state.metres + (returning ? -.54 : .54))
        : player;
      return { state, call, look, speed: moving ? Math.abs(speed) : 0 };
    },
  };
}
