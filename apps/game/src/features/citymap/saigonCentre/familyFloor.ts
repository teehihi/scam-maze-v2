import { isLastSportBay } from './lastSportBays';
import { fourSideMark,fourSideStock } from './fourSideConcessions';
import { isLevelThreeEdit } from './levelThreeEdit';
import { tamotrekItem } from './tamotrek';
import { isArcadeSpecialist } from './arcadeSpecialists';
import { mirukoItem } from './mirukoHouse';
import { kapsumiItem } from './kapsumi';
import { yamareiItem, yamareiUnit } from './yamareiKeys';
import { inningItem, inningUnit } from './urbanInning';
import { wilvexItem, wilvexUnit } from './wilvexTennis';
import { familyPairItem } from './blokoniqBalimiu';
import { stanveilItem } from './stanveil';
import { kidfoliaItem } from './kidfolia';
import { Atelier, axis, black, brass, Finish, light, paint, porcelain, steel, veneer } from './atelier';
import { casework, type Joinery } from './casework';
import { familySet, type FamilySet } from './familyGoods';
import { clothingRail, sportsTable, sportsWindow, trainingWall } from './familySport';
import { facesVoid, rotated, type Room, type Item } from './fit';
import { form } from './forms';
import { kivaferCabinet, kivaferUnit } from './kivafer';
import { hurovaCabinet, hurovaUnit, hurovaWall } from './hurova';
import { jenPelloChairStock, jenPelloChairFinishes, jenPelloPlate, jenPelloUnit } from './jenPello';
import { norikasaCabinet, norikasaUnit } from './norikasa';
import { koluverraDisplay, koluverraUnit, koluverraWall } from './koluverra';
import { akemoriUnit, homeEditorialPanel, homeEditorialStock, isHomeEditorial, kookUnit } from './homeEditorial';
import type { Bay } from './geometry';
import type { Space } from './programme';

const oak = veneer(0xcc9665);
const endgrain = veneer(0x9c623b);
const pine = paint(0x254039, Finish.enamel, 0.36);
const ribbon = light(0xffedbf, 1.9);
const twill = (rgb: number) => paint(rgb, Finish.textile, 0.76);
const origin = axis(0, 0);

function range(s: Space, i: number, level: number, seed: number): FamilySet {
  if (level === 0 && seed % 3 !== 0) return 'cartons';
  if (s.use === 'toys') {
    if (level > 0 && level < 4 && (seed + i) % 4 === 1) return 'cartons';
    return (i + seed + Math.floor(level / 2)) % 3 === 0 ? 'plush' : 'train';
  }
  if (s.use === 'bedding' || s.use === 'kids') return 'towels';
  if (s.id === 'L3-07') return level === 1 && seed % 3 === 2 ? 'stoneware' : 'cookware';
  if (s.id === 'L3-51') return seed % 3 ? 'towels' : 'stoneware';
  return level === 2 && i % 3 === 0 ? 'cookware' : 'stoneware';
}

function row(c: Joinery, b: Bay, h: number, span: number, v: number, level: number, seed: number) {
  if(c.s.id==='L3-11') return fourSideStock(c,c.s.id,b,0,h,v,span,seed+level);
  const n = Math.max(1, Math.round(span / 1.081)),
    step = span / n;
  for (let j = 0; j < n; j++) {
    const u = (j - (n - 1) / 2) * step;
    const editorial = c.s.id;
    if (isHomeEditorial(editorial)) {
      const group = (seed + (editorial === kookUnit ? level : level * 3) + j + (level % 2)) % 4;
      const size = .90 + .04 * ((j + seed + level) % 3);
      c.put(editorial+' stock '+group,(a)=>homeEditorialStock(a,editorial,group),
        b,u,h,v,Math.min(step-.05,size),size,size);
      c.a.shade(b,u,h-.008,v,Math.min(step,.92),.396,.38);
      continue;
    }
    const key = range(c.s, j, level, seed);
    const style = (Math.floor(j / 2) + seed + level) % 2;
    const size = 0.92 + 0.06 * ((j + seed * 3 + level) % 3);
    const sx = Math.min(step - 0.026, size);
    c.put('L3 ' + key + ' ' + style, (a) => familySet(a, key, style), b, u, h, v, sx, size, size);
    c.a.shade(b, u, h - 0.008, v, Math.min(step, 1.03), 0.431, 0.45);
  }
}

