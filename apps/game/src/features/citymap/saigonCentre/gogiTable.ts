import { axis, Finish, light, paint, type Atelier, type Skin } from './atelier';
import type { Joinery } from './casework';
import { gogiCard } from './gogiArt';
import { rotated, type Item } from './fit';
import { form, random } from './forms';
import { gogiBlenderSlab } from './gogiDiningAssets';
import { gogiUtensils } from './gogiUtensils';
import { gogiTongs } from './gogiTongs';
import { drawDiningFood, type DiningFood } from './diningFoodAssets';
import { serviceTableState, tableArtNoise, tableSettingPose } from './serviceTableState';

const local = axis(0, 0);
const chrome = paint(0xcbd2da, Finish.brushedRail, .31, .72);
const brushed = paint(0x919298, Finish.brushedBand, .45, .62);
const iron = paint(0x292729, Finish.enamel, .42, .39);
const apron = paint(0x4d4339, Finish.wood, .76);
const baseSteel = paint(0x383634, Finish.enamel, .79, .12);
const glaze = paint(0xf3ecdc, Finish.enamel, .29);
const edge = paint(0x674335, Finish.enamel, .35);
const porcelain = paint(0xe5dcc9, Finish.enamel, .38);
const tau = 2 * Math.PI;
const top = .759;

