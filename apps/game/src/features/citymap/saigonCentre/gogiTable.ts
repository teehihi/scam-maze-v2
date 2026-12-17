import { axis, Finish, light, paint, type Atelier, type Skin, type V3 } from './atelier';
import type { Joinery } from './casework';
import { gogiCard } from './gogiArt';
import { rotated, type Item } from './fit';
import { form, random } from './forms';
import { rect, type Point } from './geometry';
import { gogiTimber } from './gogiHouse';

const local = axis(0, 0);
const chrome = paint(0xcbd2da, Finish.brushedRail, .31, .72);
const brushed = paint(0x919298, Finish.brushedBand, .45, .62);
const iron = paint(0x292729, Finish.enamel, .42, .39);
const glaze = paint(0xf3ecdc, Finish.enamel, .29);
const edge = paint(0x674335, Finish.enamel, .35);
const porcelain = paint(0xe5dcc9, Finish.enamel, .38);
const tau = 2 * Math.PI;
const top = .759;

// Cut an actual well into the stone. A drain channel, perforated annulus,
// wire grate and charcoal sit at different heights inside the rolled lip.
export function gogiGrill(a: Atelier, stone: Skin) {
  const hole = Array.from({ length: 40 }, (_, j): Point =>
    [.215 * Math.cos(tau * j / 40), .215 * Math.sin(tau * j / 40)]);
  const outline = rect(-.754, -.427, .754, .427);
  a.plane(outline, top, stone, [hole]);
  a.plane(outline, top - .05, stone, [hole], true);
  for (const k of [-1, 1]) {
    a.face(local, 0, top - .025, k * .427, 1.508, .05, stone, undefined, k > 0);
    a.box(k * .752, top - .025, 0, .004, .05, .854, stone);
    a.box(0, top - .055, k * .391, 1.418, .028, .023, gogiTimber);
    a.box(k * .649, .39, 0, .051, .642, .59, iron);
    a.box(k * .649, .044, 0, .104, .088, .68, iron);
    a.shade(local, k * .649, 0, 0, .214, .79, .58);
  }
  a.box(0, top - .097, 0, 1.371, .088, .75, iron);
  a.box(0, .339, 0, .599, .695, .523, iron);
  a.box(0, .362, 0, .621, .484, .531, paint(0x363536, Finish.enamel, .58));
  a.round(0, top - .122, 0, .222, .169, iron, 40);
  form(a, local, 0, top, 0, [
    [-.05,.215,.215],[0,.236,.236],[.007,.232,.232],
    [.008,.215,.215],[.003,.207,.207],[-.037,.192,.192],[-.041,.175,.175],
  ], chrome, 48, 1, false);
  a.round(0, top - .042, 0, .187, .009, iron, 40);
  for (let j = 0; j < 40; j++) {
    const t = tau * j / 40;
    a.beam([.194 * Math.cos(t), top - .03, .194 * Math.sin(t)],
      [.203 * Math.cos(t), top - .009, .203 * Math.sin(t)], .009, .003, iron);
  }
  for (let j = -8; j <= 8; j++) {
    const x = j * .021, reach = Math.sqrt(.186 ** 2 - x * x);
    a.tube([x, top - .012, -reach], [x, top - .012, reach], .0032, brushed, 6);
    a.tube([-reach, top - .017, x], [reach, top - .017, x], .0024, brushed, 5);
  }
  a.box(.274, top + .002, 0, .052, .006, .153, iron);
  a.round(.274, top + .009, .027, .017, .011, brushed, 12);
  a.round(.274, top + .007, -.037, .006, .004, light(0xe26239, .92), 8);
}

function plate(a: Atelier, x: number, z: number, rx: number, rz: number) {
  // The two walls meet at the lip. Cap only the inner floor of the dish.
  form(a, local, x, 0, z, [
    [.001, rx * .64, rz * .64], [.005, rx * .73, rz * .73],
    [.021, rx, rz], [.024, rx, rz], [.025, rx - .003, rz - .003],
  ], edge, 24, .67, false);
  form(a, local, x, 0, z, [
    [.025, rx - .003, rz - .003], [.022, rx * .931, rz * .931],
    [.011, rx * .757, rz * .757], [.009, rx * .655, rz * .655],
  ], glaze, 24, .67, false);
  form(a, local, x, 0, z, [[.001, rx * .64, rz * .64], [.009, rx * .655, rz * .655]], glaze, 24, .67);
  a.shade(local, x, -.008, z, rx * 2.16, rz * 2.09, .43);
}