function wall(c: Joinery, i: Item) {
  const { a, y, s, st, mill } = c,
    { b, depth: d } = i,
    w = b.width;
  const toys = s.use === 'toys',
    back = toys ? st.lining : st.backing;
  a.block(b, 0, y + 1.392, d / 2 - 0.073, w, 2.784, 0.102, back);
  a.block(b, 0, y + 0.146, 0, w, 0.272, d - 0.034, st.cabinetry);
  const count = Math.max(1, Math.round(w / 1.835)),
    step = (w - 0.064) / count;
  const editorial = isHomeEditorial(s.id);
  const crown = toys || editorial ? st.fascia : pine;
  a.block(b, 0, y + 2.716, 0, w, 0.283, d, crown);
  a.block(b, 0, y + 2.566, -d / 2 + 0.077, w, 0.016, 0.046, editorial ? st.lamp : ribbon);
  // Interrupt long runs of product with a signed alcove on alternate bays.
  if (s.id==='L3-11') fourSideMark(c,s.id,b,0,y+2.713,-d/2-.005,w-.142,.218);
  else if (editorial) mill.print.suppliedSign(s.id, a, b, 0, y + 2.715, -d / 2 - .005, .243);
  else mill.print.sign(a, b, 0, y + 2.714, -d / 2 - 0.005, w - 0.142, 0.216, (s.id==='L3-41' || s.id==='L3-36' || s.id==='L3-37' || s.id==='L3-32' || s.id==='L3-02' || s.id==='L3-03' ? s.displayName ?? s.name : s.name), 0xffeed3, st.style);
  for (let j = 0; j <= count; j++) {
    const x = (j - count / 2) * step;
    a.block(b, x, y + 1.419, 0, 0.062, 2.32, d, editorial ? st.cabinetry : toys ? porcelain : oak);
    if (j === count) break;
    const center = x + step / 2;
    const seed = s.variant + i.number * 3 + j;
    const accent = seed % 4 === 0;
    for (let k = 0; k < 5; k++) {
      const h = y + 0.312 + k * 0.458;
      if (accent && k > 1 && k < 4) continue;
      a.block(b, center, h - 0.019, -0.024, step - 0.061, 0.038, d - 0.093, st.top);
      a.block(b, center, h - 0.027, -d / 2 + 0.022, step - 0.061, 0.02, 0.018, st.trim);
      a.block(b, center, h - 0.043, -d / 2 + 0.055, step - 0.109, 0.014, 0.027, editorial ? st.lamp : ribbon);
      if (k === 1 && accent) {
        a.block(b, center, h + 0.646, 0.123, step - 0.13, 1.275, 0.047, crown);
        if (editorial) {
          // The original poster niche becomes the shop's own display. Fit the
          // 3:1 artwork above actual stock instead of stretching it to portrait.
          homeEditorialPanel(c,b,center,h+.88,.083,Math.min(.26,(step-.25)/3));
          row(c,rotated(b,center,0,step),h,step-.095,-.065,k,seed+1);
        } else if(s.id==='L3-11') fourSideMark(c,s.id,b,center,h+.646,.094,step-.17,.27);
        else mill.print.poster(a, b, center, h + 0.646, 0.094, 0.78, 1.233, st.print + (i.number % 3));
        continue;
      }
      row(c, rotated(b, center, 0, step), h, step - 0.095, -0.065, k, seed);
    }
  }
}

