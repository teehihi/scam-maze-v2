import { axis, Finish, paint, type Atelier, type V3 } from './atelier';
import { dinerChair } from './chairPlan';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import { project } from './geometry';
import { sharingTable } from './gogiPlan';
import { gogiDiningOak, gogiExhaust } from './gogiHouse';
import { gogiMeal } from './gogiTable';

const local = axis(0, 0);
const oak = paint(0x955d39, Finish.wood, .7);
const cap = paint(0xc28e61, Finish.wood, .66);
const welt = paint(0x423d41, Finish.enamel, .73);
const boothCloth = paint(0x565257, Finish.gogiWool, .89);
const cushion = paint(0x948d8d, Finish.gogiWool, .93);
const base = paint(0x29262a, Finish.enamel, .69);

// In the April photo, the chair has a small curved wood splat, daylight below
// it and a fabric seat pad. The rear stiles continue through the seat frame.
export function gogiChair(a: Atelier) {
  for (const k of [-1, 1]) {
    for (const t of [-1, 1]) {
      const foot: V3 = [k * .211, .006, t * .211];
      a.shade(local, foot[0], -.003, foot[2], .056, .058, .33);
      form(a, local, k * .187, 0, t * .165, [
        [.004, .012, .014, k * .024, t * .046],
        [.372, .021, .022],
        [.413, .021, .022],
      ], oak, 8, .34);
    }
    a.box(k * .191, .367, 0, .035, .065, .353, oak);
    a.box(0, .367, k * .17, .372, .063, .031, oak);
    form(a, local, k * .187, 0, .165, [
      [.405, .021, .023], [.67, .017, .021, .019 * k, .035], [.815, .017, .018, k * .025, .047],
    ], oak, 8, .37);
  }
  form(a, local, 0, 0, -.014, [
    [.389, .198, .177], [.408, .218, .194], [.463, .218, .194], [.48, .201, .177],
  ], cushion, 20, .34);
  const rail = (j: number, h: number, edge: number): V3 =>
    [j * .027, h + .00018 * j * j, .247 + (h - .76) * .12 - j * j * .00052 + edge];
  for (let j = -8; j < 8; j++) {
    const lo = .683, hi = .814;
    for (const s of [-1, 1]) {
      const edge = s * .012;
      a.quad(rail(j, lo, edge), rail(j + 1, lo, edge), rail(j + 1, hi, edge), rail(j, hi, edge), gogiDiningOak);
    }
    for (const h of [lo, hi])
      a.quad(rail(j, h, .012), rail(j + 1, h, .012), rail(j + 1, h, -.012), rail(j, h, -.012), oak);
  }
}

// The 1.82 m modules meet at the cap, with a small upholstery joint below.
// A solid oak back closes the recess where two opposing runs terminate.
export function gogiBench(a: Atelier) {
  a.box(0, .186, .024, 1.808, .342, .467, oak);
  a.box(0, .054, .009, 1.796, .071, .467, base);
  a.box(0, .489, .262, 1.815, .936, .054, gogiDiningOak);
  for (const k of [-1, 0, 1]) {
    const u = k * .595;
    a.box(u, .209, -.216, .586, .243, .022, gogiDiningOak);
    a.box(u, .209, -.23, .522, .19, .014, oak);
  }
  form(a, local, 0, 0, -.041, [
    [.343, .883, .22], [.374, .908, .249], [.446, .908, .249], [.475, .891, .232],
  ], boothCloth, 24, .17);
  form(a, local, 0, 0, .139, [
    [.467, .887, .079], [.497, .906, .095],
    [.907, .906, .076, 0, .023], [.931, .886, .062, 0, .031],
  ], boothCloth, 24, .17);
  a.box(0, .481, .124, 1.803, .014, .144, welt);
  a.box(0, .948, .186, 1.82, .044, .171, gogiDiningOak);
  a.box(0, .98, .19, 1.82, .022, .166, cap);
  a.box(0, .965, .102, 1.815, .005, .007, oak);
  a.shade(local, 0, -.003, 0, 1.95, .702, .56);
}

export function gogiSeats(c: Joinery, i: Item, ceiling: number) {
  const { b, number: n } = i, floor = c.y + .012;
  if (i.kind === 'booth') c.put('GOGÌ HOUSE timber booth', gogiBench, b, 0, floor, .709);
  for (const k of [-1, 1]) {
    if (i.kind === 'booth' && k === 1) continue;
    for (const m of [-1, 1]) {
      const { u, v, angle } = dinerChair(n, m, k);
      c.put('GOGÌ HOUSE oak chair', gogiChair, b, u, floor, v, 1, 1, 1, angle);
    }
  }
  const covered = sharingTable(...project(c.s.front, b.x, b.z));
  gogiMeal(c, i, floor, covered);
  const drop = covered ? -.742 : n % 5 === 1 ? .078 : n % 4 === 0 ? -.041 : 0;
  c.put('GOGÌ HOUSE exhaust ' + drop,
    a => gogiExhaust(a, local, 0, ceiling, drop), b, 0, c.y, 0);
  c.a.shade(b, 0, floor - .002, 0, 1.512, .904, .44);
}