function place(a: Atelier) {
  plate(a, 0, 0, .103, .079);
  // Stainless spoon and chopsticks on a narrow walnut rest.
  a.box(.151, .009, -.041, .084, .018, .023, edge);
  for (const u of [.13, .142])
    a.tube([u, .019, -.125], [u, .022, .094], .002, chrome, 6, .0033);
  a.tube([.176, .021, -.062], [.176, .022, .096], .0043, chrome, 7);
  a.oval(.176, .019, -.078, .017, .005, .031, chrome, 10, 5);
  a.shade(local, .151, -.008, -.041, .116, .048, .41);
  form(a, local, -.137, 0, .022, [
    [.001,.027,.027], [.008,.029,.029], [.087,.036,.036],
    [.093,.035,.035], [.093,.032,.032], [.087,.032,.032], [.066,.03,.03],
  ], porcelain, 24, 1, false);
  a.round(-.137, .066, .022, .03, .003, paint(0x5d3922, Finish.enamel, .18), 24);
  a.shade(local, -.137, -.008, .022, .098, .1, .55);
}

// One swatch spread across six overlapping slices. Vary their length and fold
// each on its own centre line, leaving the cut edge visible above the dish.
function shortRibs(a: Atelier) {
  plate(a, 0, 0, .175, .115);
  const cut = paint(0xffffff, Finish.gogiArtwork, .38);
  for (let i = 0; i < 6; i++) {
    const x = -.116 + .046 * i, length = .084 + .009 * Math.cos(11 * i + 4);
    const u = .549 + i * .074;
    const side = paint(i % 2 ? 0xac303b : 0xc73c49, Finish.enamel, .42);
    const pt = (j: number, k: number, base = false): V3 => {
      const t = k / 9, corner = j * j * Math.pow(2 * t - 1, 6);
      return [x + j * (.026 - .004 * corner) + .004 * Math.sin(6 * t + i),
        base ? .011 : .023 + .0025 * Math.sin(t * 11 + i) - j * .0035 - .003 * corner,
        (1 - 2 * t) * (length - .008 * corner) + .007 * j * Math.sin(i)];
    };
    for (let k = 0; k < 9; k++) {
      for (const j of [-1, 0]) {
        const left = u + (j + 1) * .036;
        a.quad(pt(j, k), pt(j + 1, k), pt(j + 1, k + 1), pt(j, k + 1), cut,
          [left, .573 + k * .0465, left + .036, .573 + (k + 1) * .0465]);
      }
      for (const j of [-1, 1])
        a.quad(pt(j, k), pt(j, k + 1), pt(j, k + 1, true), pt(j, k, true), side);
    }
    for (const k of [0, 9]) for (const j of [-1, 0])
      a.quad(pt(j, k), pt(j + 1, k), pt(j + 1, k, true), pt(j, k, true), side);
  }
}

function salad(a: Atelier) {
  plate(a, 0, 0, .158, .124);
  const rng = random(32);
  const herbs = [0x528726, 0x86a32c, 0x477521, 0x70a732, 0x97b939];
  a.oval(0, .037, 0, .116, .027, .081, 0x416521, 16, 7);
  for (let j = 0; j < 23; j++) {
    const turn = j * 2.4, ct = Math.cos(turn), st = Math.sin(turn);
    const reach = .154 - j * .003, lift = .025 + j * .0027 + .018 * rng();
    const color = paint(herbs[j % herbs.length], Finish.enamel, .65);
    const p = (i: number, k: number): V3 => {
      const f = i / 9, tip = f ** 3, s = k / 4;
      const r = reach * f + tip * (.006 * Math.sin(k * 2.63 + j) - .018 * s * s);
      const w = .046 * s * (1 + .141 * Math.sin(i * 2 + j)) * Math.sin(f * 1.83);
      const h = .018 + f * lift + .014 * Math.sin(f * 4)
        + Math.abs(w) * (.41 + .18 * Math.cos(i * 2 + j)) + .006 * tip * Math.cos(k * 2.15 + j);
      return [r * ct - st * w, h, (r * st + ct * w) * .82];
    };
    for (let i = 0; i < 9; i++) {
      for (let k = -4; k < 4; k++)
        a.quad(p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k), color);
      a.tube(p(i, 0), p(i + 1, 0), .0017, 0xc9d475, 4, .001, false);
    }
  }
  for (let j = 0; j < 10; j++) {
    const x = .042 * Math.cos(j * 2.4), z = .035 * Math.sin(j * 2.4);
    const h = .076 + rng() * .031;
    a.box(x, h, z, .024, .035, .03, j % 3 ? porcelain : 0xf6d497, j);
    for (let k = 0; k < 3; k++)
      a.oval(x + .012 * (rng() - .5), h + .018, z + .012 * (rng() - .5), .002, .001, .003, 0xad7b3c, 6, 3);
  }
}

function tongs(a: Atelier) {
  // Folded tongs sit across the edge of the grill, away from the settings.
  for (const k of [-1, 1]) {
    const start: V3 = [.117 + k * .024, .019, -.121 + k * .014];
    a.beam(start, [.196, .023, -.35], .012, .012, chrome);
    a.beam(start, [start[0], .011, start[2] + .028], .021, .01, brushed);
  }
}