function cabinet(c: Joinery, i: Item) {
  const { a, y, s, st } = c,
    { b, depth: d } = i,
    w = b.width;
  const toys = s.use === 'toys',
    counter = i.kind === 'plinth';
  const editorial = isHomeEditorial(s.id);
  const upper = counter ? 0.739 : toys ? 1.129 : 1.104;
  a.block(b, 0, y + 0.105, 0, w - 0.133, 0.184, d - 0.094, black);
  a.block(b, 0, y + (upper + 0.153) / 2, 0, w - 0.064, upper - 0.239, counter ? d - 0.083 : 0.051, st.cabinetry);
  for (const k of [-1, 1]) {
    const x = k * (w / 2 - 0.058);
    a.block(b, x, y + (upper + 0.168) / 2, 0, 0.073, upper - 0.168, d - 0.036, editorial ? st.cabinetry : toys ? st.fascia : oak);
    a.block(b, x, y + (upper + 0.168) / 2, -d / 2 + 0.013, 0.043, upper - 0.189, 0.016, st.trim);
  }
  if (!counter) {
    for (const j of [0, 1]) {
      const h = y + 0.211 + (j * (upper - 0.211)) / 2;
      a.block(b, 0, h - 0.022, 0, w - 0.153, 0.044, d - 0.058, st.top);
      for (const k of [-1, 1]) {
        const v = k * d * 0.254;
        const face = rotated(b, 0, v, w, k === 1 ? Math.PI : 0);
        a.block(face, 0, h - 0.025, -d * 0.246 + 0.026, w - 0.17, 0.023, 0.018, toys ? st.fascia : brass);
        row(c, face, h, w - 0.232, 0, j, i.number + (k === 1 ? 1 : 0) + s.variant);
      }
    }
  }
  a.block(b, 0, y + upper - 0.022, 0, w, 0.044, d, st.top);
  if (counter) {
    if(s.id==='L3-11') fourSideMark(c,s.id,b,0,y+.437,-d/2+.036,w-.39,.25);
    else c.mill.print.sign(a, b, 0, y + 0.437, -d / 2 + 0.036, w - 0.39, 0.25, (s.id==='L3-41' || s.id==='L3-36' || s.id==='L3-37' || s.id==='L3-32' || s.id==='L3-02' || s.id==='L3-03' ? s.displayName ?? s.name : s.name), st.logo, st.style);
    // A train crosses the front of the window on a shallow beech riser.
    a.block(b, 0, y + upper + 0.049, 0.097, w - 0.159, 0.098, 0.422, oak);
    row(c, b, y + upper + 0.098, w - 0.293, 0.084, 4, i.number);
    return;
  }
  // Alternate height and orientation. Keep all merchandise on the actual
  // cap, including the opposite face of each double-sided aisle.
  if ((s.variant + i.number) % 3 === 0) {
    const riser = rotated(b, 0, 0, w * 0.754);
    a.block(b, 0, y + upper + 0.064, 0, riser.width, 0.128, d * 0.54, editorial ? st.cabinetry : toys ? st.fascia : oak);
    row(c, riser, y + upper + 0.128, riser.width - 0.053, 0, 4, i.number);
  } else {
    for (const k of [-1, 1]) {
      const face = rotated(b, 0, k * d * 0.207, w, k === 1 ? Math.PI : 0);
      row(c, face, y + upper, w - 0.126, 0, 4, s.variant + i.number + k);
    }
  }
  for (const k of [-1, 1]) a.block(b, 0, y + upper - 0.058, k * (d / 2 - 0.044), w - 0.171, 0.018, 0.036, editorial ? st.lamp : ribbon);
  if (s.id===kookUnit) {
    // The existing timber-bin lip remains; a small maker label faces each aisle.
    for (const k of [-1,1]){
      const face=rotated(b,0,k*(d/2-.014),w,k===1?Math.PI:0);
      homeEditorialPanel(c,face,0,y+upper-.104,0,.119);
    }
  }
}

