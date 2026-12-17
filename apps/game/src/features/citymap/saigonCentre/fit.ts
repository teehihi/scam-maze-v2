import { lowlandsUnit } from './lowlands';
import { clamp, point, side, type Bay, type Point } from './geometry';
import { type Deck } from './plan';
import { programme, type Space, type Use } from './programme';
import { gardenBoundary, GARDEN_LEVEL, outdoorSeats, teaReturn } from './gardenPlan';
import { wavePlan, waveUnit } from './sushiPlan';
import { gogiHouseUnit, gogiPlan } from './gogiPlan';
import { COLUMNS } from './structure';

export type Fitting =
  | 'cash'
  | 'sales'
  | 'counter'
  | 'cart'
  | 'wall'
  | 'rail'
  | 'cabinet'
  | 'plinth'
  | 'bed'
  | 'table'
  | 'booth'
  | 'host'
  | 'seat'
  | 'mannequin'
  | 'wash'
  | 'cubicle'
  | 'plant'
  | 'pod'
  | 'screen'
  | 'tree'
  | 'planter'
  | 'directory'
  | 'banquette'
  | 'kitchen';
export type Placement = { b: Bay; depth: number; round?: boolean };
export type Item = Placement & { kind: Fitting; number: number; use: Use };
export type Partition = Placement & { kind: 'back' | 'side' | 'window' | 'service' | 'privacy' };
export type Room = { s: Space; walls: Partition[]; items: Item[] };
export const catering = (u: Use) =>
  u === 'grill' ||
  u === 'noodles' ||
  u === 'sushi' ||
  u === 'dining' ||
  u === 'cafe' ||
  u === 'tea' ||
  u === 'bakery' ||
  u === 'court' ||
  u === 'dessert';
// Shallow tenancies along the south arc have their entrances on the
// opposite corridor. They also have public windows over the atrium.
// Match the bearing and lease line, irrespective of a change in tenant.
export function facesVoid(b: Bay) {
  return b.dx < -0.99 && b.z > 29 && b.z < 32.85 && b.x > -18 && b.x < 6.75;
}
export const garments = (u: Use) => u === 'fashion' || u === 'denim' || u === 'sport' || u === 'kids';
export const valuables = (u: Use) => u === 'jewels' || u === 'watch' || u === 'optics';
export const bodyCare = (u: Use) => u === 'perfume' || u === 'cosmetics' || u === 'salon';

export function rotated(base: Bay, u: number, v: number, width: number, turn = 0): Bay {
  const [x, z] = point(base, u, v);
  const c = Math.cos(turn),
    s = Math.sin(turn);
  return { x, z, dx: base.dx * c - base.dz * s, dz: base.dz * c + base.dx * s, width };
}
export function insideBlock({ b, depth, round }: Placement, x: number, z: number, r = 0) {
  const dx = x - b.x,
    dz = z - b.z;
  if(round) return dx*dx+dz*dz < (b.width*.5+r)**2;
  return Math.abs(dx * b.dx + dz * b.dz) < b.width / 2 + r && Math.abs(dz * b.dx - dx * b.dz) < depth / 2 + r;
}

/** One local index per level. A region's collision and navigation must
 * survive retirement of its meshes and be available on a direct resume. */
export function createIndex() {
  const cells = new Map<number, Placement[]>(),
    key = (x: number, z: number) => x + 128 * z;
  function add(o: Placement) {
    const { b, depth } = o;
    const hx = (Math.abs(b.dx) * b.width + Math.abs(b.dz) * depth) / 2 + 0.08;
    const hz = (Math.abs(b.dz) * b.width + Math.abs(b.dx) * depth) / 2 + 0.08;
    for (let ix = Math.floor((b.x - hx) / 4); ix <= Math.floor((b.x + hx) / 4); ix++) {
      for (let iz = Math.floor((b.z - hz) / 4); iz <= Math.floor((b.z + hz) / 4); iz++) {
        const k = key(ix, iz),
          cell = cells.get(k);
        if (cell) cell.push(o);
        else cells.set(k, [o]);
      }
    }
  }
  function blocked(x: number, z: number, r: number) {
    const reach = r * 1.415;
    for (let ix = Math.floor((x - reach) / 4); ix <= Math.floor((x + reach) / 4); ix++) {
      for (let iz = Math.floor((z - reach) / 4); iz <= Math.floor((z + reach) / 4); iz++) {
        const cell = cells.get(key(ix, iz));
        if (cell) for (const o of cell) if (insideBlock(o, x, z, r)) return true;
      }
    }
    return false;
  }
  return { add, blocked };
}

/** The same placement records feed visitable space, rendering and bounds.
 * In room coordinates v grows from the corridor towards the back wall. */
export function furnish(s: Space): Room {
  return fitRoom(s, 'interior');
}

