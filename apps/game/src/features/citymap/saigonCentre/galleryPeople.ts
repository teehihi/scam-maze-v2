import { yawOf } from './atelier';
import { alcoveChair, barChair, dinerChair, teaChair, type ChairSite } from './chairPlan';
import { floorPlan, type Item } from './fit';
import { point } from './geometry';
import { gogiHouseUnit } from './gogiPlan';
import type { Deck } from './plan';

type Job = 'attend' | 'browse' | 'reader' | 'cook' | 'bar' | 'talk' | 'chat' | 'walk' | 'queue';
export type Place = {
  asset: string;
  x: number;
  z: number;
  yaw: number;
  height: number;
  role: Job | 'service' | 'seat' | 'gogi-host' | 'gogi-server' | 'gogi-runner';
  seatHeight?: number;
  barSeat?: number;
  endZ?: number;
  staffCorner?: readonly [number, number];
  staffStop?: readonly [number, number];
  staffTable?: readonly [number, number];
  shopping?: boolean;
  stroll?: Stroll;
};
export type Stroll = {
  x: number;
  z: number;
  pace: number;
  delay: number;
  dwell: number;
};
type Mark = [asset: string, job: Job, x: number, z: number, yaw: number, height: number, endZ?: number];
// Coordinates in the architecture's local frame. The moving runs occupy
// clear longitudinal aisles. No pathfinding hooks on the street graph.
const standing: Record<string, Mark[]> = {
  // MẮT / MÀU, western passage and NÂU
  B1: [
    ['arthur', 'attend', -12.38, -1.416, 0, 1.754],
    ['sofia', 'browse', -11.833, 0.914, 3.22, 1.667],
    ['minh', 'attend', -10.634, 8.687, 3.14, 1.716],
    ['freya', 'chat', -23.604, 6.208, -0.848, 1.652],
    ['yoshida', 'talk', -24.576, 7.107, 2.232, 1.774],
    ['manvn', 'walk', 0.643, 16.824, 3.142, 1.736, 6.178],
    ['coba', 'bar', -3.982, 40.335, 3.142, 1.661],
    ['juno3', 'queue', -5.316, 38.54, 0.093, 1.724],
  ],
  // ÉTÉ, information desk, ORBE and the south window
  L1: [
    ['minh', 'attend', -14.342, 0.612, 1.509, 1.704],
    ['coba', 'attend', -26.11, 19.12, 3.234, 1.67],
    ['linmei', 'browse', -9.77, 32.735, 0, 1.691],
    ['alan', 'chat', -48.869, 4.827, 1.146, 1.819],
    ['sofia', 'talk', -47.84, 5.23, -1.985, 1.707],
    ['rowan', 'walk', -32.88, 1.795, 3.142, 1.765, -3.37],
    ['arthur', 'attend', -16.223, -4.511, -1.501, 1.732],
    ['freya', 'browse', -18.532, 1.269, 1.386, 1.663],
    ['yoshida', 'browse', -3.644, 25.71, 2.913, 1.749],
    ['alice', 'browse', -57.626, 1.208, 3.18, 1.654],
  ],
  // MÚI, DÁNG and the shoe gallery
  L2: [
    ['arthur', 'attend', -17.674, 0.675, -1.55, 1.735],
    ['linmei', 'browse', -22.79, 0.069, 1.442, 1.658],
    ['freya', 'browse', -7.392, 4.149, 3.05, 1.683],
    ['minh', 'chat', -17.309, 6.742, 0.37, 1.69],
    ['alice', 'talk', -16.963, 7.807, -2.66, 1.641],
    ['juno3', 'walk', 2.294, 13.024, 3.142, 1.679, 7.41],
    ['sofia', 'browse', 9.47, 13.297, -1.735, 1.675],
  ],
  // SÓNG, toy arcade and tea kiosk
  L3: [
    ['yoshida', 'attend', -41.704, -4.053, 0.046, 1.73],
    ['alice', 'browse', -47.63, 0.725, 3.2, 1.666],
    ['manvn', 'walk', -30.36, 4.159, 3.1416, 1.727, -0.71],
    ['freya', 'chat', -32.815, 7.466, 1.066, 1.654],
    ['minh', 'talk', -31.752, 7.928, -1.915, 1.709],
    ['sofia', 'browse', -8.111, 2.595, 0.083, 1.673],
    ['linmei', 'browse', -10.63, 9.051, 3.087, 1.686],
  ],
  // TRÀ MỘC, book shop, department stores and garden
  L4: [
    ['coba', 'bar', -40.767, 7.791, 3.121, 1.642],
    ['freya', 'reader', -52.75, 2.443, 1.071, 1.649],
    ['minh', 'browse', -25.229, 2.375, 4.132, 1.72],
    ['alice', 'browse', -7.816, 2.422, -0.765, 1.645],
    ['juno3', 'walk', -15.651, 4.777, 3.1416, 1.674, -0.201],
    ['sofia', 'chat', -58.34, 15.743, 1.354, 1.661],
    ['arthur', 'talk', -57.337, 15.921, -1.806, 1.783],
  ],
  // TSUKI, MỘT, LẨU, MÌ SỢI and LỬA
  L5: [
    ['yoshida', 'cook', -12.643, -7.227, 0.142, 1.737],
    ['coba', 'bar', -8.802, 9.069, -3.051, 1.661],
    ['alan', 'attend', 9.207, 0.303, -1.573, 1.798],
    ['arthur', 'cook', 19.439, -5.31, -1.585, 1.743],
    ['sofia', 'chat', -18.698, 6.788, -0.688, 1.653],
    ['manvn', 'queue', -19.44, 7.705, 2.455, 1.731],
    ['rowan', 'walk', 6.11, 5.085, 3.1416, 1.757, 0.014],
    ['minh', 'cook', -30.15, -42.159, 0.174, 1.695],
    ['juno3', 'queue', -30.61, -40.151, 3.186, 1.675],
    ['alan', 'cook', 19.481, 34.161, -1.572, 1.77],
    ['sofia', 'browse', 11.213, 33.172, 1.327, 1.681],
  ],
};

