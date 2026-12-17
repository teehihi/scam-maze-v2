import { axis, Finish, light, paint, type Atelier, type RectUV, type Skin, type V3 } from './atelier';
import type { Joinery } from './casework';
import { gogiCard } from './gogiArt';
import { rotated, type Item } from './fit';
import { form, random } from './forms';
import { rect, type Point } from './geometry';
import { gogiDiningOak } from './gogiHouse';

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
    a.box(0, top - .055, k * .391, 1.418, .028, .023, gogiDiningOak);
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
  const segments = rx > .09 ? 48 : 24;
  // The two walls meet at the lip. Cap only the inner floor of the dish.
  form(a, local, x, 0, z, [
    [.001, rx * .64, rz * .64], [.005, rx * .73, rz * .73],
    [.021, rx, rz], [.024, rx, rz], [.025, rx - .003, rz - .003],
  ], edge, segments, .67, false);
  form(a, local, x, 0, z, [
    [.025, rx - .003, rz - .003], [.022, rx * .931, rz * .931],
    [.011, rx * .757, rz * .757], [.009, rx * .655, rz * .655],
  ], glaze, segments, .67, false);
  form(a, local, x, 0, z, [[.001, rx * .64, rz * .64], [.009, rx * .655, rz * .655]], glaze, segments, .67);
  a.shade(local, x, -.008, z, rx * 2.075, rz * 2.06, .277);
  a.shade(local, x, -.0076, z, rx * 1.88, rz * 1.88, .345);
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
  a.shade(local, -.137, -.008, .022, .072, .074, .357);
}

// Smooth a folded sheet across its own triangles, keeping a sharp join
// where the cut surface meets its edge. UVs stay attached to the fold.
function sheet(a: Atelier, cols: number, rows: number, sample: (u: number, v: number) => V3,
  skin: Skin, [u0, v0, u1, v1]: RectUV = [0, 0, 1, 1]) {
  const grid = Array.from({ length: rows + 1 }, (_, j) =>
    Array.from({ length: cols + 1 }, (_, i) => sample(i / cols, j / rows)));
  const normals = grid.map((row, j) => row.map((_, i): V3 => {
    const left = row[Math.max(0, i - 1)], right = row[Math.min(cols, i + 1)];
    const bottom = grid[Math.max(0, j - 1)][i], top = grid[Math.min(rows, j + 1)][i];
    const x = right[0] - left[0], y = right[1] - left[1], z = right[2] - left[2];
    const dx = top[0] - bottom[0], dy = top[1] - bottom[1], dz = top[2] - bottom[2];
    const nx = y * dz - z * dy, ny = z * dx - x * dz, nz = x * dy - y * dx;
    const length = Math.hypot(nx, ny, nz) || 1;
    return [nx / length, ny / length, nz / length];
  }));
  const du = (u1 - u0) / cols, dv = (v1 - v0) / rows;
  for (let j = 0; j < rows; ++j) {
    const lo = grid[j], hi = grid[j + 1], n = normals[j], m = normals[j + 1];
    for (let i = 0; i < cols; ++i)
      a.quad(lo[i], lo[i + 1], hi[i + 1], hi[i], skin,
        [u0 + i * du, v0 + j * dv, u0 + (i + 1) * du, v0 + (j + 1) * dv],
        n[i], n[i + 1], m[i + 1], m[i]);
  }
  return grid;
}

// The April sharing plate. Soft, overlapping edges let the cut at the
// front cast a narrow shadow onto the one tucked beneath it.
function shortRibs(a: Atelier) {
  plate(a, 0, 0, .175, .115);
  const rng = random(317);
  const face = paint(0xffeeeb, Finish.gogiBeef, .38);
  const bottom = ([x, , z]: V3): V3 => [x, .011, z];
  for (let i = 0; i < 6; i++) {
    const x = -.116 + .046 * i, length = .081 + .009 * rng();
    const u = .549 + i * .074, angle = .112 * (rng() - .5);
    const side = paint(i % 2 ? 0x9a2434 : 0xb4363e, Finish.enamel, .45);
    const phase = i * 2.12;
    const grid = sheet(a, 9, 17, (s, t) => {
      const side = s * 2 - 1, end = t * 2 - 1;
      const corner = side ** 2 * end ** 6;
      const bend = Math.sin(5.6 * t + phase);
      const fold = Math.sin(8 * t + 1.6 * s + phase) + .31 * Math.cos(18 * t - 4 * s);
      const lip = Math.sqrt(Math.max(0, 1 - side ** 4));
      return [
        x + (s - .5) * (.054 + .003 * bend - .007 * corner) + .004 * bend + angle * end * .1,
        .0195 + .0028 * fold + .004 * lip - side * .0044 - .0022 * corner,
        -end * (length - .01 * corner) + .006 * Math.sin(phase + 2 * s) + .002 * bend,
      ];
    }, face, [u, .575, u + .072, .99]);
    const edge = (l: V3, r: V3) => a.quad(l, r, bottom(r), bottom(l), side);
    const last = grid.at(-1)!;
    for (let j = 0; j < last.length - 1; ++j) {
      edge(grid[0][j + 1], grid[0][j]);
      edge(last[j], last[j + 1]);
    }
    for (let j = 1; j < grid.length; j++) {
      edge(grid[j - 1][0], grid[j][0]);
      edge(grid[j].at(-1)!, grid[j - 1].at(-1)!);
    }
  }
}

