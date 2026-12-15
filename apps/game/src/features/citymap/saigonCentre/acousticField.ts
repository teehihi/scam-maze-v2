import { borderDistance, clamp, includes, point, project, sides, type Bay } from './geometry';
import { GARDEN_LEVEL, gardenGate, gardenOpening } from './gardenPlan';
import type { CentreMotion } from './motion';
import { ATRIUM, CAB_DEPTH, FLIGHTS, GROUND, LEVELS, ORIGIN_X, ORIGIN_Z, STREET, TERRACE, nearestDeck } from './plan';
import { programme, type Space, type Use } from './programme';
import { interiorScheme } from './shopStyles';
import { Finish } from './atelier';
import { waveUnit, waveSeam } from './sushiPlan';
import { insideCentreLot } from './site';

type Feet = { x: number; y: number; z: number };
type Surface = 'stone' | 'wood' | 'carpet' | 'metal' | 'paving';
type Room = 'threshold' | 'car' | 'garden' | 'atrium' | 'gallery' | 'shop' | 'dining' | 'washroom';
export interface AcousticField {
  room: Room;
  surface: Surface;
  street: number;
  air: number;
  crowd: number;
  crockery: number;
  tail: number;
  stairs: number;
  pan: number;
  motor: number;
  door: number;
}

const dining = new Set<Use>(['grill', 'sushi', 'noodles', 'dining', 'court', 'tea', 'cafe', 'dessert', 'bakery']);
const rim = sides(ATRIUM);
const finishes = new WeakMap<Space, Surface>();
function floorMaterial(s: Space | undefined, x: number, z: number): Surface {
  if (!s || s.use === 'core' || s.use === 'wc') return 'stone';
  if (s.form === 'portal') return 'wood';
  if (s.id === waveUnit) {
    const [u, v] = project(s.front, x, z);
    return v < waveSeam(u) ? 'stone' : 'wood';
  }
  const known = finishes.get(s);
  if (known) return known;
  const floor = interiorScheme(s).floor;
  const material = typeof floor === 'number' ? Finish.stone : floor.finish;
  const kind = material === Finish.carpet ? 'carpet' : material === Finish.wood ? 'wood' : 'stone';
  finishes.set(s, kind);
  return kind;
}
const carIsMoving = (mode: string) => mode === 'opening' || mode === 'closing';

// Resolve from the same deck, portal and door data as collision. No render
// resources, shop meshes or character models are required for a saved arrival.
export function acousticField(
  feet: Feet,
  yaw: number,
  hour: number,
  motion: CentreMotion,
): AcousticField | undefined {
  if (!insideCentreLot(feet.x, feet.z) || feet.y < LEVELS[0].y - 0.5 || feet.y > LEVELS[6].soffit) return;
  const x = feet.x - ORIGIN_X,
    z = feet.z - ORIGIN_Z,
    y = feet.y,
    deck = nearestDeck(y);
  const indoors = includes(deck.outline, x, z);
  const garden = deck === GARDEN_LEVEL && includes(TERRACE, x, z);
  let leak = 0,
    door = 0;
  const portal = (b: Bay, width: number, amount: number) => {
    const [u, v] = project(b, x, z);
    const distance = Math.hypot(v, Math.max(0, Math.abs(u) - width / 2));
    if (distance >= 5) return;
    const near = clamp(1 - distance / 5);
    leak = Math.max(leak, near * amount);
    if (amount > 0 && amount < 1) door = Math.max(door, near);
  };
  if (deck === GROUND) for (const gate of motion.doors) portal(gate.line, gate.opening, gate.amount);
  if (deck === GARDEN_LEVEL) portal(gardenGate, gardenOpening, motion.garden.amount);
  if (!indoors && !garden && !leak && !door) return;
  const activity = hour < 8 || hour >= 22 ? 0.18 : hour < 10 ? 0.58 : hour >= 17 && hour < 21 ? 1 : 0.86;
  if (!indoors || garden) {
    return {
      room: garden ? 'garden' : 'threshold',
      surface: 'paving',
      street: garden ? 0.27 : 1 - leak * 0.32,
      air: leak * 0.52,
      crowd: (garden ? 0.16 : 0) + leak * 0.33 * activity,
      crockery: 0,
      tail: 0.064,
      stairs: 0,
      pan: 0,
      motor: 0,
      door,
    };
  }
  for (const { bay, lift } of motion.cars) {
    if (Math.abs(y - lift.y) > 0.45) continue;
    const [u, v] = project(bay, x, z);
    if (Math.abs(u) < bay.width / 2 && v > 0 && v < CAB_DEPTH) {
      return {
        room: 'car',
        surface: 'stone',
        street: 0,
        air: 0.38,
        crowd: activity * (0.05 + 0.4 * lift.door),
        crockery: 0,
        tail: 0.075,
        stairs: 0,
        pan: 0,
        motor: lift.mode === 'travel' ? 1 : 0,
        door: carIsMoving(lift.mode) ? 0.8 : 0,
      };
    }
    if (carIsMoving(lift.mode)) door = Math.max(door, clamp(1 - Math.hypot(u, v) / 5));
  }
  let stairs = 0,
    pan = 0,
    onStep = false;
  for (const f of FLIGHTS) {
    if (y < f.deck.y - 0.8 || y > f.deck.nextY + 0.8) continue;
    const [u, v] = project(f.bank, x, z);
    const [s, h] = f.at(f.distance(clamp(u, -f.half, f.half)));
    const across = clamp(v, -1.4, 1.4);
    const range = Math.hypot(u - s, v - across, 1.36 * (y - h));
    if (range < 0.35 && Math.abs(v) > 0.25 && Math.abs(v) < 1.44) onStep = true;
    const level = clamp(1 - range / 8) ** 2;
    if (level <= stairs) continue;
    stairs = level;
    const [sx, sz] = point(f.bank, s, across);
    // Camera forward is (-sin yaw, -cos yaw). Positive pan is to its right.
    pan = clamp(((sx - x) * Math.cos(yaw) - (sz - z) * Math.sin(yaw)) / Math.max(1, range), -0.94, 0.94);
  }
  const unit = programme(deck).find((s) => s.form !== 'island' && includes(s.plan, x, z));
  const diningRoom = unit && dining.has(unit.use);
  const wc = unit?.use === 'wc';
  const shop = unit?.form === 'shop';
  let reach = 0;
  if (deck.index >= STREET) {
    if (includes(ATRIUM, x, z)) reach = 1;
    else for (const edge of rim) reach = Math.max(reach, clamp(1 - borderDistance(edge, x, z) / 10));
  }
  const room: Room = wc ? 'washroom' : diningRoom ? 'dining' : shop ? 'shop' : reach > 0.25 ? 'atrium' : 'gallery';
  const food = deck.index === 0 || deck.index === 6;
  const surface: Surface = onStep ? 'metal' : floorMaterial(unit, x, z);
  return {
    room,
    surface,
    street: deck === GROUND ? 0.06 + leak * 0.58 : deck === GARDEN_LEVEL ? 0.015 + 0.23 * leak : 0.009,
    air: wc ? 0.86 : shop ? 0.48 : 0.68,
    crowd: activity * (wc ? 0.085 : diningRoom ? 1 : shop ? 0.37 : food ? 0.73 : 0.48 + 0.23 * reach),
    crockery: activity * (diningRoom ? 1 : food && !wc && !shop ? 0.21 : 0),
    tail: wc ? 0.28 : shop ? 0.13 : diningRoom ? 0.2 : 0.29 + 0.46 * reach,
    stairs,
    pan,
    motor: 0,
    door,
  };
}
