import { Finish, glass, light, locate, paint, porcelain, steel, veneer, type Atelier } from './atelier';
import { terminal, type Joinery } from './casework';
import { gogiCard } from './gogiArt';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import { gogiCabinet, gogiCloth, gogiOlive, gogiTimber } from './gogiHouse';

const slate = paint(0x29282a, Finish.granite, .31);
const frame = paint(0x191c21, Finish.enamel, .42);
const oak = veneer(0xb6895b);
const silver = paint(0xb9bdc1, Finish.brushedBand, .32, .68);
const opal = light(0xffebcd, 1.74);
const chalk = paint(0xded8ca, Finish.enamel, .58);

// The L-shaped till is open to the corridor. The square tiles belong to the
// divider behind the receptionist, well clear of the counter and POS.
function reception({ a, y, mill }: Joinery, { b, depth: d, kind }: Item) {
  const w = b.width, edge = -d / 2;
  if (kind === 'screen') {
    a.block(b, 0, y + 1.285, 0, w, 2.57, d, gogiOlive);
    for (const k of [-1, 1]) {
      a.face(b, 0, y + 1.35, k * (d / 2 + .002), w - .105, 2.36,
        paint(0x9f8978, Finish.ceramic, .64), [0, 0, 13 * .19, 15 * .19], k > 0);
    }
    const grout = paint(0x59483d, Finish.enamel, .95);
    for (let j = 1; j < 13; j++)
      a.block(b, (w - .105) * (j / 13 - .5), y + 1.35, 0, .004, 2.36, d + .005, grout);
    for (let j = 1; j < 15; j++)
      a.block(b, 0, y + .17 + 2.36 * j / 15, 0, w - .105, .004, d + .005, grout);
    a.block(b, 0, y + 2.56, 0, w, .1, d + .045, gogiOlive);
    return;
  }
  a.block(b, 0, y + .077, 0, w - .105, .13, d - .095, frame);
  a.block(b, 0, y + .538, 0, w - .045, .875, d - .045, frame);
  const n = kind === 'host' ? 5 : 1;
  for (let j = 0; j < n; j++) {
    const span = (w - .028) / n;
    a.block(b, span * (j - (n - 1) / 2), y + .536, 0, span - .005, .872, d - .022, gogiCabinet);
  }
  a.block(b, 0, y + .991, 0, w, .038, d, slate);
  if (kind !== 'host') return;
  terminal(a, b, -.65, y + 1.01, -.036);
  const pos = rotated(b, -.138, -.112, .29, -.24);
  a.block(pos, 0, y + 1.025, 0, .245, .03, .16, frame);
  a.block(pos, 0, y + 1.089, 0, .075, .123, .048, frame);
  a.block(pos, 0, y + 1.163, 0, .29, .175, .023, frame);
  a.face(pos, 0, y + 1.163, -.013, .265, .15, light(0x344b6e, .7));
  for (let j = 0; j < 3; j++) a.face(pos, -.067, y + 1.203 - j * .033, -.015, .089, .009, light(0xb9deee, .74));
  for (let j = 0; j < 4; j++)
    a.block(b, .343 + j * .013, y + 1.016 + j * .012, -.174, .292, .012, .17, j % 2 ? chalk : oak);
  const card = rotated(b, .923, -.19, .196, .19);
  a.block(card, 0, y + 1.02, 0, .226, .019, .115, frame);
  a.block(card, 0, y + 1.172, 0, .19, .288, .015, oak);
  gogiCard(a, card, 0, y + 1.172, -.009, .171, .269);
  a.block(b, .327, y + .833, edge + .006, .158, .211, .019, frame);
  mill.print.sign(a, b, .327, y + .827, edge - .006, .145, .047, 'CASHIER', 0xf5eed9, 3, .68);
}