// The shared gallery map bleeds 2.3 m either side of a fixture. Keep its
// original L5-11 footprint so the neighbours and mall retain their lighting.
// Only the local field uses the actual grill, chair and track positions.
export function hallFixtures(room: Room) {
  return room.s.id === gogiHouseUnit ? fitRoom(room.s, 'hall').items : room.items;
}

function fitRoom(s: Space, mode: 'hall' | 'interior'): Room {
  const walls: Partition[] = [],
    items: Item[] = [],
    room = { s, walls, items };
  const { front: b, depth: d, width: w, use, form, entry } = s;
  const a = w * 0.5,
    right = Math.PI / 2;
  function wall(kind: Partition['kind'], u: number, v: number, width: number, depth: number, turn = 0) {
    walls.push({ kind, b: rotated(b, u, v, width, turn), depth });
  }
  function item(kind: Fitting, u: number, v: number, width: number, depth: number, turn = 0, goods = use) {
    if (width < 0.12 || depth < 0.125) return;
    items.push({ kind, b: rotated(b, u, v, width, turn), depth, use: goods, number: items.length });
  }
  if (use === 'core') {
    wall('service', 0, d / 2, w, d);
    return room;
  }
  if (form !== 'island' && form !== 'open') {
    if (form !== 'portal') wall('back', 0, d - 0.077, w, 0.154);
    for (const k of [-1, 1]) {
      if (s.id === 'L4-16' && k === 1) {
        const corner = point(teaReturn, -teaReturn.width / 2, 0),
          end = point(teaReturn, teaReturn.width / 2, 0);
        walls.push({ kind: 'window', b: side(point(b, entry / 2, 0.123), corner), depth: 0.18 });
        walls.push({ kind: 'window', b: teaReturn, depth: 0.18 });
        walls.push({ kind: 'side', b: side(point(b, a - 0.063, d - 0.008), end), depth: 0.126 });
        continue;
      }
      if (form !== 'portal') wall('side', k * (a - 0.063), d * 0.5, d - 0.015, 0.126, -k * right);
      if(s.id===waveUnit) continue;
      wall(use === 'wc' ? 'side' : 'window', (k * (w + entry)) / 4, 0.123, (w - entry) / 2, 0.18);
    }
  }
  if (use === 'wc') {
    wall('privacy', -0.52, 1.91, Math.min(3.76, w - 3.15), 0.145);
    const count = Math.max(2, Math.floor((w - 0.55) / 1.22));
    for (let i = 0; i < count; i++) {
      const step = (w - 0.55) / count;
      item('cubicle', (i - (count - 1) * 0.5) * step, d - 1.1, step, 1.84);
    }
    item('wash', -a + 0.59, (d - 2) / 2 + 1.01, d - 2.72, 0.82, right);
    return room;
  }
  if (form === 'island') {
    // The two long stalls beside the upper department landing serve
    // towards the public side. Leave a full work lane within the lease.
    if (s.id === 'L5-16' || s.id === 'L5-17') {
      for (const k of [-1, 1]) item('counter', k * w / 4, 0.612, w / 2 - 0.12, 1.014);
      return room;
    }
    const alongW = w >= d,
      long = Math.max(w, d),
      short = Math.min(w, d);
    const n = Math.max(1, Math.round(long / (use === 'reception' ? 6 : 3.98)));
    const span = long / n;
    const double = short > 3.63;
    const size = double ? Math.min(1.06, (short - 1.56) / 2) : Math.min(short - 0.12, 1.54);
    for (let i = 0; i < n; i++) {
      const t = span * (i - (n - 1) / 2);
      for (const k of double ? [1, -1] : [1]) {
        const off = double ? -k * (short / 2 - size / 2 - 0.18) : 0;
        const turn = (alongW ? 0 : right) + (k < 0 ? Math.PI : 0);
        const kind = garments(use)
          ? i % 2 === 0
            ? 'rail'
            : 'plinth'
          : use === 'reception' || catering(use)
            ? 'counter'
            : valuables(use) || bodyCare(use)
              ? 'sales'
              : 'cabinet';
        item(kind, alongW ? t : -off, d / 2 + (alongW ? off : t), span - 0.22, size, turn);
      }
    }
    if (double && long > 3.34 && s.id !== 'L5-18') {
      item('screen', 0, d / 2, Math.min(long * 0.41, 3.8), 0.18, alongW ? 0 : right);
    }
    return room;
  }

  if(s.id===waveUnit){
    wavePlan(room,item);
    return room;
  }
  if (s.id === gogiHouseUnit && mode === 'interior') {
    gogiPlan(item);
    return room;
  }
  if (catering(use)) {
    if (s.id === 'L4-15') {
      // The tea lounge shares service with the bar across the aisle.
      // The long table includes two end seats and a planted head.
      item('table', 0, 2.08, 6.84, 2.036);
      for (const k of [-1, 1]) item('booth', k * 2.816, d - 1.35, 3.926, 2.346);
      item('host', 0, d - 0.707, 1.467, 0.938);
      item('plant', a - 0.845, 1.027, 0.77, 0.77);
      return room;
    }
    const quick = form === 'food' || d < 4.9;
    if (quick) {
      const length = Math.max(1.7, w - 0.9);
      if (s.id === 'L5-23') {
        // The atrium window stays open behind the pass. Chilled prep and
        // service cabinets occupy only the side bays outside the centre.
        for(const k of [-1,1]) item('kitchen',k*8.628,2.19,3.463,.914);
      }
      if (d > 3.04) item('kitchen', 0, d - 0.63, Math.min(12, w - 0.64), 0.86);
      item('counter', 0, clamp(d * 0.31, 0.81, 1.49), Math.min(12, length), Math.min(0.99, d * 0.34));
      if (w > 15) item('plant', -a + 0.91, 1.22, 0.92, 0.92);
      return room;
    }
    const open = use === 'court';
    const bar =
      !open && (use === 'bakery' || use === 'tea' || use === 'cafe' || use === 'sushi' || use === 'dessert');
    // Offset an open pass from the cookline. Keep end access for staff,
    // a cross aisle for guests and the existing front-door centreline.
    const pass = s.id.startsWith('L5-') && d >= 8.5 &&
      (use === 'noodles' || use === 'grill' || bar || s.id === 'L5-12');
    const tail = open ? 0.24 : pass ? 4.49 : bar ? 2.95 : 1.47;
    if (!open) {
      const pieces = Math.max(1, Math.ceil((w - 0.68) / 8));
      const span = (w - 0.63) / pieces;
      for (let j = 0; j < pieces; j++) item('kitchen', (j - (pieces - 1) / 2) * span, d - 0.71, span - 0.028, 0.92);
      if (pass) item('counter', 0, d - 2.76, Math.min(w - 3.46, 11.8), 0.98);
      else if (bar) item('counter', 0, d - 2.38, Math.min(w - 1.96, 11.8), 0.92);
      if (s.id === gogiHouseUnit) {
        const apron = Math.min(a - 1.13, entry * .5 + 1.46);
        item('host', apron, .88, 2.24, .73);
      } else if (!bar && w > 6.05) item('host', -entry * 0.5 - 0.41, 1.07, 1.01, 0.72);
    }
    const maxV = d - tail,
      first = open ? 0.36 : 1.8,
      free = maxV - first;
    const rows = Math.max(pass && free >= 2.16 ? 1 : 0, Math.floor((free + 0.16) / 2.74));
    if (rows > 0) {
      const columns = Math.floor((a - 1.08) / 2.56);
      for (const k of [-1, 1])
        for (let i = 0; i < columns; i++) {
          const at = (a - 1.18) / columns;
          for (let j = 0; j < rows; j++) {
            const u = k * (0.96 + at * (i + 0.5)),
              v = first + ((j + 0.5) * free) / rows;
            const booth = !open && i === columns - 1 && !bar;
            item(
              booth ? 'booth' : 'table',
              u,
              v,
              2.12,
              Math.min(2.02, free / rows - 0.48),
              booth ? (k === 1 ? -right : right) : 0,
            );
          }
        }
      if (!columns && w > 4.7)
        for (let j = 0; j < rows; j++) item('table', a - 1.65, first + ((j + 0.5) * free) / rows, 1.91, 2.09);
    } else if (w > 6 && !open) {
      for (const k of [-1, 1]) {
        if (s.id === 'L4-16' && k === 1) item('table', 2.345, 2.03, 1.84, 2.02);
        else item('table', k * (a - 1.55), 1.71, 1.84, 2.02);
      }
    }
    if (s.id === lowlandsUnit) {
      // Both front rail/planter pieces stop before the wide centre entrance.
      for(const k of [-1,1])item('screen',k*2.68,.38,1.78,.42,k===1?Math.PI:0);
      // Entirely inside the south frontage, separated from the escalator aisle.
      item('screen',-3.45,3.53,3.62,.36,Math.PI/2);
    }
    if (s.id === 'L4-16') item('plant', 3.756, 3.52, 0.77, 0.77);
    else if (w > 7.8 && !open) item('plant', a - 0.76, 0.95, 0.77, 0.77);
    return room;
  }

  const open = form === 'open' || form === 'portal';
  const fashion = garments(use),
    gem = valuables(use),
    beauty = bodyCare(use);
  const big = use === 'books' || use === 'pantry' || use === 'market' || use === 'toys';
  const long = d >= 6.5;
  const split = (length: number, max: number, put: (offset: number, span: number) => void) => {
    const n = Math.max(1, Math.ceil(length / max)),
      step = length / n;
    for (let j = 0; j < n; j++) put((j - (n - 1) / 2) * step, step - 0.038);
  };
  if (!open) {
    split(w - 0.48, 5.6, (u, l) => item('wall', u, d - 0.534, l, 0.711));
    if (d > 3.65) {
      for (const k of [-1, 1]) {
        const size = d - 2.15;
        split(size, 4.89, (v, l) => item('wall', k * (a - 0.503), 1.16 + size / 2 + v, l, 0.66, -right * k));
      }
    }
    if (long && form === 'shop' && w > 5.46)
      for (const k of [-1, 1]) {
        const span = Math.min((w - entry) / 2 - 0.71, 3.45);
        item(fashion ? 'mannequin' : 'plinth', (k * (w + entry)) / 4, 0.76, span, 0.792);
      }
  }
  if (!long && !open) {
    if (w > 4.7 && d > 3.96) item('sales', -a + 1.71, d * 0.4, 1.46, 0.78);
    return room;
  }
  const odd = !!(s.variant % 2),
    start = open ? 0.38 : 1.98,
    back = open ? 0.39 : 2.29;
  const free = d - start - back;
  const pitch = use === 'bedding' ? 3.66 : 2.64;
  const rows = Math.max(1, Math.floor((free + 0.5) / pitch)),
    cols = Math.floor((a - (open ? 0.68 : 1.48)) / 2.36);
  if (cols > 0 && free > 1.22) {
    const step = (a - (open ? 1.24 : 2.02)) / cols;
    for (const k of [-1, 1]) {
      for (let j = 0; j < rows; j++) {
        const v = start + (free / rows) * (j + 0.5);
        for (let i = 0; i < cols; i++) {
          const u = k * (0.99 + (i + 0.5) * step);
          if (k === -1 && j === rows - 1 && i === 0) {
            item('cash', u, v, Math.min(2.27, step), 0.81);
            continue;
          }
          const alternating = (i + j + (odd ? 1 : 0)) % 2;
          if (use === 'bedding') item('bed', u, v, Math.min(step - 0.24, 1.89), Math.min(2.15, free / rows - 0.19));
          else if (use === 'shoes' && j === 0 && i === 0) item('seat', u, v, 1.54, 0.729);
          else {
            const kind = fashion
              ? alternating
                ? 'rail'
                : 'plinth'
              : gem || beauty
                ? 'sales'
                : big || use === 'luggage' || use === 'home'
                  ? 'cabinet'
                  : 'plinth';
            const along = big && d > w * 0.67;
            const length = along ? Math.min(2.82, free / rows - 0.61) : Math.min(3.1, step - 0.15);
            const width = Math.min(1.14, Math.max(0.65, free / rows - 0.43));
            item(kind, u, v, length, width, along ? right : 0);
          }
        }
      }
    }
  } else if (free > 1.18 && w >= 4.3) {
    item('cash', -a + (open ? 1.03 : 1.48), d * 0.57, Math.min(1.8, free - 0.14), 0.79, right);
  }
  return room;
}