// Cut an actual well into the stone. A drain channel, perforated annulus,
// wire grate and charcoal sit at different heights inside the rolled lip.
export function gogiGrill(a: Atelier, _stone: Skin, table = 0, used = false) {
  gogiBlenderSlab(a);
  // Recessed frame closes the bearing line below the 38 mm quartz, while
  // leaving the softened stone edge clearly visible from the seated side.
  for (const k of [-1, 1]) {
    a.box(0, top - .048, k * .356, 1.36, .021, .034, baseSteel);
    a.box(k * .665, top - .048, 0, .034, .021, .693, baseSteel);
    a.box(0, top - .055, k * .391, 1.418, .028, .023, apron);
    a.box(k * .649, .39, 0, .051, .642, .59, baseSteel);
    a.box(k * .649, .044, 0, .104, .088, .68, baseSteel);
    a.shade(local, k * .649, 0, 0, .214, .79, .58);
  }
  a.box(0, top - .097, 0, 1.371, .088, .75, iron);
  a.box(0, .339, 0, .599, .695, .523, iron);
  a.box(0, .362, 0, .621, .484, .531, paint(0x363536, Finish.enamel, .58));
  a.round(0, top - .122, 0, .222, .169, iron, 40);
  form(a, local, 0, top, 0, [
    [-.05,.215,.215],[0,.236,.236],[.007,.232,.232],
    [.008,.215,.215],[.003,.207,.207],[-.037,.192,.192],[-.041,.175,.175],
  ], chrome, 64, 1, false);
  // Recessed heat-affected inner band, distinct from the frequently wiped rim.
  // Keep the colour confined to steel inside the opening, not the quartz.
  const heatBand = paint(used ? 0x645444 : 0x5f5853, Finish.brushedRail, .58, .69);
  form(a, local, 0, top, 0, [
    [-.037,.1919,.1919],[-.022,.197,.197],[-.008,.2039,.2039],
  ], heatBand, 64, 1, false);
  a.round(0, top - .042, 0, .187, .009, iron, 40);
  for (let j = 0; j < 40; j++) {
    const t = tau * j / 40;
    a.beam([.194 * Math.cos(t), top - .03, .194 * Math.sin(t)],
      [.203 * Math.cos(t), top - .009, .203 * Math.sin(t)], .009, .003, iron);
  }
  const darkWire = paint(used ? 0x6c5945 : 0x75726e, Finish.brushedBand, .54, .64);
  const cleanWire = paint(0xa09b94, Finish.brushedBand, .43, .69);
  for (let j = -8; j <= 8; j++) {
    const x = j * .021, reach = Math.sqrt(.186 ** 2 - x * x);
    const r = tableArtNoise(table, j + 37);
    a.tube([x, top - .012, -reach], [x, top - .012, reach], .0032,
      used && r < .73 ? darkWire : cleanWire, 9);
    a.tube([-reach, top - .017, x], [reach, top - .017, x], .0024,
      r > .62 ? darkWire : brushed, 8);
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
  gogiUtensils(a);
  form(a, local, -.137, 0, .022, [
    [.001,.027,.027], [.008,.029,.029], [.087,.036,.036],
    [.093,.035,.035], [.093,.032,.032], [.087,.032,.032], [.066,.03,.03],
  ], porcelain, 24, 1, false);
  a.round(-.137, .066, .022, .03, .003, paint(0x5d3922, Finish.enamel, .18), 24);
  a.shade(local, -.137, -.008, .022, .072, .074, .357);
}

// Food packs are authored separately from the ceramic so the same dishes
// can also sit on a tray, a larger platter or another restaurant's ware.
function rawPlatter(a:Atelier, food:DiningFood) {
  plate(a, 0, 0, .175, .115);
  // Soft plate-level contact occlusion for the low, overlapping portions.
  a.shade(local, .008, .00032, .002, .224, .134, .56);
  if (food.startsWith('beef')) {
    // A shallow stain of thin tare, not a raised mass of opaque sauce.
    a.rug(local, .010, .00953, .003, .225, .121, paint(0xb97032, Finish.diningTareFilm, .34, 0, .77));
  }
  drawDiningFood(a, food);
}
function leafPlatter(a:Atelier, food:DiningFood) {
  plate(a, 0, 0, .158, .124);
  a.shade(local, .001, .00035, .003, .223, .141, .46);
  drawDiningFood(a, food);
}
function rolls(a: Atelier, variant: 'A'|'B') {
  plate(a, 0, 0, .115, .079);
  drawDiningFood(a, `roll${variant}`);
}
function sides(a: Atelier, variant:'A'|'B') {
  for (let j = -1; j <= 1; j++) {
    const x=j*.12;
    plate(a,x,.317,.053,.042);
    const dish:DiningFood=j<0?`kimchi${variant}`:j===0?`sauce${variant}`:`garlic${variant}`;
    drawDiningFood(a,dish,[x,j<0?.003:0,.317]);
    if(j===1)drawDiningFood(a,`chili${variant}`,[x+.016,.001,.324]);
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

// Two transverse booths are being set for sharing, as in the April view.
// A lid sits on the rolled rim until the cold platters have been moved.
function sharing({ put, st }: Joinery, { b }: Item, y: number) {
  put('GOGÌ HOUSE grill cover', a => a.round(0, .011, 0, .236, .007, st.top, 48), b, 0, y, 0);
  put('GOGÌ HOUSE raw ribs A', a => rawPlatter(a,'beefA'), b, -.523, y, -.157, 1, 1, 1, -.157);
  put('GOGÌ HOUSE rolled cuts A', a => rolls(a,'A'), b, -.522, y, .084, 1, 1, 1, .14);
  put('GOGÌ HOUSE greens B', a => leafPlatter(a,'greensB'), b, -.158, y + .014, -.123, 1, 1, 1, -.08);
  put('GOGÌ HOUSE raw pork B', a => rawPlatter(a,'porkB'), b, .142, y + .014, .083, 1.11, 1, 1.25, .122);
  put('GOGÌ HOUSE rolled cuts B', a => rolls(a,'B'), b, .147, y + .014, -.228, 1.09, 1, 1, -.16);
  put('GOGÌ HOUSE porcelain setting', place, b, .521, y, -.224, 1, 1, 1, Math.PI);
  put('GOGÌ HOUSE water tumbler', water, b, .395, y, .17);
  put('GOGÌ HOUSE jeon platter', jeon, b, -.505, y, .276, 1, 1, 1, -.21);
}

export function gogiMeal(c: Joinery, i: Item, floor: number, covered: boolean) {
  const { put, a, st } = c, { b, number: n } = i;
  const referenceSetting = n % 4 === 1;
  const state = serviceTableState(n, referenceSetting);
  const variation = n % 3 ? 'A' : 'B';
  put('GOGÌ HOUSE inset charcoal grill', a => gogiGrill(a, st.top, n, state === 'dining' || state === 'finished'), b, 0, floor, 0);
  const height = floor + top;
  if (covered) return sharing(c, i, height);
  let corner = 0;
  for (const k of [-1, 1]) {
    for (const side of [-1, 1]) {
      const index = corner++;
      if (state === 'reset' || (state === 'setting' && k > 0) || (state === 'finished' && index === 3)) continue;
      const delta = referenceSetting ? { x: 0, z: 0, yaw: 0 } : tableSettingPose(n, index, state);
      put('GOGÌ HOUSE porcelain setting', place, b, side * .428 + delta.x, height, k * .266 + delta.z,
        1, 1, 1, (k < 0 ? Math.PI : 0) + delta.yaw);
    }
  }
  if (state === 'served' || state === 'dining') {
    if (n % 3 === 1 || !referenceSetting) put(`GOGÌ HOUSE banchan ${variation}`, a => sides(a,variation), b, 0, height, 0);
    if (state === 'dining') {
      put('GOGÌ HOUSE jeon platter', jeon, b, -.43, height, .005, 1, 1, 1, -.18);
      put(`GOGÌ HOUSE rolled cuts ${variation}`, a => rolls(a,variation), b, .46, height, -.005, .84, 1, .84, .16);
    } else {
      put(`GOGÌ HOUSE raw ribs ${variation}`, a => rawPlatter(a,`beef${variation}`), b, .478, height, -.012, 1, 1, 1, .03);
      put(`GOGÌ HOUSE greens ${variation}`, a => leafPlatter(a,`greens${variation}`), b, -.46, height, 0, 1, 1, 1, -.17);
    }
    // Rest the spring on the far clear strip, not across the hot grate.
    put('GOGÌ HOUSE spring-loop tongs', gogiTongs, b, .122, height, -.345, 1, 1, 1, -1.34);
    return;
  }
  if (state === 'finished') {
    put('GOGÌ HOUSE water tumbler', water, b, -.164, height, -.315);
    return;
  }
  if (state === 'setting') return;
  const u = n % 2 ? .698 : -.698;
  a.block(b, u, height + .009, 0, .075, .018, .144, iron);
  a.block(b, u, height + .111, 0, .009, .191, .128, porcelain);
  const card = rotated(b, u, 0, .128, Math.PI / 2);
  for (const k of [-1, 1]) gogiCard(a, card, 0, height + .111, k * .006, .117, .181, false, k > 0);
}