function waitingBench({ a, y }: Joinery, { b }: Item) {
  const w = b.width;
  for (const u of [-.42, 0, .42]) {
    a.block(b, u * w, y + .204, .036, .066, .387, .475, gogiTimber);
    a.shade(b, u * w, y + .011, .036, .19, .58, .54);
  }
  a.block(b, 0, y + .346, -.038, w - .061, .093, .538, gogiTimber);
  a.block(b, 0, y + .645, .253, w - .02, .639, .102, oak);
  form(a, b, 0, y, -.046, [
    [.367, w / 2 - .02, .246], [.395, w / 2, .274], [.487, w / 2, .269], [.506, w / 2 - .022, .25],
  ], gogiCloth, 20, .18);
  form(a, b, 0, y, .17, [
    [.548, w / 2 - .037, .069], [.587, w / 2 - .021, .087],
    [.898, w / 2 - .021, .064, 0, .015], [.927, w / 2 - .04, .05, 0, .017],
  ], gogiCloth, 20, .18);
  a.block(b, 0, y + .964, .249, w, .033, .129, gogiTimber);
}

function promotion({ a, y, mill, s }: Joinery, { b }: Item) {
  const w = b.width;
  a.block(b, 0, y + .058, 0, w - .04, .088, .398, frame);
  a.block(b, 0, y + 1.025, 0, w, 1.876, .121, frame);
  gogiCard(a, b, 0, y + 1.033, -.062, w - .047, 1.808, true);
  mill.print.suppliedSign(s.id, a, b, .356, y + 1.876, -.065, .078);
}

function dishes(a: Atelier, b: Bay, u: number, y: number, v: number, count: number, r = .116) {
  for (let j = 0; j < count; j++) {
    const p = locate(b, u, y + .017 + j * .02, v);
    a.round(...p, r * .72, .032, j % 2 ? chalk : porcelain, 16, r);
  }
  a.round(...locate(b, u, y + count * .02 + .014, v), r * .825, .003, chalk, 16);
}

function cooler({ a, y }: Joinery, { b, depth }: Item) {
  const w = b.width, front = -depth / 2;
  a.block(b, 0, y + 1.088, .099, w, 2.146, depth - .198, frame);
  a.block(b, 0, y + .186, front + .111, w, .333, .22, silver);
  for (let j = 0; j < 7; j++) a.face(b, 0, y + .092 + .033 * j, front - .001, w - .125, .018, frame);
  a.block(b, 0, y + 2.062, front + .104, w, .196, .208, frame);
  a.face(b, 0, y + 2.061, front - .004, w - .064, .138, light(0x193641, .85));
  const p = (t: number, r: number) => locate(b, r * Math.cos(t), y + 2.061 + r * Math.sin(t), front - .009);
  for (let j = 0; j < 6; j++) {
    const t = j * Math.PI / 3;
    a.tube(p(0, 0), p(t, .059), .003, opal, 5);
    for (const k of [-1, 1]) a.tube(p(t, .032), p(t + k * .28, .049), .0025, opal, 5);
  }
  for (const k of [-1, 1])
    a.face(b, k * .19, y + 2.059, front - .009, .205, .006, light(0x9eddec, 1.4));
  a.face(b, 0, y + 1.154, front + .195, w - .049, 1.61, light(0x5692ac, .64));
  for (const k of [-1, 1]) {
    a.block(b, k * (w / 2 - .019), y + 1.155, front + .098, .039, 1.615, .2, silver);
    a.block(b, k * (w / 2 - .051), y + 1.155, front + .04, .016, 1.612, .033, light(0xc3f9ff, 2.7));
  }
  for (let j = 0; j < 5; ++j) {
    const shelf = y + .38 + .313 * j;
    a.block(b, 0, shelf, front + .106, w - .078, .021, .17, silver);
    const count = 6 + (j % 2);
    for (let col = 0; col < count; ++col) {
      if ((j === 2 && col < 2) || (j === 1 && col === 5)) continue;
      const u = (col - (count - 1) / 2) * .09;
      const tone = [0x697031, 0xca7735, 0x99c8d9, 0x9b2631, 0x1d6144][j];
      const bottle = paint(tone, Finish.enamel, .24, .17, .17);
      const neck = j === 3 || j === 1 ? .142 : .24;
      if (j % 2 === 0)
        form(a, b, u, shelf, front + .104, [
          [.012,.03,.03],[.028,.034,.034],[.171,.034,.034],[.207,.016,.016],[neck,.016,.016],
        ], bottle, 10);
      else a.round(...locate(b, u, shelf + .078, front + .104), .034, .13, bottle, 10);
      a.round(...locate(b, u, shelf + .092, front + .104), .035, j % 2 ? .024 : .064, j === 2 ? frame : chalk, 10);
      a.round(...locate(b, u, shelf + neck, front + .104), j % 2 ? .032 : .018, .011, silver, 10);
      a.face(b, u, shelf + .091, front + .067, .032, .011, j === 2 ? chalk : bottle);
      if (j % 2 === 1)
        a.round(...locate(b, u, shelf + .212, front + .104), .034, .13, col < 3 ? bottle : frame, 10);
    }
    a.block(b, 0, shelf, front + .016, w - .074, .027, .018, frame);
  }
  a.face(b, 0, y + 1.155, front, w - .069, 1.61, glass(0x4d8cb3, .28));
  a.block(b, w / 2 - .074, y + 1.144, front - .019, .029, .422, .04, frame);
}