function drawFloor(deck: Deck) {
  const rooms = programme(deck).map(furnish),
    index = createIndex();
  for (const room of rooms) {
    for (const w of room.walls) index.add(w);
    for (const i of room.items) index.add(i);
  }
  if (deck === GARDEN_LEVEL) for (const bench of outdoorSeats) index.add(bench);
  // Where a column would cut a window or a doorway, a transfer beam
  // carries the opening. Encased columns need no second collision proxy.
  const columns: Point[] = [];
  for (const [x, z] of COLUMNS[deck.index]) {
    if (index.blocked(x, z, 0.77)) continue;
    if (rooms.some(({ s }) => insideBlock({ b: rotated(s.front, 0, 0.48, s.entry), depth: 2.4 }, x, z, 0.91)))
      continue;
    columns.push([x, z]);
    index.add({ b: { x, z, dx: 1, dz: 0, width: 0.82 }, depth: 0.82 });
  }
  const blocked =
    deck === GARDEN_LEVEL
      ? (x: number, z: number, r: number) => index.blocked(x, z, r) || gardenBoundary(x, z, r)
      : index.blocked;
  return { rooms, columns, blocked };
}
const data = new Map<number, ReturnType<typeof drawFloor>>();
export function floorPlan(deck: Deck) {
  let plan = data.get(deck.index);
  if (!plan) {
    plan = drawFloor(deck);
    data.set(deck.index, plan);
  }
  return plan;
}
export const furnishingAt = (deck: Deck, x: number, z: number, r: number) => floorPlan(deck).blocked(x, z, r);