export function galleryPlaces(d: Deck): Place[] {
  const places: Place[] = (standing[d.label] ?? []).map(([name, role, x, z, yaw, height, endZ]) => ({
    asset: role === 'walk' || role === 'queue' ? name : 'npc-' + name,
    role,
    x,
    z,
    yaw,
    height,
    endZ,
  }));
  if (d.label === 'L1') {
    // Keep the established walkers separate from the short two-stop visits.
    places.push(
      { asset: 'juno3', role: 'walk', x: -29.32, z: 3.04, endZ: -2.31, yaw: Math.PI, height: 1.71 },
      { asset: 'manvn', role: 'walk', x: -28.15, z: 3.04, endZ: -2.31, yaw: Math.PI, height: 1.76 },
      {
        asset: 'aunt-lan',
        role: 'walk',
        shopping: true,
        x: -35.6,
        z: 2.84,
        endZ: -3.37,
        yaw: Math.PI,
        height: 1.56,
      },
      { asset: 'student-mai', role: 'queue', shopping: true, x: -37.0, z: 1.13, yaw: 1.965, height: 1.64 },
      { asset: 'uncle-hai', role: 'queue', shopping: true, x: -33.94, z: 2.12, yaw: -1.965, height: 1.73 },
      { asset: 'visitor-thu', role: 'queue', shopping: true, x: -27, z: 4, yaw: -1.4, height: 1.58 },
    );
    const routes: Record<string, Stroll> = {
      'student-mai': { x: -37, z: -3.7, pace: 1.13, delay: 1.2, dwell: 3.4 },
      'uncle-hai': { x: -33.94, z: -0.65, pace: 0.82, delay: 2.8, dwell: 5.3 },
      'visitor-thu': { x: -27, z: -0.75, pace: 0.93, delay: 0.9, dwell: 4.1 },
      'npc-linmei': { x: -9.77, z: 36.5, pace: 1.02, delay: 3, dwell: 4.5 },
      'npc-alan': { x: -48.869, z: 0.5, pace: 1.09, delay: 5, dwell: 3.9 },
      'npc-sofia': { x: -44, z: 5.23, pace: 0.98, delay: 6.8, dwell: 5.7 },
      'npc-freya': { x: -18.532, z: -3, pace: 0.89, delay: 2.2, dwell: 6 },
      'npc-yoshida': { x: -3.644, z: 29, pace: 0.92, delay: 4.1, dwell: 4.4 },
      'npc-alice': { x: -57.626, z: -3.6, pace: 1.14, delay: 1.6, dwell: 3.1 },
    };
    for (const p of places) if (routes[p.asset]) p.stroll = routes[p.asset];
  }
  if (d.label === 'L1' && typeof location !== 'undefined') {
    const query = new URLSearchParams(location.search);
    if (query.get('debug') === '1' && query.get('staffPreview') === '1') {
      places.push(
        { asset: 'server-an', role: 'queue', x: -29.25, z: -5.21, yaw: 0.08, height: 1.58 },
        { asset: 'cashier-vy', role: 'queue', x: -27.83, z: -5.21, yaw: 0, height: 1.68 },
      );
    }
  }
  if (d.label !== 'L4' && d.label !== 'L5') return places;
  const table = (id: string, n: number) =>
    floorPlan(d)
      .rooms.find((r) => r.s.id === id)!
      .items.find((i) => i.number === n)!;
  function seat(asset: string, height: number, i: Item, site: ChairSite, barSeat?: number) {
    const [x, z] = point(i.b, site.u, site.v);
    places.push({
      asset: 'npc-' + asset,
      role: 'seat',
      height,
      x,
      z,
      yaw: yawOf(i.b) + site.angle + Math.PI,
      seatHeight: site.top,
      barSeat,
    });
  }
  if (d.label === 'L4') {
    const tea = table('L4-16', 4);
    seat('yoshida', 1.717, tea, teaChair(4, 0, 1, tea.b.width));
    seat('linh', 1.609, tea, teaChair(4, 0, -1, tea.b.width));
  } else {
    const grill = floorPlan(d).rooms.find(({s}) => s.id === gogiHouseUnit)!.s;
    // Hậu comes from the prep aisle, rounds the cart and stops at the
    // original greeting mark. Keep the host and server on their straight runs.
    const out = Math.atan2(grill.front.dz, -grill.front.dx);
    for (const [job,height,u,v,to] of [
      ['host',1.746,1.65,1.425,2.62],
      ['runner',1.722,2.58,10.65,.58],
      ['server',1.658,4.11,12.13,5.54],
    ] as const) {
      const [x,z] = point(grill.front,u,v);
      places.push({ asset:'npc-gogi-'+job, role:`gogi-${job}`,
        x,z,yaw:out,height,staffStop:point(grill.front,to,job==='runner'?9.11:v),
        staffCorner:job==='runner'?point(grill.front,to,v):undefined,
        staffTable:job==='runner'?point(grill.front,3.5,7.62):undefined });
    }
    const counter = floorPlan(d)
      .rooms.find((r) => r.s.id === 'L5-14')!
      .items.find((i) => i.kind === 'counter')!;
    // A single setting and two neighbours across from the chef. Retain
    // the aisle behind all nineteen seats and the standing service side.
    for (const [j, asset, height] of [
      [4, 'arthur', 1.779],
      [11, 'archetype', 1.716],
      [12, 'freya', 1.671],
    ] as const)
      seat(asset, height, counter, barChair(j), j);
    const alcove = table('L5-14', 6),
      hotPot = table('L5-12', 5);
    seat('alice', 1.664, alcove, alcoveChair(6, 0));
    seat('minh', 1.733, alcove, alcoveChair(6, 2));
    seat('linh', 1.632, hotPot, dinerChair(5, -1, 1));
    seat('yoshida', 1.716, hotPot, dinerChair(5, -1, -1));
  }
  return places;
}