function sides(a: Atelier) {
  const rng = random(87);
  for (let j = -1; j <= 1; j++) {
    const x = j * .12;
    plate(a, x, .317, .053, .042);
    form(a, local, x, 0, .317, [[.009,.034,.027],[.014,.04,.033]],
      paint([0x8e3218,0x5c311c,0xdaa044][j + 1], Finish.enamel, .19), 16, .71);
    for (let k = 0; k < 12; k++) {
      const u = x + (rng() - .5) * .058, z = .317 + (rng() - .5) * .04;
      if (j < 0) {
        const skin = [0xee661e, 0xba3018, 0xe79f48][k % 3];
        a.box(u, .016 + k * .001, z, .011, .005, .022, skin, k * 2.4);
      } else if (j > 0) {
        if (k < 5) a.oval(u, .015 + k * .002, z, .008, .004, .013, 0xffdc94, 10, 5, k);
      } else a.oval(u, .015, z, .0017, .001, .003, k % 3 ? 0x91a542 : 0xedd198, 6, 3, k);
    }
  }
}

function rolls(a: Atelier) {
  plate(a, 0, 0, .115, .079);
  for (let j = 0; j < 5; ++j) {
    const x = (j - 2) * .03, z = .009 * Math.sin(j), r = .014 + .0015 * Math.sin(j * 4);
    const pt = (i: number, t: number): V3 => {
      const a = Math.PI * i / 8;
      return [x + r * Math.cos(a) + t * .003, .026 + r * Math.sin(a), z + (t - .5) * .079];
    };
    const ink = paint(0xffffff, Finish.gogiArtwork, .41);
    for (let i = 0; i < 16; i++) {
      const u = .55 + .089 * j + i * .0055;
      a.quad(pt(i, 0), pt(i + 1, 0), pt(i + 1, 1), pt(i, 1), ink, [u, .581, u + .0055, .982]);
    }
    a.tube([x, .026, z - .04], [x + .003, .026, z + .04], r - .0009, 0xb84f4a, 16);
    a.tube([x, .026, z - .041], [x + .003, .026, z + .041], .01, 0xffd1b9, 12);
    a.tube([x, .026, z - .042], [x + .003, .026, z + .042], .006, 0xa3292e, 10);
  }
}

// Two transverse booths are being set for sharing, as in the April view.
// A lid sits on the rolled rim until the cold platters have been moved.
function sharing({ put, st }: Joinery, { b }: Item, y: number) {
  put('GOGÌ HOUSE grill cover', a => a.round(0, .011, 0, .236, .007, st.top, 48), b, 0, y, 0);
  put('GOGÌ HOUSE short ribs', shortRibs, b, -.523, y, -.157, 1, 1, 1, -.157);
  put('GOGÌ HOUSE rolled cuts', rolls, b, -.522, y, .084, 1, 1, 1, .14);
  put('GOGÌ HOUSE salad', salad, b, -.158, y + .014, -.123, 1, 1, 1, -.08);
  put('GOGÌ HOUSE short ribs', shortRibs, b, .142, y + .014, .083, 1.11, 1, 1.25, .122);
  put('GOGÌ HOUSE rolled cuts', rolls, b, .147, y + .014, -.228, 1.09, 1, 1, -.16);
  put('GOGÌ HOUSE porcelain setting', place, b, .521, y, -.224, 1, 1, 1, Math.PI);
}

export function gogiMeal(c: Joinery, i: Item, floor: number, covered: boolean) {
  const { put, a, st } = c, { b, number: n } = i;
  put('GOGÌ HOUSE inset charcoal grill', a => gogiGrill(a, st.top), b, 0, floor, 0);
  const height = floor + top;
  if (covered) return sharing(c, i, height);
  for (const k of [-1, 1]) {
    for (const side of [-1, 1])
      put('GOGÌ HOUSE porcelain setting', place, b, side * .428, height, k * .266, 1, 1, 1, k < 0 ? Math.PI : 0);
  }
  if (n % 3 === 1 || n % 5 === 0) put('GOGÌ HOUSE banchan', sides, b, 0, height, 0);
  if (n % 4 === 1) {
    put('GOGÌ HOUSE short ribs', shortRibs, b, .478, height, -.012, 1, 1, 1, .03);
    put('GOGÌ HOUSE salad', salad, b, -.46, height, 0, 1, 1, 1, -.17);
    put('GOGÌ HOUSE tongs', tongs, b, 0, height, 0);
    return;
  }
  if (n % 3 === 2) return;
  const u = n % 2 ? .698 : -.698;
  a.block(b, u, height + .009, 0, .075, .018, .144, iron);
  a.block(b, u, height + .111, 0, .009, .191, .128, porcelain);
  const card = rotated(b, u, 0, .128, Math.PI / 2);
  for (const k of [-1, 1]) gogiCard(a, card, 0, height + .111, k * .006, .117, .181, false, k > 0);
}
