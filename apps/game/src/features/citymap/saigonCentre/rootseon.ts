import { type Atelier, Finish, glass, paint, steel, veneer } from './atelier';
import { rotated, type Item } from './fit';
import type { Joinery } from './casework';
import type { Bay } from './geometry';
import type { Mill } from './studio';

export const rootseonUnit = 'L5-16';
const burgundy = paint(0x612b35, Finish.enamel, .38);
const maple = veneer(0x986240);
const topWood = veneer(0xc99764);
const oxGold = steel(0xb5854e, .5);
const linen = paint(0xe5cfad, Finish.fabric, .71);
const ricePaper = paint(0xe9d7b0, Finish.stone, .59);
const dark = paint(0x422a21, Finish.enamel, .49);
const olive = paint(0x696449, Finish.enamel, .45);
const bone = paint(0xe3c6a0, Finish.enamel, .53);
const lid = glass(0xf0e5cd, .09);
const driedRoot = paint(0xa97548, Finish.stone, .58);
export const rootseonFinish = { maple, burgundy, topWood, oxGold };

export function rootseonCard(a: Atelier, b: Bay, u: number, y: number, v: number, w: number, h: number, mill: Mill, inside = false) {
  const sign = inside ? 1 : -1;
  a.face(b, u, y, v, w, h, burgundy, undefined, inside);
  a.face(b, u, y - h * .044, v + sign * .002, w * .908, h * .903, ricePaper, undefined, inside);
  const markH = Math.min(w * .286, h * .28);
  mill.print.suppliedSign(rootseonUnit, a, b, u, y + h * .225, v + sign * .005, markH, inside);
  mill.print.sign(a, b, u, y - h * .055, v + sign * .006, w * .84, h * .086, 'TRÀ SÂM HÀN QUỐC', 0x412820, 3, 1, inside);
  if (h > .5) {
    a.face(b, u, y - h * .194, v + sign * .003, w * .57, .009, oxGold, undefined, inside);
    mill.print.sign(a, b, u, y - h * .303, v + sign * .006, w * .8, h * .068, 'TRÀ GÓI  ·  HỘP QUÀ', 0x5c3b31, 3, 1, inside);
  }
}

const wraps = [burgundy, ricePaper, olive, dark];
function gift(a: Atelier, u: number, y: number, v: number, facing: number, shape: number, shade: number) {
  const bay = rotated({ x: 0, z: 0, dx: 1, dz: 0, width: 1 }, u, v, 1, facing);
  const w = shape ? .192 : .174, d = shape ? .128 : .157, h = shape ? .114 : .192;
  const col = wraps[shade], band = shade === 1 ? burgundy : linen;
  a.block(bay, 0, y + h / 2, 0, w, h, d, col);
  a.block(bay, 0, y + h * .79, 0, w + .006, .014, d + .006, shade === 1 ? bone : oxGold);
  a.face(bay, 0, y + h * .46, -d / 2 - .002, w * .72, h * .5, band);
  a.face(bay, 0, y + h * .52, -d / 2 - .003, w * .48, .009, shade === 1 ? linen : burgundy);
  a.face(bay, 0, y + h * .38, -d / 2 - .003, w * .31, .004, shade === 1 ? linen : dark);
}

function tin(a: Atelier, x: number, y: number, z: number, shade: number) {
  const r = .067, h = shade % 2 ? .132 : .157;
  a.round(x, y + h * .5, z, r, h, wraps[shade], 14);
  a.round(x, y + h - .011, z, r + .003, .022, oxGold, 14);
  a.round(x, y + h * .51, z, r + .001, h * .37, shade === 1 ? burgundy : ricePaper, 14);
  a.round(x, y + h * .51, z, r + .002, .006, shade === 1 ? bone : burgundy, 14);
}