function salad(a: Atelier) {
  plate(a, 0, 0, .158, .124);
  const rng = random(32);
  const herbs = [0x417926, 0x639829, 0x35701f, 0x659e3a, 0x7ca636];
  a.shade(local, 0, .0016, 0, .223, .164, .38);
  for (let j = 0; j < 27; j++) {
    const turn = j * 2.4 + rng() * .39, ct = Math.cos(turn), st = Math.sin(turn);
    const outside = j < 12;
    const reach = (outside ? .134 : .147 - j * .00372) + .012 * rng();
    const lift = (outside ? .024 : .018 + j * .00223) + .017 * rng();
    const span = (outside ? .045 : .032) + .012 * rng(), phase = tau * rng();
    const leaf = paint(herbs[j % herbs.length], Finish.gogiGreens, .54);
    // The low outside leaves overlap the lip. Round and curl the tips,
    // then vary the high folds of the smaller leaves in the centre.
    sheet(a, outside ? 24 : 18, 15, (u, v) => {
      const s = u * 2 - 1, tip = v ** 3;
      const wave = Math.sin(9 * s + phase - v * 5.9);
      const edge = .54 * wave + .46 * Math.sin(16 * s + v * 8.1 + phase);
      const r = reach * v + tip * (.012 * edge - .033 * s * s);
      const w = span * s * (.061 + Math.sin(2.21 * v)) * (1 + .132 * Math.sin(15 * v + phase))
        + .009 * Math.sin(4.2 * v) * Math.cos(phase);
      const h = .012 + v * lift + .014 * Math.sin(v * 3.26)
        + Math.abs(w) * (.39 + .266 * Math.cos(v * 8 + phase))
        + .0042 * v * wave + .0075 * tip * edge + .007 * s * v * Math.sin(phase);
      return [r * ct - st * w, h, (r * st + ct * w) * .805];
    }, leaf);
  }
  // Broken, lightly dressed cubes nest in the inner leaves.
  for (let j = 0; j < 10; j++) {
    const x = .043 * Math.cos(j * 2.4), z = .035 * Math.sin(j * 2.4);
    const h = .081 + rng() * .025, w = .009 + .006 * rng(), d = .012 + .004 * rng();
    const b = rotated(local, x, z, .04, j);
    form(a, b, 0, h, 0, [
      [-.016, w * .85, d * .88], [-.013, w, d], [.009, w, d, .003],
      [.013, w * .89, d * .93, .004, -.002],
    ], j % 3 ? porcelain : 0xf4d391, 12, .39);
    for (let k = 0; k < 3; k++)
      a.oval(x + .013 * (rng() - .5), h + .013, z + .013 * (rng() - .5), .0014, .0009, .0023, 0xad7b3c, 6, 3, j + k);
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

// A small tray of vegetable jeon at some tables, separate from the raw cuts.
// Thin overlapping pieces carry browned edges, sliced green onions and seeds.
function jeon(a: Atelier) {
  plate(a, 0, 0, .112, .08);
  const rng = random(201);
  const browned = paint(0x9a5429, Finish.enamel, .86);
  const batter = paint(0xf5cc82, Finish.enamel, .78);
  const green = paint(0x57843a, Finish.gogiGreens, .76);
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * .025, z = .009 * Math.sin(2.3 * j), y = .018 + .0029 * j;
    const b = rotated(local, x, z, .04, j * .61);
    form(a, b, 0, y, 0, [[-.004,.031,.021],[0,.034,.024],[.005,.031,.022]], browned, 12);
    form(a, b, 0, y, 0, [[.0045,.029,.021],[.007,.027,.019]], batter, 12);
    for (let k = 0; k < 5; k++) {
      const u = x + .038 * (rng() - .5), v = z + .029 * (rng() - .5);
      a.oval(u, y+.0077, v, .0011, .0006, .006, green, 7, 3, rng() * tau);
      a.oval(u + .003, y+.0076, v, .0013, .0005, .0017, browned, 6, 3, k);
    }
  }
}

function water(a: Atelier) {
  const brushedSteel = paint(0xb8b8b2, Finish.brushedBand, .53, .58);
  form(a,local,0,0,0,[
    [.001,.029,.029],[.008,.031,.031],[.134,.038,.038],[.139,.037,.037],
    [.139,.033,.033],[.131,.033,.033],[.104,.032,.032],
  ],brushedSteel,26,1,false);
  a.round(0,.103,0,.032,.005,paint(0x647676,Finish.enamel,.34),26);
  a.shade(local,0,-.007,0,.088,.087,.43);
}

function rolls(a: Atelier) {
  plate(a, 0, 0, .115, .079);
  for (let j = 0; j < 5; ++j) {
    const x = (j - 2) * .03, z = .009 * Math.sin(j), r = .014 + .0015 * Math.sin(j * 4);
    const pt = (i: number, t: number): V3 => {
      const a = Math.PI * i / 8;
      return [x + r * Math.cos(a) + t * .003, .026 + r * Math.sin(a), z + (t - .5) * .079];
    };
    const ink = paint(0xffefeb, Finish.gogiBeef, .41);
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
  put('GOGÌ HOUSE water tumbler', water, b, .395, y, .17);
  put('GOGÌ HOUSE jeon platter', jeon, b, -.505, y, .276, 1, 1, 1, -.21);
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
  if (n % 4 === 0 || n % 4 === 2)
    put('GOGÌ HOUSE jeon platter', jeon, b, n % 4 === 0 ? -.425 : .425, height, -.015, 1, 1, 1, n * .43);
  if (n % 5 === 2 && n % 4 !== 1)
    put('GOGÌ HOUSE water tumbler', water, b, -.164, height, -.315);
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