function linen(c: Joinery, i: Item) {
  const { a, y, s, st } = c,
    { b, depth: d } = i,
    w = b.width;
  const editorial = s.id===akemoriUnit;
  const tone = i.number % 3;
  const fabric = twill((editorial?[0x324e6a,0x7795a8,0x62758e]:[0x506761,0x8f6662,0x858fa0])[tone]);
  const duvet = twill((editorial?[0xc2cdd3,0xd6d7cc,0xaebfc9]:[0xeeebd9,0xdfcec3,0xe2dbd1])[tone]);
  const sheet = twill(editorial ? 0xf4f1e8 : 0xf1ebdc);
  const rx = w * 0.481,
    rz = (d - 0.174) * 0.498;
  const z = -0.078;
  a.block(b, 0, y + 0.154, 0, w - 0.172, 0.261, d - 0.132, editorial ? st.cabinetry : endgrain);
  if (editorial) {
    homeEditorialPanel(c,b,0,y+.157,-(d-.132)/2,.123);
    c.put('AKEMORI prepared linen '+tone,(kit)=>homeEditorialStock(kit,akemoriUnit,tone),b,0,y+.738,z-.657,.67,.54,.68);
  }
  form(
    a,
    b,
    0,
    y,
    0,
    [
      [0.189, w * 0.47, d * 0.46],
      [0.27, w * 0.499, d * 0.5],
      [0.35, w * 0.499, d * 0.5],
    ],
    fabric,
    20,
    0.18,
  );
  for (let j = 0; j < 6; j++) {
    const x = w * ((j + 0.5) / 6 - 0.5);
    form(
      a,
      b,
      x,
      y,
      d / 2 - 0.077,
      [
        [0.321, w / 12 - 0.006, 0.071],
        [1.149, w / 12 - 0.006, 0.071],
        [1.202, w / 12 - 0.013, 0.041],
      ],
      fabric,
      12,
      0.32,
    );
  }
  form(
    a,
    b,
    0,
    y,
    z,
    [
      [0.348, rx - 0.04, rz - 0.04],
      [0.386, rx, rz],
      [0.569, rx, rz],
      [0.607, rx - 0.021, rz - 0.016],
    ],
    sheet,
    20,
    0.19,
  );
  form(
    a,
    b,
    0,
    y,
    z - 0.251,
    [
      [0.452, rx + 0.029, rz - 0.257],
      [0.59, rx + 0.021, rz - 0.264],
      [0.686, rx - 0.056, rz - 0.292],
      [0.713, rx - 0.146, rz - 0.317],
    ],
    duvet,
    20,
    0.24,
  );
  form(
    a,
    b,
    0,
    y,
    z - 0.622,
    [
      [0.446, rx + 0.032, 0.199],
      [0.601, rx + 0.027, 0.2],
      [0.717, rx - 0.056, 0.199],
      [0.741, rx - 0.14, 0.192],
    ],
    fabric,
    20,
    0.22,
  );
  for (const k of [-1, 1]) {
    const pillow = rotated(b, k * w * 0.232, 0.622, 0.82, k * 0.035);
    form(
      a,
      pillow,
      0,
      y,
      0,
      [
        [0.606, 0.279, 0.121],
        [0.707, 0.41, 0.209],
        [0.789, 0.376, 0.188],
        [0.833, 0.22, 0.079],
      ],
      sheet,
      16,
      0.43,
    );
    form(
      a,
      b,
      k * 0.241,
      y,
      0.368,
      [
        [0.705, 0.171, 0.072],
        [0.84, 0.204, 0.088, 0, 0.048],
        [0.986, 0.17, 0.066, 0, 0.119],
      ],
      fabric,
      12,
      0.43,
    );
  }
}

// Deep curved demonstration recliners on the low L3 home island.
// The swivel pedestal and the extended calf rests both fit the blocker.
export function recliner(a: Atelier, tone: number, beddingDemo=false) {
  const finishes = beddingDemo ? jenPelloChairFinishes(tone) : undefined;
  const shell = finishes?.shell ?? paint([0xede0c5, 0x383938, 0x96654f][tone], Finish.enamel, 0.317, 0.14);
  const leather = finishes?.pad ?? paint([0x35312d, 0xb78c6d, 0x382e28][tone], Finish.fabric, 0.58);
  const trim = steel(0xc5ac86, 0.265);
  a.round(0, 0.017, 0.109, 0.39, 0.034, black, 18, 0.381);
  a.round(0, 0.057, 0.109, 0.38, 0.046, trim, 18, 0.28);
  a.round(0, 0.161, 0.109, 0.202, 0.182, black, 14, 0.142);
  form(
    a,
    origin,
    0,
    0,
    0,
    [
      [0.218, 0.224, 0.25, 0, 0.104],
      [0.32, 0.385, 0.444, 0, 0.027],
      [0.514, 0.443, 0.486, 0, 0.026],
      [0.632, 0.435, 0.331, 0, 0.167],
      [0.826, 0.396, 0.202, 0, 0.358],
      [1.22, 0.342, 0.132, 0, 0.498],
      [1.341, 0.249, 0.071, 0, 0.533],
    ],
    shell,
    16,
    0.62,
  );
  form(
    a,
    origin,
    0,
    0,
    -0.154,
    [
      [0.416, 0.236, 0.269],
      [0.546, 0.301, 0.342],
      [0.63, 0.251, 0.293],
    ],
    leather,
    14,
    0.38,
  );
  for (const k of [-1, 1]) {
    form(
      a,
      origin,
      k * 0.348,
      0,
      -0.062,
      [
        [0.386, 0.062, 0.312],
        [0.626, 0.11, 0.392],
        [0.806, 0.09, 0.321, 0, 0.043],
        [0.858, 0.044, 0.222, 0, 0.109],
      ],
      shell,
      12,
      0.47,
    );
    form(
      a,
      origin,
      k * 0.336,
      0,
      -0.089,
      [
        [0.655, 0.097, 0.312],
        [0.821, 0.084, 0.302, 0, 0.067],
        [0.872, 0.064, 0.236, 0, 0.124],
      ],
      leather,
      12,
      0.41,
    );
    form(
      a,
      origin,
      k * 0.149,
      0,
      -0.511,
      [
        [0.099, 0.096, 0.103, 0, -0.07],
        [0.203, 0.141, 0.141, 0, -0.051],
        [0.479, 0.136, 0.141, 0, 0.063],
        [0.541, 0.121, 0.093, 0, 0.082],
      ],
      leather,
      12,
      0.46,
    );
  }
  for (let j = 0; j < 4; j++) {
    const z = 0.069 + j * 0.104;
    form(
      a,
      origin,
      0,
      0,
      z,
      [
        [0.534 + 0.179 * j, 0.228, 0.109],
        [0.63 + j * 0.179, 0.286, 0.155, 0, 0.014],
        [0.726 + j * 0.179, 0.254, 0.115, 0, 0.052],
      ],
      leather,
      14,
      0.51,
    );
  }
  a.oval(0, 1.247, 0.363, 0.228, 0.123, 0.112, leather, 14, 8);
  a.box(-0.344, 0.827, -0.239, 0.096, 0.034, 0.157, trim);
  a.box(-0.344, 0.846, -0.239, 0.081, 0.009, 0.141, black);
  a.box(-0.344, 0.851, -0.216, 0.059, 0.004, 0.066, light(0x71a5b2, 1.15));
  if(beddingDemo)jenPelloChairStock(a,tone);
}