function drySpecimen(a: Atelier, x: number, z: number) {
  a.box(x, .02, z, .474, .04, .313, dark);
  a.box(x, .043, z, .438, .008, .275, linen);
  a.oval(x - .031, .078, z + .018, .089, .027, .034, driedRoot, 11, 6, -.33);
  a.oval(x - .125, .083, z + .055, .044, .021, .024, driedRoot, 9, 5, -.37);
  const y = .071;
  a.tube([x + .019, y + .011, z - .014], [x + .093, y, z - .047], .018, driedRoot, 7, .011);
  a.tube([x + .093, y, z - .047], [x + .18, y - .012, z - .093], .01, driedRoot, 7, .003);
  a.tube([x + .018, y, z + .026], [x + .075, y - .006, z + .071], .014, driedRoot, 7, .008);
  a.tube([x + .075, y - .006, z + .071], [x + .165, y - .019, z + .106], .008, driedRoot, 7, .002);
  a.tube([x + .066, y + .002, z - .029], [x + .153, y - .018, z + .012], .006, driedRoot, 7, .002);
  for (const k of [-1, 1]) {
    a.box(x, .113, z + k * .145, .465, .155, .006, lid);
    a.box(x + k * .229, .113, z, .006, .155, .284, lid);
  }
  a.box(x, .191, z, .466, .006, .293, lid);
}

// Reuse the two original counter tops: first for packaged tea and a small
// educational specimen, second for the gift wall and single tasting set.
export function rootseonStock(a: Atelier, display: number) {
  if (display === 0) {
    a.box(.71, .026, -.18, 1.53, .052, .4, topWood);
    a.box(.73, .126, .212, 1.46, .093, .339, maple);
    for (let j = 0; j < 7; j++) tin(a, .13 + j * .197, .052, -.228, (j + 1) % 4);
    for (let j = 0; j < 6; j++) gift(a, .21 + j * .206, .173, .198, 0, 0, Math.floor(j / 2) % 3);
    drySpecimen(a, -1.52, -.207);
    a.box(-.198, .018, -.300, .212, .036, .154, burgundy);
    return;
  }
  a.box(-.492, .029, 0, 2.14, .058, .699, topWood);
  a.box(-.484, .118, .15, 2.104, .121, .353, maple);
  for (let j = 0; j < 6; j++) {
    const x = -1.42 + j * .351, tone = [0, 0, 1, 1, 3, 2][j];
    gift(a, x, .058, -.184, 0, 1, tone);
    gift(a, x, .178, .154, Math.PI, 0, tone);
    if (j % 2 === 0) gift(a, x - .022, .186, -.19, .16, 1, tone);
  }
  a.box(1.014, .023, -.05, .641, .046, .372, dark);
  a.round(.885, .149, -.035, .111, .208, burgundy, 16, .075);
  a.round(.885, .256, -.035, .085, .014, oxGold, 15);
  a.round(.885, .282, -.035, .03, .041, burgundy, 10);
  a.tube([.957, .171, -.035], [1.076, .221, -.035], .027, burgundy, 8, .018);
  for (const z of [-.163, .055]) {
    a.round(1.21, .065, z, .063, .04, linen, 12);
    a.round(1.21, .101, z, .052, .037, burgundy, 12);
  }
}

export function rootseonCounter(c: Joinery, i: Item, top: number) {
  const { a, mill, y } = c, { b, depth, number } = i;
  for (const k of [-1, 1]) {
    const v = k * (depth / 2 + .003);
    a.face(b, 0, y + .576, v, 1.41, .286, burgundy, undefined, k > 0);
    mill.print.suppliedSign(rootseonUnit, a, b, 0, y + .576, v + k * .003, .228, k > 0);
  }
  c.put('Rootseon stock ' + number, (stock) => rootseonStock(stock, number), b, 0, top, 0);
  if (number === 1) {
    const baffle = rotated(b, b.width * .391, -.209, .232, -.12);
    a.block(baffle, 0, top + .145, 0, .244, .29, .047, maple);
    rootseonCard(a, baffle, 0, top + .148, -.027, .229, .261, mill);
  }
}
