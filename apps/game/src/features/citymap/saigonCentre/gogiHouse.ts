import { Finish, glass, light, locate, paint, steel, veneer, type Atelier, type V3 } from './atelier';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Space } from './programme';

// Exact branch, Google Maps gallery: September 2026 storefront; April 2026 seating.
// https://maps.app.goo.gl/QeJWz18Wn7DgE4Zk7?g_st=ic
// These photographs supersede the 2016 opening fascia and the unlocated TikTok.
export { gogiHouseUnit } from './gogiPlan';
export const gogiTimber = veneer(0xa97143);
export const gogiDiningOak = paint(0xa97143, Finish.gogiArchitecturalOak, .67);
export const gogiCloth = paint(0x565257, Finish.textile, .73);
export const gogiOlive = paint(0x818965, Finish.enamel, .61);
export const gogiTile = paint(0x8f877e, Finish.stone, .78);
export const gogiCabinet = paint(0x77747a, Finish.enamel, .77);
const iron = steel(0x252627, .72);
const lamp = light(0xffe5bc, 1.36);
const concrete = paint(0x696764, Finish.stone, .84);

export function gogiHouseScheme(s: Scheme): Scheme {
  return {...s, fascia:veneer(0xa47a5d), lining:gogiTile, ceiling:paint(0x343337, Finish.gogiDeck, .799, .068),
    cabinetry:gogiCabinet, top:paint(0xcfb88b,Finish.gogiQuartz,.57), fabric:gogiCloth, trim:gogiOlive,
    floor:paint(0x747370,Finish.gogiPorcelainFloor,.64), backing:concrete, end:concrete, lamp};
}

const bronze = paint(0x373132, Finish.enamel, .52, .31);

// Keep the supplied sign flush on the original fascia. The reveals and
// veneer joints run outside its mounting plate, including at grazing angles.
export function gogiLintel(a: Atelier, b: Bay, y: number, height: number, cap: number, entry: number, fine: boolean) {
  const w = b.width, base = y + height;
  a.block(b, 0, base + .018, -.013, w, .044, .429, bronze);
  a.block(b, 0, base + cap - .013, -.165, w - .02, .026, .047, lamp);
  if (!fine) return;
  a.block(b, 0, base + .058, -.173, w, .037, .025, gogiTimber);
  for (let j = -5; j < 6; j++) {
    if (!j) continue;
    a.block(b, j * 1.372, base + cap * .532, -.162, .007, cap - .091, .003, bronze);
  }
  a.rug(b, 0, y + .017, .054, entry, .071, bronze);
  for (const k of [-1, 1]) {
    a.block(b, k * 4.42, y + height / 2, .154, .092, height, .116, gogiOlive);
  }
}

export function gogiWindow(a: Atelier, b: Bay, s: Space, y: number, h: number, fine: boolean) {
  const w = b.width;
  const side = Math.sign((b.x - s.front.x) * s.front.dx + (b.z - s.front.z) * s.front.dz);
  // Clear inner lights expose the reception area. Only the outer seating
  // alcove has a high timber-lined privacy panel below the glass.
  const run = s.width / 2 - 4.42, at = side * (w - run) / 2;
  a.face(b, 0, y + h / 2, 0, w, h, glass(0xa9baca, .06));
  a.block(b, 0, y + .056, 0, w, .112, .121, bronze);
  a.block(b, at, y + .453, 0, run, .77, .129, gogiTimber);
  a.block(b, at, y + .841, 0, run, .046, .16, bronze);
  if (!fine) return;
  for (let j = 1; j < 4; j++)
    a.block(b, at + side * run * (j / 3 - .5), y + h / 2, 0, .037, h, .12, bronze);
  for (let j = 0; j < 14; j++) {
    const u = at + side * (run * .5 - .067 - j * .088);
    a.block(b, u, y + (h + .863) / 2, .029, .031, h - .863, .093, gogiTimber);
  }
}

// Black enamel domes, spiral-seamed trunks and a telescopic stainless intake.
// The movable section stays over the centre of the well, clear of every seat.
export function gogiExhaust(a: Atelier, b: Bay, floor: number, ceiling: number, drop = 0) {
  const base = floor + 1.55 - drop;
  const at = (h: number) => locate(b, 0, h, 0);
  const gunmetal = paint(0x666973, Finish.gogiFlue, .61, .56);
  const collar = paint(0x929396, Finish.brushedRail, .48, .74);
  const dome = paint(0x2e303a, Finish.gogiHood, .69, .25);
  const shaft = base + .195;
  a.tube(at(shaft), at(ceiling - .269), .073, gunmetal, 20);
  const pitch = .163;
  for (let j = 0; j < Math.floor((ceiling - .296 - shaft) / pitch); j++) {
    const point = (i: number) => {
      const t = i * Math.PI / 8;
      return locate(b, .073 * Math.cos(t), shaft + pitch * (j + i / 16), .073 * Math.sin(t));
    };
    for (let i = 0; i < 16; i++) a.tube(point(i), point(i + 1), .003, iron, 4, .003, false);
  }
  a.round(...at(ceiling - .285), .093, .053, dome, 18);
  a.round(...at(shaft + .021), .081, .034, dome, 18);
  // Smooth normals follow the pressed enamel shell across all the rings.
  const rim = (j: number, i: number) => {
    const t = j * 1.23 / 10, spin = i * Math.PI / 20;
    const r = .229 * Math.cos(t), h = .203 * Math.sin(t);
    const p = locate(b, r * Math.cos(spin), base + h, r * Math.sin(spin));
    const x = .203 * Math.cos(t), y = .229 * Math.sin(t), len = Math.hypot(x, y);
    const theta = spin + Math.atan2(b.dz, b.dx);
    const n: V3 = [x * Math.cos(theta) / len, y / len, x * Math.sin(theta) / len];
    return { p, n };
  };
  for (let j = 0; j < 10; ++j) for (let i = 0; i < 40; ++i) {
    const l = rim(j, i + 1), r = rim(j, i), t = rim(j + 1, i), u = rim(j + 1, i + 1);
    a.quad(l.p, r.p, t.p, u.p, dome, undefined, l.n, r.n, t.n, u.n);
  }
  a.round(...at(base + .198), .086, .024, dome, 32);
  a.round(...at(base + .003), .232, .012, iron, 32);
  a.round(...at(base - .004), .188, .007, lamp, 28);
  a.round(...at(base - .011), .153, .011, collar, 28);
  a.tube(at(base - .143), at(base - .01), .052, collar, 20);
  for (const dy of [-.034, -.083, -.125]) {
    a.round(...at(base + dy - .007), .056, .005, gunmetal, 24);
    a.round(...at(base + dy), .058, .011, collar, 24);
  }
  form(a, b, 0, base, 0, [
    [-.173,.092,.092],[-.161,.09,.09],[-.15,.076,.076],[-.12,.058,.058],
  ], collar, 24);
  a.round(...at(base - .174), .093, .009, collar, 24);
  a.round(...at(base - .179), .078, .004, iron, 24);
  for (const k of [-1, 1])
    a.tube(locate(b, 0, base - .088, .049 * k), locate(b, 0, base - .088, .079 * k), .008, collar, 8);
}