function lounge(c: Joinery, i: Item) {
  const { a, y, st } = c,
    { b, depth: d } = i,
    w = b.width;
  a.block(b, 0, y + 0.031, 0, w, 0.059, d, st.floor);
  for (const k of [-1, 1]) {
    const u = k * w * 0.249,
      tone = (i.number + k + 1) % 3;
    c.put('JEN PELLO lounge with cushion pair ' + tone, (a) => recliner(a, tone, true), b, u, y + 0.0605, 0, 1, 1, 1, k * 0.113);
    a.shade(b, u, y + 0.052, 0, 1.414, 1.42, 0.73);
  }
  jenPelloPlate(c,i);
}

export function familyCase(c: Joinery, r: Room, i: Item) {
  // These two Level 3 concessions use their tenant stock on all existing fitting positions.
  if (isArcadeSpecialist(r.s.id)||isLevelThreeEdit(r.s.id)||isLastSportBay(r.s.id)) return casework(c,r,i);
  if (tamotrekItem(c,i)) return;
  if (mirukoItem(c,i)) return;
  if (kapsumiItem(c,i)) return;
  if (familyPairItem(c,i)) return;
  if (r.s.id===yamareiUnit && yamareiItem(c,i)) return;
  if (r.s.id === inningUnit && inningItem(c,i)) return;
  if (kidfoliaItem(c,i)) return;
  if (r.s.id === wilvexUnit && wilvexItem(c,i)) return;
  if (stanveilItem(c,i)) return;
  if (r.s.id===norikasaUnit && i.kind==='cabinet') return norikasaCabinet(c,i);
  if (r.s.id===kivaferUnit && i.kind==='cabinet') return kivaferCabinet(c,i);
  if (r.s.id===hurovaUnit) {
    if (i.kind==='wall') return hurovaWall(c,i);
    if (i.kind==='cabinet') return hurovaCabinet(c,i);
  }
  if (r.s.id===koluverraUnit) {
    if (i.kind==='wall') return koluverraWall(c,i);
    if (i.kind==='sales') return koluverraDisplay(c,i);
  }
  const use = r.s.use;
  const line = use === 'sport' || use === 'shoes';
  const goods = use === 'home' || use === 'toys' || use === 'bedding';
  if (i.kind === 'wall' && !facesVoid(i.b)) {
    if (line) return trainingWall(c, i);
    if (goods) return wall(c, i);
  }
  if (i.kind === 'rail' && (use === 'sport' || use === 'kids')) return clothingRail(c, i);
  if (i.kind === 'mannequin' && use === 'sport') return sportsWindow(c, i);
  if (i.kind === 'plinth' && line) return sportsTable(c, i);
  if (i.kind === 'bed') return linen(c, i);
  if (i.kind === 'cabinet' && r.s.id === jenPelloUnit) return lounge(c, i);
  if ((i.kind === 'cabinet' || i.kind === 'plinth') && goods) return cabinet(c, i);
  casework(c, r, i);
}