function condiments(a: Atelier, b: Bay, u: number, y: number, v: number) {
  a.block(b, u, y + .013, v, .309, .026, .166, gogiTimber);
  for (const [j, tone] of [0x542726, 0xba4821, 0xaf8a43].entries()) {
    const x = u + .089 * (j - 1), h = j === 1 ? .158 : .197;
    form(a, b, x, y, v, [
      [.026,.034,.034],[h - .044,.039,.039],[h - .014,.023,.023],[h,.022,.022],
    ], paint(tone, Finish.enamel, .28), 12);
    a.round(...locate(b, x, y + h + .012, v), .025, .024, frame, 12);
    a.round(...locate(b, x, y + h + .038, v), .011, .029, silver, 8, .005);
  }
}

// An open two-shelf station breaks the run down the aisle. Keep the service
// end low so the back booths and their uplights stay visible from the door.
function runner({ a, y }: Joinery, { b, depth: d }: Item) {
  const w = b.width;
  for (const k of [-1, 1]) {
    const u = k * (w / 2 - .081);
    for (const t of [-1, 1]) {
      const v = t * (d / 2 - .064);
      a.tube(locate(b, u - .023, y + .075, v), locate(b, u + .023, y + .075, v), .063, frame, 12);
      a.block(b, u, y + .502, v, .035, .787, .035, frame);
      a.shade(b, u, y + .005, v, .192, .204, .53);
    }
    a.block(b, u, y + .527, 0, .022, .682, d - .13, gogiTimber);
  }
  a.block(b, 0, y + .52, d / 2 - .06, w - .14, .697, .032, frame);
  a.block(b, .111, y + .527, 0, .03, .682, d - .113, gogiTimber);
  for (const h of [.17, .496, .864]) {
    a.block(b, 0, y + h, 0, w - .099, .04, d - .065, gogiTimber);
    a.block(b, 0, y + h + .022, 0, w - .113, .008, d - .076, slate);
  }
  for (const k of [-1, 1])
    a.block(b, .465 + .162 * k, y + .521, -.307, .314, .65, .031, oak);
  a.block(b, .471, y + .796, -.329, .121, .013, .019, frame);
  for (let j = 0; j < 3; j++) {
    dishes(a, b, -.634 + j * .269, y + .522, -.153, 5 + j * 2, .104);
    a.block(b, -.634 + j * .269, y + .279, -.104, .235, .17, .347, j % 2 ? frame : slate);
    a.block(b, -.634 + j * .269, y + .32, -.278, .095, .025, .016, silver);
  }
  condiments(a, b, .557, y + .89, .096);
  dishes(a, b, -.23, y + .89, .087, 4);
  dishes(a, b, -.48, y + .89, .027, 6);
  a.block(b, .158, y + .966, -.058, .252, .151, .166, frame);
  a.block(b, .158, y + 1.045, -.058, .15, .009, .021, silver);
  a.block(b, .158, y + 1.075, -.058, .107, .054, .007, chalk);
}

// Short satellite stations. The same carcase turns towards the service aisle
// or the tables, with the heavier overhead equipment confined to the rear.
function service({ a, y }: Joinery, { b, depth: d, kind }: Item) {
  const w = b.width, edge = -d / 2, top = y + .943;
  const prep = kind === 'kitchen';
  a.block(b, 0, y + .089, 0, w - .077, .15, d - .096, frame);
  a.block(b, 0, y + .506, 0, w - .02, .772, d - .057, slate);
  const doors = Math.round(w / .538), span = (w - .042) / doors;
  for (let j = 0; j < doors; j++) {
    const x = span * (j - (doors - 1) / 2);
    a.block(b, x, y + .493, edge + .026, span - .008, .71, .029, prep ? silver : oak);
    a.block(b, x, y + .841, edge + .009, .15, .021, .025, frame);
  }
  a.block(b, 0, top - .024, 0, w, .048, d, prep ? silver : slate);
  if (prep) {
    a.block(b, 0, y + 1.82, d / 2 - .05, w, 1.762, .069, paint(0x7c7977, Finish.ceramic, .63));
    a.block(b, 0, y + 2.43, .017, w, .34, d - .061, steel(0x535358, .62));
    a.block(b, 0, y + 2.26, -.248, w - .16, .021, .04, opal);
    for (const k of [-1, 1]) {
      a.block(b, k * w * .25, y + 1.687, .219, w * .468, .036, .294, silver);
      for (let j = -2; j <= 2; j++) dishes(a, b, k * w * .25 + j * .304, y + 1.705, .22, 3 + j);
      a.block(b, k * w * .32, y + 1.043, -.079, 1.018, .195, .487, silver);
      for (const t of [-1, 1])
        a.round(...locate(b, k * w * .32 + t * .233, y + 1.16, -.075), .183, .055, frame, 16);
    }
  } else {
    a.block(b, 0, top + .059, d / 2 - .038, w - .026, .117, .045, gogiTimber);
    for (const sign of [-1, 1]) {
      a.block(b, sign * (w / 2 - .055), top + .197, .143, .026, .394, .276, gogiOlive);
    }
    a.block(b, 0, top + .407, .143, w - .07, .043, .32, gogiTimber);
    a.block(b, 0, top + .383, .019, w - .16, .009, .016, opal);
    const n = Math.floor(w / .32);
    for (let j = 0; j < n; j++) {
      const x = (j - (n - 1) * .5) * .303;
      dishes(a, b, x, top, .094, 2 + (j * 3) % 7);
      if (j === 1) {
        condiments(a, b, x, top + .429, .142);
        continue;
      }
      if (j % 3 === 2) continue;
      a.round(...locate(b, x, top + .502, .142), .051, .147, j % 2 ? frame : chalk, 12, .063);
      a.round(...locate(b, x, top + .578, .142), .053, .004, slate, 12);
      for (let k = -2; k <= 2; k++)
        a.tube(locate(b, x + .013 * k, top + .58, .138), locate(b, x + .023 * k, top + .68 + .007 * k, .142), .004, silver, 5);
    }
    dishes(a, b, .307 * w, top, -.183, 4);
  }
}

export function gogiService(c: Joinery, i: Item) {
  switch (i.kind) {
    case 'host':
    case 'cash':
    case 'screen':
      return reception(c, i);
    case 'seat': return waitingBench(c, i);
    case 'directory': return promotion(c, i);
    case 'cabinet': return cooler(c, i);
    case 'cart': return runner(c, i);
    case 'kitchen':
    case 'counter': return service(c, i);
  }
}
