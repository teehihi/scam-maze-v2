import { tenantCampaign } from './campaignArtwork';
import { isQuietCorner, quietMark, quietStock } from './quietCorners';
import { localSpecialistMark, localSpecialistStock } from './localSpecialists';
import { pearlSteepBerry, pearlSteepBrewer, pearlSteepCream, pearlSteepMenu, pearlSteepName, pearlSteepTray, pearlSteepUnit, pearlSteepWood } from './pearlSteep';
import { saobiteGold, saobiteInk, saobiteName, saobiteTray, saobiteUnit, saobiteYellow } from './saobite';
import { tabbyRollsMenu, tabbyRollsMark, tabbyRollsTray, tabbyRollsUnit } from './tabbyRolls';
import { kisaragiName, kisaragiTray, kisaragiUnit } from './kisaragi';
import { nagoleafMark, nagoleafTray, nagoleafUnit } from './nagoleaf';
import { hokkaiFreezer, hokkaiMark, hokkaiMenu, hokkaiTray, hokkaiUnit } from './hokkaiSwirl';
import { vicayaMark, vicayaMenu, vicayaTray, vicayaUnit } from './vicayaCafe';
import { pepperBoxMenu, pepperBoxServe, pepperBoxTable, pepperBoxTile, pepperBoxUnit } from './pepperBox';
import { chatefraisBackbar, chatefraisService, chatefraisTray, chatefraisUnit } from './chatefrais';
import { azukiSoraFace, azukiSoraMenuBkg, azukiSoraPans, azukiSoraUnit } from './azukiSora';
import { annomCafeUnit, annomCounter, annomCup, annomMenu } from './annom';
import { lowlandsBarTrim, lowlandsBarWood, lowlandsChair, lowlandsCounter, lowlandsCup, lowlandsMenu, lowlandsUnit } from './lowlands';
import { starducksMenu, starducksUnit } from './starducks';
import { ioriTile, ioriWood, katsuIoriBackbar, katsuIoriPendant, katsuIoriTray, katsuIoriUnit } from './katsuIori';
import {
  Atelier,
  axis,
  black,
  brass,
  Finish,
  glass,
  light,
  locate,
  nickel,
  paint,
  porcelain,
  steel,
  veneer,
} from './atelier';
import { cashDesk, terminal, type Joinery } from './casework';
import { catering, rotated, type Item } from './fit';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { Deck } from './plan';
import type { Use } from './programme';
import { b2FixtureBrand } from './tenantIdentity';
import { skiffBackbar, skiffBackPlank, skiffBackTile, skiffLantern, skiffSeatFabric, skiffSeatWood, skiffTableSet, skiffUnit } from './skiffSiam';
import { trufavoBackbar, trufavoBackPlank, trufavoBackTile, trufavoHob, trufavoMise, trufavoPendant, trufavoSeatFabric, trufavoSeatWood, trufavoTableSet, trufavoUnit } from './trufavo';

const b0 = axis(0, 0);
const oak = veneer(0xb67944),
  beech = veneer(0xddb777),
  walnut = veneer(0x653728),
  steelPan = steel(0x656260, 0.33);
const ceramic = paint(0xfff6de, Finish.ceramic, 0.245),
  green = paint(0x265045, Finish.ceramic, 0.25);
const red = paint(0x9c2c15, Finish.enamel, 0.23),
  brassEdge = steel(0xc18c4e, 0.2);
const cane = paint(0xb57e54, Finish.fabric, 0.74);
const inks = [0x8d3021, 0x445f4e, 0x603829, 0x354146, 0xd59c63];

function chair(a: Atelier, type: number, skiff = false, trufavo = false) {
  const tone = trufavo ? trufavoSeatWood : skiff ? skiffSeatWood : [oak, walnut, beech, black, walnut][type % 5];
  const cloth = trufavo ? trufavoSeatFabric : skiff ? skiffSeatFabric : paint(inks[type % 5], Finish.fabric, 0.74);
  const curved = type % 2 === 0;
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) {
      a.tube([k * 0.216, 0.014, j * 0.225], [k * 0.181, 0.447, j * 0.186], 0.022, tone, 6, 0.029);
      if (j === 1) a.tube([k * 0.181, 0.447, 0.186], [k * 0.191, 0.868, 0.243], 0.027, tone, 7, 0.024);
    }
    a.block(b0, k * 0.187, 0.216, 0, 0.023, 0.027, 0.407, tone);
    a.block(b0, 0, 0.386, k * 0.187, 0.387, 0.043, 0.027, tone);
  }
  form(
    a,
    b0,
    0,
    0,
    0,
    [
      [0.401, 0.218, 0.214],
      [0.441, 0.238, 0.232],
      [0.478, 0.232, 0.226],
      [0.487, 0.207, 0.207],
    ],
    cloth,
    10,
    0.42,
  );
  if (curved) {
    const bend = (i: number, h: number): [number, number, number] => [
      0.229 * Math.cos((i * Math.PI) / 8),
      h,
      0.102 + 0.151 * Math.sin((i * Math.PI) / 8),
    ];
    for (let j = 0; j < 8; j++) {
      a.quad(bend(j, 0.697), bend(j + 1, 0.697), bend(j + 1, 0.888), bend(j, 0.888), type === 0 && !skiff && !trufavo ? cane : cloth);
      a.tube(bend(j, 0.892), bend(j + 1, 0.892), 0.021, tone, 5, 0.021, false);
    }
  } else {
    for (let i = -2; i <= 2; i++) a.block(b0, i * 0.061, 0.706, 0.223, 0.035, 0.296, 0.032, tone);
    a.block(b0, 0, 0.857, 0.24, 0.459, 0.105, 0.058, tone);
    if (type === 1) a.block(b0, 0, 0.72, 0.205, 0.342, 0.238, 0.061, cloth);
  }
}
function seatBooth(a: Atelier, type: number, skiff = false, trufavo = false) {
  const cloth = trufavo ? trufavoSeatFabric : skiff ? skiffSeatFabric : paint(inks[type % 5], Finish.fabric, 0.63);
  a.box(0, 0.206, 0, 1.733, 0.415, 0.516, trufavo ? trufavoSeatWood : skiff ? skiffSeatWood : walnut);
  a.box(0, 0.428, 0, 1.828, 0.161, 0.571, cloth);
  a.box(0, 0.681, 0.229, 1.85, 0.81, 0.184, trufavo ? trufavoBackPlank : skiff ? skiffBackPlank : walnut);
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.224;
    form(
      a,
      b0,
      x,
      0,
      0.142,
      [
        [0.486, 0.108, 0.106],
        [1.021, 0.106, 0.077, 0, 0.035],
        [1.069, 0.099, 0.053, 0, 0.035],
      ],
      cloth,
      8,
      0.45,
    );
  }
  a.box(0, 1.086, 0.197, 1.834, 0.026, 0.215, brassEdge);
}

function cup(a: Atelier, b: Bay, x: number, z: number, y: number, tea: boolean) {
  const mat = tea ? green : porcelain;
  const [cx, cy, cz] = locate(b, x, y, z);
  a.round(cx, cy + 0.006, cz, 0.077, 0.011, mat, 10);
  a.round(cx, cy + 0.057, cz, 0.033, 0.089, mat, 10, 0.048);
  a.round(cx, cy + 0.103, cz, 0.042, 0.005, tea ? 0x795028 : 0x352018, 10);
  arc(a, b, x + 0.038, y + 0.061, z, 0.027, 0.03, 0.006, mat, 7, -Math.PI * 0.5);
}
function serving(a: Atelier, type: number) {
  const dishes = [ceramic, red, green];
  for (const k of [-1, 1]) {
    const b = axis(0.24 * k, 0.16 * k, k > 0 ? Math.PI : 0);
    a.rug(b, 0, 0.002, 0, 0.438, 0.294, type % 2 ? cane : 0x322521);
    if (type === 0) {
      const [x, , z] = locate(b, -0.021, 0, 0);
      form(
        a,
        b,
        -0.021,
        0,
        0,
        [
          [0.007, 0.057, 0.057],
          [0.036, 0.078, 0.078],
          [0.096, 0.122, 0.122],
          [0.107, 0.12, 0.12],
        ],
        red,
        13,
      );
      a.round(x, 0.108, z, 0.109, 0.008, 0xbb7138, 12);
      for (let i = 0; i < 9; i++) {
        const phi = i * 2.388;
        a.oval(
          x + 0.075 * Math.sin(phi),
          0.119,
          z + 0.058 * Math.cos(phi),
          0.025,
          0.009,
          0.017,
          [0x356f36, 0xf4e0a7, 0xa94f3d][i % 3],
          6,
          3,
        );
      }
    } else if (type === 1) {
      a.block(b, 0, 0.021, 0, 0.313, 0.026, 0.17, black);
      for (let i = 0; i < 3; i++) nigiri(a, b, (i - 1) * 0.095, 0.034, 0, i);
    } else if (type === 2) {
      cup(a, b, 0.047, 0, 0.004, k < 0);
      a.block(b, -0.131, 0.014, 0.052, 0.045, 0.02, 0.107, 0xedd6a1);
    } else {
      const [x, , z] = locate(b, 0, 0, 0);
      a.round(x, 0.017, z, 0.108, 0.018, dishes[type % 3], 12, 0.136);
      a.oval(x, 0.049, z, 0.067, 0.041, 0.065, 0xf7ebce, 8, 5);
      for (let i = 0; i < 4; i++)
        a.oval(x - 0.073, 0.041, z + i * 0.026 - 0.039, 0.036, 0.012, 0.018, i % 2 ? 0x50753d : 0xd36b2c, 6, 3);
    }
    for (let j = 0; j < 2; j++) a.block(b, 0.165 + 0.011 * j, 0.012, 0, 0.006, 0.006, 0.239, walnut);
    if (type !== 2) cup(a, b, 0.193, 0.123, 0.002, true);
  }
  a.box(0.491, 0.059, 0.0, 0.118, 0.118, 0.1, oak);
  for (let j = 0; j < 3; j++) a.box(0.491, 0.134, 0.017 * j - 0.022, 0.099, 0.07, 0.011, ceramic);
  if (type === 3) {
    a.round(0, 0.026, 0, 0.198, 0.032, steelPan, 16);
    for (let j = -4; j <= 4; j++) a.box(0, 0.048, 0.034 * j, 0.394 - 0.024 * Math.abs(j), 0.012, 0.012, nickel);
  }
}

function nigiri(a: Atelier, b: Bay, u: number, y: number, v: number, k: number) {
  const p = locate(b, u, y + 0.024, v);
  a.oval(...p, 0.039, 0.019, 0.061, 0xf5e9d7, 8, 4);
  a.oval(p[0], p[1] + 0.017, p[2], 0.043, 0.011, 0.072, [0xe88d61, 0xbd4b43, 0xf5c953][k % 3], 8, 4);
  if (k % 2) a.block(b, u, y + 0.034, v, 0.086, 0.04, 0.021, 0x19322a);
}
function plates(c: Joinery, i: Item) {
  const { b, depth: d } = i,
    { a, y, st, s } = c;
  const booth = i.kind === 'booth';
  const skiff = s.id===skiffUnit;
  const trufavo = s.id===trufavoUnit;
  const tone = s.variant % 5;
  const table = rotated(b, 0, booth ? -0.028 : 0, 1.31);
  const dark = s.use === 'grill' || s.use === 'sushi';
  const round = s.use === 'cafe' || s.use === 'tea';
  const [x, , z] = locate(table, 0, y, 0);
  if (round) {
    a.round(x, y + 0.061, z, 0.341, 0.06, st.trim, 13);
    a.round(x, y + 0.406, z, 0.061, 0.687, st.trim, 10);
    a.round(x, y + 0.751, z, 0.526, 0.075, st.top, 18);
  } else {
    a.block(table, 0, y + 0.065, 0, 0.765, 0.084, 0.414, steelPan);
    for (const k of [-1, 1]) a.block(table, 0.273 * k, y + 0.417, 0, 0.094, 0.636, 0.106, st.trim);
    a.block(table, 0, y + 0.757, 0, 1.396, 0.071, 0.836, st.top);
    a.block(table, 0, y + 0.715, 0, 1.344, 0.018, 0.773, st.trim);
  }
  for (const k of [-1, 1]) {
    if (booth && k === 1) {
      c.put((trufavo?'TRUFAVO upholstered booth ':skiff?'SKIFF SIAM timber booth ':'B2 banquette ') + tone, (a) => seatBooth(a, tone, skiff, trufavo), b, 0, y, 0.681);
      continue;
    }
    const count = round ? 1 : 2;
    for (let j = 0; j < count; j++) {
      const u = count === 1 ? 0 : (j - 0.5) * 0.699;
      c.put(
        (trufavo?'TRUFAVO bistro chair ':skiff?'SKIFF SIAM timber chair ':s.id===lowlandsUnit?'B2 lowlands chair ':'B2 chair ') + tone,
        (a) => s.id===lowlandsUnit?lowlandsChair(a,tone):chair(a,tone,skiff,trufavo),
        table,
        u,
        y,
        k * Math.min(0.765, d / 2 - 0.242),
        1,
        1,
        1,
        k < 0 ? Math.PI : 0,
      );
      a.shade(table, u, y + 0.017, k * 0.74, 0.82, 0.88, 0.33);
    }
  }
  const service = round || s.use === 'bakery' ? 2 : s.use === 'noodles' ? 0 : s.use === 'sushi' ? 1 : dark ? 3 : 4;
  if(isQuietCorner(s.id)){
    quietStock(c,s.id,table,0,y+.793,0,.64,i.number);
  } else if (s.id===katsuIoriUnit) {
    const style=i.number%2;
    c.put('KATSU IORI panko tray '+style,kit=>katsuIoriTray(kit,style),table,-.347,y+.793,-.062,1,1,1,Math.PI);
    c.put('KATSU IORI panko tray '+(1-style),kit=>katsuIoriTray(kit,1-style),table,.347,y+.793,-.038,1,1,1,.05);
  } else if (s.id===tabbyRollsUnit) {
    const style=i.number%3;
    c.put('TABBY ROLLS table set '+style,kit=>tabbyRollsTray(kit,style),table,0,y+.794,0,1,1,1,.03);
  } else if (trufavo) {
    const edit=i.number%3;
    c.put('TRUFAVO pasta service '+edit,(kit)=>trufavoTableSet(kit,edit),table,0,y+.793,0);
  } else if(s.id===pepperBoxUnit){
    const style=i.number%3;
    c.put('PEPPER BOX table pot '+style,kit=>pepperBoxTable(kit,style),table,0,y+.793,0,.94,1,.94);
  } else if (s.id==='B2-38'){
    localSpecialistStock(c,'B2-38',table,0,y+.793,0,.59,i.number%5);
  } else if (skiff) {
    const edit=i.number%3;
    c.put('SKIFF SIAM boat-noodle service '+edit,(kit)=>skiffTableSet(kit,edit),table,0,y+.793,0);
  } else if (s.id === hokkaiUnit) {
    const pick=i.number%2;
    c.put('HOKKAI SWIRL table set '+pick,kit=>hokkaiTray(kit,pick),table,0,y+.793,0,.91,.91,.91);
  } else if(s.id===vicayaUnit){
    const pick=i.number%2;
    c.put('VICAYA CAFÉ coffee and toast '+pick,kit=>vicayaTray(kit,pick),table,0,y+.789,0,.94,.96,.94);
  } else if (s.id === chatefraisUnit) {
    const taste = i.number % 2;
    c.put('CHÂTEFRAIS plated shortcake '+taste, kit=>chatefraisService(kit,taste), table,0,y+.793,0);
  } else if (s.id === annomCafeUnit) {
    const ht=y+.789;
    annomCup(c,table,-.149,ht,.083);
    annomCup(c,table,.134,ht,-.067);
  } else if (s.id === lowlandsUnit) {
    const ht = y + .789;
    lowlandsCup(c,table,-.168,ht,.088,i.number % 2 === 0);
    lowlandsCup(c,table,.135,ht,-.081,i.number % 2 !== 0);
  } else if (s.id === starducksUnit && i.number % 3 !== 1) {
    const ht = y + .789;
    const u = i.number % 2 === 0 ? -.18 : .13;
    const v = i.number % 2 === 0 ? .052 : -.11;
    starducksCup(c,table,u,ht,v);
  } else if (s.id !== starducksUnit && (s.variant + i.number) % 4 !== 0)
    c.put(
      'B2 serving ' + service,
      (a) => serving(a, service),
      table,
      0,
      y + (round ? 0.789 : 0.794),
      0,
      round ? 0.72 : 1,
      1,
      round ? 0.81 : 1,
    );
  if (booth || i.number % 3 === 0) {
    const h = c.soffit - y;
    const bottom = 2.025 + ((i.number + s.variant) % 3) * 0.117;
    a.round(x, y + (bottom + h) / 2, z, 0.011, h - bottom, black, 5);
    if(trufavo) trufavoPendant(a,table,y+bottom-.01);
    else if(skiff) skiffLantern(a,table,y+bottom-.01);
    else if(s.id===katsuIoriUnit)katsuIoriPendant(a,table,y+bottom-.02);
    else {
      a.round(x, y + bottom + 0.077, z, 0.242, 0.18, st.trim, 12, 0.082);
      a.round(x, y + bottom - 0.02, z, 0.151, 0.058, light(0xffdf9f, 2.56), 11);
    }
    if (s.use === 'grill') {
      a.round(x, y + (h + 2.53) / 2, z, 0.163, h - 2.51, nickel, 10);
      a.round(x, y + 2.416, z, 0.29, 0.272, steelPan, 12, 0.154);
    }
  }
}

const tile = paint(0xf0dfbf, Finish.ceramic, 0.28);
const washLight = light(0xffdea5, 2.73);
const ovenGlow = light(0xff9927, 1.34);
const coffee = paint(0x572516, Finish.enamel, 0.39);

/** Espresso group, steam arms, hopper, tamper and warming cups. */
export function coffeeMachine(a: Atelier, dark: boolean) {
  const enamel = dark ? red : green;
  a.box(0.086, 0.036, 0, 0.633, 0.069, 0.409, steelPan);
  a.box(0.086, 0.125, 0.137, 0.627, 0.241, 0.167, enamel);
  a.box(0.086, 0.245, 0.029, 0.645, 0.172, 0.357, nickel);
  a.box(0.086, 0.316, 0.035, 0.65, 0.077, 0.409, enamel);
  for (const k of [-1, 1]) {
    const x = k * 0.133 + 0.086;
    a.round(x, 0.172, -0.088, 0.048, 0.086, black, 10);
    a.tube([x, 0.146, -0.097], [x + 0.042, 0.139, -0.251], 0.018, walnut, 6);
    for (let j = -1; j < 2; j++) a.box(x + j * 0.055, 0.255, -0.153, 0.034, 0.031, 0.015, j ? porcelain : ovenGlow);
    a.round(x, 0.386, 0, 0.042, 0.075, porcelain, 9, 0.031);
    a.round(x, 0.386, 0.111, 0.042, 0.075, porcelain, 9, 0.031);
    a.tube([0.086 + k * 0.282, 0.207, -0.098], [0.086 + k * 0.34, 0.079, -0.17], 0.011, nickel, 5);
  }
  a.round(-0.361, 0.105, 0, 0.094, 0.211, steelPan, 12);
  a.round(-0.361, 0.251, 0, 0.061, 0.091, enamel, 11);
  a.round(-0.361, 0.375, 0, 0.047, 0.161, coffee, 10, 0.104);
  a.round(-0.361, 0.46, 0, 0.105, 0.026, black, 10);
  a.box(-0.361, 0.182, -0.073, 0.09, 0.089, 0.086, nickel);
  for (let i = 0; i < 10; i++) a.box(i * 0.052 - 0.153, 0.079, -0.057, 0.009, 0.016, 0.241, nickel);
}

export function brothLine(a: Atelier, kind: number) {
  a.box(0, 0.042, 0, 1.062, 0.078, 0.647, steelPan);
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 0.329,
      pot = (j + kind) % 2 === 0;
    a.round(x, 0.085, 0, 0.149, 0.013, black, 10);
    a.round(x, 0.116, 0, 0.091, 0.062, pot ? nickel : black, 12, 0.155);
    if (pot) {
      a.round(x, 0.236, 0, 0.152, 0.184, nickel, 12);
      a.round(x, 0.343, 0, 0.158, 0.034, steelPan, 12, 0.112);
      a.round(x, 0.37, 0, 0.032, 0.029, black, 7);
      for (const k of [-1, 1]) a.box(x, 0.271, k * 0.162, 0.114, 0.026, 0.056, black);
    } else {
      a.tube([x, 0.118, -0.14], [x - 0.068, 0.172, -0.334], 0.017, black, 6);
      a.round(x, 0.144, 0, 0.136, 0.015, coffee, 11);
      for (let k = -1; k <= 1; k++) {
        a.oval(x + k * 0.071, 0.153, 0, 0.046, 0.022, 0.08, k === 0 ? 0x288032 : 0xd78138, 7, 4);
      }
    }
    a.tube([x, 0.045, -0.319], [x, 0.045, -0.348], 0.029, black, 8);
  }
}

export function tray(a: Atelier, style: number) {
  const pastry = style < 3;
  const china = style === 5 ? green : style === 4 ? red : ceramic;
  const wood = style === 2 ? walnut : style === 1 ? beech : steelPan;
  a.box(0, 0.014, 0, 0.861, 0.026, 0.42, wood);
  if (pastry) {
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 0.201;
      if (style === 0) {
        for (let k = 0; k < 2; k++) {
          const z = k * 0.19 - 0.094;
          a.round(x, 0.058, z, 0.075, 0.053, 0xb26023, 10, 0.09);
          a.round(x, 0.085, z, 0.077, 0.015, 0xf1b950, 9);
          a.round(x, 0.099, z, 0.047, 0.021, 0xffe4b5, 8, 0.027);
          a.oval(x, 0.119, z, 0.019, 0.022, 0.02, red, 6, 3);
        }
      } else if (style === 1) {
        for (let k = 0; k < 4; k++) {
          const z = (k - 1.5) * 0.074;
          a.oval(
            x + 0.022 * Math.abs(k - 1.5),
            0.075,
            z,
            0.079,
            0.053,
            0.065,
            k % 2 ? 0xeaaa50 : 0xce7a22,
            8,
            4,
            0.2 * (k - 1.5),
          );
        }
      } else {
        a.box(x, 0.091, 0, 0.166, 0.137, 0.286, coffee);
        for (let k = 0; k < 3; k++)
          a.box(x, 0.046 + k * 0.053, 0, 0.171, 0.013, 0.289, k === 2 ? 0xb83732 : 0xd6c399);
        a.oval(x, 0.173, -0.077, 0.033, 0.031, 0.044, 0xc32b2a, 6, 4);
        a.oval(x, 0.161, 0.017, 0.041, 0.023, 0.065, ceramic, 6, 3);
      }
    }
  } else if (style === 3) {
    for (let j = 0; j < 6; j++)
      for (const k of [-1, 1]) nigiri(a, b0, (j - 2.5) * 0.136, 0.029, k * 0.094, j + (k > 0 ? 1 : 0));
  } else if (style === 4) {
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.27;
      a.round(x, 0.096, 0, 0.069, 0.135, china, 10, 0.125);
      a.round(x, 0.164, 0, 0.12, 0.018, j % 2 ? 0xd98340 : 0xf4deb1, 10);
      for (let k = -1; k <= 1; k++)
        a.oval(x + k * 0.048, 0.185, 0.005 * k, 0.034, 0.019, 0.047, k === 0 ? 0x4a8c2e : 0xa45132, 6, 3);
    }
  } else {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.159;
      a.round(x, 0.112, 0, 0.053, 0.174, [0xf7ca76, 0xe1a5a0, 0x9fb677, 0xb96230, 0xe0b087][j + 2], 10, 0.071);
      for (let k = 0; k < 4; k++) {
        const theta = Math.PI + k * 0.93;
        a.oval(x + 0.053 * Math.cos(theta), 0.045, 0.053 * Math.sin(theta), 0.012, 0.012, 0.012, coffee, 6, 3);
      }
      a.round(x, 0.205, 0, 0.075, 0.014, whiteCup, 9);
      a.tube([x, 0.217, 0], [x + 0.023, 0.334, 0.009], 0.007, red, 6);
    }
  }
  a.box(0.256, 0.051, -0.218, 0.143, 0.079, 0.017, ceramic);
  a.box(0.256, 0.053, -0.228, 0.102, 0.016, 0.003, 0x282721);
}
const whiteCup = paint(0xeee4d7, Finish.enamel, 0.23);

function displayFood(c: Joinery, i: Item) {
  const { a, y, s, st } = c,
    { b, depth: d } = i,
    w = b.width;
  if (w < 1.45) return cashDesk(c, i);
  const azuki = s.id === azukiSoraUnit, kisaragi=s.id===kisaragiUnit, nagoleaf=s.id===nagoleafUnit;
  const pastry = s.use === 'dessert' || s.use === 'bakery' || s.use === 'cafe';
  const rice = s.use === 'dining' || s.use === 'grill' || s.use === 'noodles';
  const h = pastry ? 0.757 : 0.922;
  const refrigerated = glass(0xc9e3d7, 0.127);
  const beard = s.id === 'B2-06';
  const catinat = s.id === 'B2-23';
  const rabbits = s.id === 'B2-05';
  const lowlands = s.id === lowlandsUnit;
  const saobite = s.id === saobiteUnit, pearlSteep = s.id===pearlSteepUnit;
  const face = pearlSteep ? pearlSteepWood : saobite ? saobiteYellow : azuki ? azukiSoraFace : lowlands ? lowlandsBarWood : beard ? paint(0xeab645, Finish.enamel, 0.42) : catinat ? walnut : rabbits ? ceramic : st.cabinetry;
  a.block(b, 0, y + h / 2, 0, w - 0.047, h, d - 0.035, face);
  a.block(b, 0, y + 0.077, 0, w - 0.029, 0.142, d - 0.014, steelPan);
  a.block(b, 0, y + h + 0.036, 0, w, 0.076, d, st.top);
  a.block(b, 0, y + h - 0.041, -d * 0.5 + 0.006, w - 0.042, 0.031, 0.041, st.lamp);
  const edge = -d * 0.5 - 0.011;
  const slats = Math.min(90, Math.round(w / 0.094));
  if (beard || azuki || kisaragi || nagoleaf) {
    a.face(b,0,y+h*0.5+0.038,edge,w-0.137,h-0.29,face);
  } else if (lowlands || s.variant % 3 !== 1) {
    for (let j = 0; j < slats; j++) {
      const u = ((j - (slats - 1) / 2) * (w - 0.08)) / slats;
      a.block(b, u, y + h * 0.5 + 0.024, edge, 0.034, h - 0.226, 0.037, pearlSteep ? pearlSteepWood : saobite ? saobiteGold : lowlands ? lowlandsBarTrim : st.trim);
    }
  } else a.face(b, 0, y + h * 0.5 + 0.038, edge, w - 0.137, h - 0.29, st.backing);
  const till = -w / 2 + 0.594;
  const height = y + h + 0.078;
  a.block(b, till, height + 0.021, 0, 1.09, 0.045, d, st.top);
  terminal(a, b, till + 0.086, height + 0.046, 0);
  if (s.name === 'BƠ' && w > 10) {
    // Separate collection point opposite the till, in the open end bay.
    const p = w * 0.5 - 1.38;
    a.block(b, p, height + 0.016, 0, 0.79, 0.032, 0.49, oak);
    for (const k of [-1, 1]) {
      const x = p + 0.42 * k;
      a.block(b, x, height + 0.056, 0, 0.045, 0.097, 0.49, brass);
    }
    for (let j = 0; j < 3; j++) {
      const x = p + (j - 1) * 0.233;
      a.block(b, x, height + 0.102, 0.035, 0.22, 0.132, 0.224, porcelain);
      a.block(b, x, height + 0.175, 0.035, 0.225, 0.018, 0.227, st.fascia);
      a.block(b, x, height + 0.11, -0.081, 0.048, 0.153, 0.005, brass);
      a.block(b, x, height + 0.188, 0.035, 0.048, 0.006, 0.23, brass);
    }
    a.block(b, p, height + 0.113, -0.3, 0.85, 0.215, 0.054, st.fascia);
    c.mill.print.sign(a, b, p, height + 0.115, -0.333, 0.758, 0.114, 'NHẬN BÁNH', st.logo, st.style, 0.94);
    terminal(a, b, p - 0.82, height, 0);
  }
  const mark = Math.min(1.97, w * 0.49);
  if (beard) {
    c.mill.print.beardMamas(a,b,0,y+h*0.535,edge-0.008,0.464);
  } else if (rabbits) {
    a.block(b,0,y+h*.535,edge-.037,mark,.398,.051,ceramic);
    c.mill.print.baskinRabbits(a,b,0,y+h*.535,edge-.068,.36);
  } else if (s.id === annomCafeUnit) {
    annomCounter(c,b,y+h*.535,edge);
    for (let j=0;j<3;j++) annomCup(c,b,w*.5-.85+j*.17,height,.19);
  } else if (s.id === lowlandsUnit) {
    lowlandsCounter(c,b,y+h*.535,edge);
    for (let j=0;j<3;j++) lowlandsCup(c,b,w*.5-1.68+j*.18,height,-.165,j!==0);
  } else if (s.id === starducksUnit) {
    a.block(b,0,y+h*.535,edge-.037,1.82,.36,.051,black);
    c.mill.print.starducks(a,b,0,y+h*.535,edge-.068,.30);
    for (let j = 0; j < 3; j++) starducksCup(c,b,w*.5-.85+j*.17,height,.19);
    c.mill.print.sign(a,b,w*.5-1.14,y+h*.535,edge-.026,1.55,.164,'NHẬN ĐỒ UỐNG',0xffefd3,3,.4);
  } else if(isQuietCorner(s.id)){
    a.block(b,0,y+h*.537,edge-.036,mark,.37,.051,st.fascia);
    quietMark(c,s.id,b,0,y+h*.537,edge-.068,mark-.095,.32);
  } else if(s.id==='B2-38'){
    a.block(b,0,y+h*.537,edge-.036,mark,.37,.051,st.fascia);
    localSpecialistMark(c.mill.print,a,'B2-38',b,0,y+h*.537,edge-.068,mark-.095,.32);
  } else if (s.id===hokkaiUnit) {
    a.block(b,0,y+h*.537,edge-.035,mark,.381,.052,st.fascia);
    hokkaiMark(c.mill.print,a,b,0,y+h*.537,edge-.067,mark-.093,.344);
  } else if (nagoleaf) {
    a.block(b,0,y+h*.537,edge-.037,mark,.354,.051,st.fascia);
    nagoleafMark(c.mill.print,a,b,0,y+h*.537,edge-.069,mark-.095,.31);
  } else if (s.id===vicayaUnit) {
    a.block(b,0,y+h*.537,edge-.036,mark,.37,.051,st.fascia);
    vicayaMark(c.mill.print,a,b,0,y+h*.537,edge-.068,mark-.09,.326);
  } else if (s.id===tabbyRollsUnit) {
    a.block(b,0,y+h*.536,edge-.037,mark,.386,.051,st.fascia);
    tabbyRollsMark(c.mill.print,a,b,0,y+h*.536,edge-.069,mark-.105,.34);
  } else if (s.id === chatefraisUnit) {
    // Mount the plaque on the original slatted front rather than behind it.
    a.block(b,0,y+h*.536,edge-.027,1.27,.363,.032,st.fascia);
    c.mill.print.suppliedSign(s.id,a,b,0,y+h*.537,edge-.045,.319);
  } else if (catinat) {
    a.block(b,0,y+h*.535,edge-.037,1.17,.406,.051,walnut);
    c.mill.print.catinat(a,b,0,y+h*.535,edge-.068,.369);
  } else {
    a.block(b, 0, y + h * 0.535, edge - 0.037, mark, 0.364, 0.051, pearlSteep ? pearlSteepBerry : st.fascia);
    if (!((s.id==='B2-27' || azuki || saobite || pearlSteep || kisaragi) && c.mill.print.suppliedSign(s.id,a,b,0,y+h*.537,edge-.068,Math.min(.32,(mark-.12)/3))))
      c.mill.print.sign(a,b,0,y+h*.537,edge-.068,mark-.131,.247,pearlSteep ? pearlSteepName : saobite ? saobiteName : kisaragi ? kisaragiName : b2FixtureBrand(s.id,s.name,'counter'),
        pearlSteep ? 0xfff0d3 : saobite ? saobiteInk : st.logo,st.style,.92);
  }
  const caseSize = Math.min(w - 1.35, 6.4);
  if (caseSize < 0.59) return;
  const u = -w / 2 + 1.182 + caseSize / 2;
  const tiers = pastry && !azuki ? 3 : 1;
  const n = Math.max(1, Math.round(caseSize / 0.932));
  const step = caseSize / n;
  const free = azuki ? 0.50 : pastry ? 0.839 : rice ? 0.544 : 0.52;
  const v = -d * 0.447,
    depth = Math.min(0.68, d * 0.89);
  for (let t = 0; t < tiers; t++) {
    const base = height + 0.024 + t * 0.259;
    a.block(b, u, base, v + depth * 0.5, caseSize, 0.034, depth, t === 0 ? steelPan : refrigerated);
    a.block(b, u, base + 0.016, v + 0.018, caseSize, 0.018, 0.027, st.lamp);
    if (azuki) {
      azukiSoraPans(a,b,u,base+.016,v,caseSize,depth);
      continue;
    }
    for (let j = 0; j < n; j++) {
      if(isQuietCorner(s.id)){
        quietStock(c,s.id,b,u+(j-(n-1)*.5)*step,base+.023,v+depth*.51,step*.89,j+t);
        continue;
      }
      if(s.id==='B2-38'){
        localSpecialistStock(c,'B2-38',b,u+(j-(n-1)*.5)*step,base+.023,v+.20,step*.90,j+t);
        continue;
      }
      if(s.id===hokkaiUnit){
        const pick=(j+t)%3;
        c.put('HOKKAI SWIRL tart service '+pick,kit=>hokkaiTray(kit,pick),b,u+(j-(n-1)*.5)*step,base+.022,
          v+depth*.51,Math.min(.98,step/.60),.93,Math.min(1,depth/.43));
        continue;
      }
      if (nagoleaf) {
        const variant=(j+i.number)%3;
        c.put('NAGOLEAF matcha bar '+variant, kit=>nagoleafTray(kit,variant), b,
          u+(j-(n-1)*.5)*step,base+.023,v+depth*.51,Math.min(1,step/.64),1,Math.min(1,depth/.49));
        continue;
      }
      if(s.id===vicayaUnit){
        const pick=(j+t)%2;
        c.put('VICAYA CAFÉ toast selection '+pick,kit=>vicayaTray(kit,pick),b,u+(j-(n-1)*.5)*step,base+.022,
          v+depth*.51,Math.min(1,step/.60),.94,Math.min(1,depth/.41));
        continue;
      }
      if (s.id===tabbyRollsUnit) {
        const style=(j+i.number)%3;
        c.put('TABBY ROLLS shelf sample '+style,kit=>tabbyRollsTray(kit,style), b,
          u+(j-(n-1)*.5)*step,base+.023,v+depth*.51,Math.min(1,step/.66),1,Math.min(1,depth/.48));
        continue;
      }
      if (pearlSteep) {
        const flavor = j % 3;
        c.put('PEARL STEEP tea sample '+flavor,kit=>pearlSteepTray(kit,flavor),
          b,u+(j-(n-1)*.5)*step,base+.023,v+depth*.51,Math.min(1,step),1,Math.min(1,depth/.48));
        continue;
      }
      if (kisaragi) {
        const pick=t*2+(j+i.number)%2;
        c.put('KISARAGI SWEETS wagashi shelf '+pick,kit=>kisaragiTray(kit,pick),
          b,u+(j-(n-1)*.5)*step,base+.023,v+depth*.51,Math.min(1.04,step),1,Math.min(1,depth/.47));
        continue;
      }
      if (saobite) {
        const pick = t * 4 + (j + i.number * 2) % 4;
        c.put('SAOBITE gift shelf '+pick,kit=>saobiteTray(kit,pick),
          b,u+(j-(n-1)*.5)*step,base+.023,v+depth*.51,Math.min(1.06,step),1,Math.min(1,depth/.48));
        continue;
      }
      if (s.id === chatefraisUnit) {
        // Same three refrigerated shelves; original iced layer cakes, sponge
        // slices and labeled takeaway sleeves instead of the generic trays.
        const pick=t===0?(j%2):t===1?(j%3+2):(j%2?5:4);
        c.put('CHÂTEFRAIS chilled rack '+pick,kit=>chatefraisTray(kit,pick),
          b,u+(j-(n-1)*.5)*step,base+.023,v+depth*.51,Math.min(1.06,step*.91),.91,.95);
        continue;
      }
      const style = pastry ? (j + i.number + t + s.variant) % 3 : s.use === 'sushi' ? 3 : rice ? 4 : 5;
      if (rabbits && t===0) {
        const tx=u+(j-(n-1)/2)*step;
        const tz=v+depth*.55;
        const stain=[0xdfa588,0xffe8bc,0xbf8b9c,0xc9d691,0xb38358][(j+style)%5];
        a.block(b,tx,base+.073,tz,step*.79,.089,depth*.65,steelPan);
        a.block(b,tx,base+.123,tz,step*.69,.027,depth*.54,stain);
        for(let k=-1;k<=1;k++) a.oval(...locate(b,tx+k*step*.16,base+.139,tz),step*.13,.026,.071,stain,9,5);
        continue;
      }
      c.put(
        'B2 service tray ' + style,
        (a) => tray(a, style),
        b,
        u + (j - (n - 1) / 2) * step,
        base + 0.023,
        v + depth * 0.51,
        step,
        1,
        Math.min(1, depth / 0.48),
      );
    }
  }
  a.face(b, u, height + free / 2, v, caseSize, free, refrigerated);
  a.rug(b, u, height + free, v + depth / 2, caseSize, depth, refrigerated);
  a.block(b, u, height + free, v + 0.017, caseSize, 0.031, 0.036, nickel);
  a.block(b, u, height + free - 0.027, v + 0.039, caseSize - 0.052, 0.022, 0.031, st.lamp);
  for (let j = 0; j <= n; j++) {
    if (j % 3 !== 0 && j !== n) continue;
    a.block(b, u + (j - n / 2) * step, height + free / 2, v, 0.024, free, 0.03, steelPan);
    a.block(b, u + (j - n / 2) * step, height + free / 2, v + depth / 2, 0.013, free, depth, refrigerated);
  }
  if (w > caseSize + 2.47) {
    if (pearlSteep) c.put('PEARL STEEP pickup samples',kit=>pearlSteepTray(kit,0),b,w*.5-1.42,height,.16);
    else if (s.use === 'cafe') c.put('B2 coffee red', (a) => coffeeMachine(a, true), b, w * 0.5 - 0.636, height, 0);
    else
      for (let j = 0; j < 4; j++) {
        const [x, , z] = locate(b, w * 0.5 - 0.211 - 0.224 * j, 0, 0.012);
        for (let k = 0; k <= 4; k++)
          a.round(x, height + 0.079 + k * 0.038, z, 0.073, 0.13, k % 2 ? ceramic : green, 8, 0.093);
      }
  }
}

export function stackKitchen(a: Atelier, style: number) {
  const pastry = style === 0;
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.181;
    if (pastry) {
      const h = 0.132 + (j % 3) * 0.04;
      form(
        a,
        b0,
        x,
        0,
        0,
        [
          [0.009, 0.062, 0.062],
          [h, 0.072, 0.072],
          [h + 0.032, 0.057, 0.057],
        ],
        [0xbe772d, 0x6b391b, 0x93401f][j % 3],
        8,
      );
      a.round(x, h + 0.061, 0, 0.064, 0.054, brassEdge, 8);
      a.box(x, h * 0.53, -0.071, 0.075, 0.064, 0.006, ceramic);
    } else if (style === 1) {
      const type = [0x2b4634, 0x683726, 0x293129, 0x582b13, 0x716035][j];
      form(
        a,
        b0,
        x,
        0,
        0,
        [
          [0, 0.041, 0.041],
          [0.19, 0.048, 0.048],
          [0.237, 0.023, 0.023],
          [0.33, 0.018, 0.018],
        ],
        paint(type, Finish.enamel, 0.155, 0.21),
        9,
      );
      a.box(x, 0.116, -0.045, 0.061, 0.095, 0.009, ceramic);
      a.box(x, 0.119, -0.051, 0.037, 0.016, 0.007, red);
      a.round(x, 0.315, 0, 0.022, 0.071, j % 2 ? brass : steelPan, 8);
    } else {
      for (let i = 0; i < 4; i++)
        a.round(x, 0.034 + i * 0.041, 0, 0.056, 0.065, (j + i) % 2 ? ceramic : green, 9, 0.083);
    }
  }
}
function bakeryOven(a: Atelier) {
  a.box(0, 0.486, 0, 1.097, 0.972, 0.502, nickel);
  for (const sign of [-1, 1]) {
    const h = 0.48 + sign * 0.235;
    a.box(-0.071, h, -0.257, 0.864, 0.414, 0.024, black);
    a.box(-0.071, h, -0.276, 0.733, 0.319, 0.019, coffee);
    for (let j = 0; j < 3; j++) a.box(-0.071, h + j * 0.082 - 0.081, -0.29, 0.682, 0.018, 0.011, ovenGlow);
    a.box(-0.07, h + 0.152, -0.32, 0.783, 0.033, 0.08, nickel);
    for (let k = -1; k <= 1; k++)
      a.tube([0.441, h + k * 0.121, -0.239], [0.441, h + k * 0.121, -0.282], 0.035, k % 2 ? steelPan : ovenGlow, 8);
  }
}
export function basin(a: Atelier) {
  a.box(0, 0.012, 0, 0.748, 0.024, 0.486, nickel);
  a.box(0, 0.022, 0, 0.657, 0.009, 0.391, steelPan);
  a.round(0, 0.026, 0, 0.047, 0.011, nickel, 8);
  a.round(-0.084, 0.143, 0.223, 0.021, 0.241, nickel, 7);
  const b = axis(0, 0, Math.PI / 2);
  arc(a, b, -0.119, 0.263, -0.084, 0.102, 0.105, 0.016, nickel, 8);
  a.round(-0.084, 0.232, 0.016, 0.022, 0.063, nickel, 8);
  a.round(0.15, 0.041, 0.226, 0.037, 0.071, nickel, 7);
  a.box(0.15, 0.082, 0.198, 0.053, 0.025, 0.093, black);
}
function starducksCup(c: Joinery, b: Bay, u: number, y: number, v: number) {
  const { a, mill } = c;
  const [x, , z] = locate(b, u, y, v);
  a.round(x,y+.069,z,.046,.138,porcelain,16,.034);
  a.round(x,y+.144,z,.049,.014,black,16);
  mill.print.starducksMark(a,b,u,y+.077,v-.044,.047);
}

function barKit(c: Joinery, i: Item) {
  const { a, s, st, y } = c,
    { b, depth: d } = i,
    w = b.width;
  const sweet = s.use === 'cafe' || s.use === 'dessert' || s.use === 'bakery' || s.use === 'tea';
  const hot = s.use === 'grill' || s.use === 'dining' || s.use === 'noodles';
  const skiff = s.id===skiffUnit;
  const trufavo = s.id===trufavoUnit;
  const pearlSteep = s.id===pearlSteepUnit;
  const wooden = s.id === tabbyRollsUnit || s.use === 'sushi' || sweet;
  const top = wooden ? st.top : nickel;
  const height = y + 0.942;
  const slats = Math.max(3, Math.round(w / 0.653));
  a.block(b, 0, y + 0.464, 0, w, 0.891, d - 0.055, pearlSteep ? pearlSteepWood : trufavo ? trufavoBackPlank : skiff ? skiffBackPlank : s.id===katsuIoriUnit ? ioriWood : wooden ? walnut : steelPan);
  a.block(b, 0, height - 0.03, 0, w, 0.06, d, top);
  a.block(b, 0, y + 0.068, 0, w - 0.051, 0.132, d - 0.022, black);
  a.block(b, 0, y + 1.643, d / 2 - 0.033, w, 1.449, 0.066, pearlSteep ? pearlSteepCream : trufavo ? trufavoBackTile : skiff ? skiffBackTile : s.id===katsuIoriUnit ? ioriTile : s.id===pepperBoxUnit ? pepperBoxTile : sweet ? paint(0x245647, Finish.ceramic, 0.31) : tile);
  const bulk = Math.min(c.soffit - y - 0.19, 3.42);
  a.block(b, 0, y + (bulk + 2.34) * 0.5, 0.071, w, bulk - 2.34, d - 0.236, st.cabinetry);
  a.block(b, 0, y + 2.317, 0.033, w, 0.046, d - 0.094, st.trim);
  a.block(b, 0, y + 2.273, -d * 0.306, w - 0.045, 0.034, 0.071, st.lamp);
  for (let j = 0; j < slats; j++) {
    const u = ((j - (slats - 1) * 0.5) * w) / slats;
    a.block(b, u, y + 0.493, -d / 2 + 0.027, w / slats - 0.014, 0.711, 0.056, trufavo ? trufavoSeatWood : skiff ? skiffSeatWood : s.id===katsuIoriUnit ? ioriWood : wooden ? st.cabinetry : nickel);
    a.block(b, u, y + 0.772, -d / 2 - 0.013, 0.243, 0.028, 0.041, steelPan);
    a.block(b, u, y + 0.689, -d / 2 - 0.005, w / slats - 0.033, 0.017, 0.013, steelPan);
  }
  const n = Math.max(1, Math.round(w / 1.226));
  const pitch = (w - 0.05) / n;
  for (let j = 0; j < n; j++) {
    const u = (j - (n - 1) * 0.5) * pitch;
    const oven = s.use === 'bakery' && j === 0;
    const hob = hot && (j === 1 || (j % 4 === 2 && n > 4));
    const coffeeBar = (s.use === 'cafe' || s.use === 'tea') && j === 0;
    if (s.id===hokkaiUnit && j===0) {
      c.put('HOKKAI SWIRL cream dispenser',hokkaiFreezer,b,u,height,-.064,Math.min(1,pitch*.88),1,1);
      continue;
    }
    if (hob) {
      const style = (s.variant + j) % 2;
      if (trufavo) c.put('TRUFAVO two-pan cookline '+style,(a)=>trufavoHob(a,style),b,u,height,0,Math.min(1,pitch*.85),1,1);
      else c.put('B2 range ' + style, (a) => brothLine(a, style), b, u, height, 0, pitch * 0.895, 1, 1);
      const rh = y + 2.13;
      a.block(b, u, rh + 0.127, 0, pitch - 0.021, 0.218, d, nickel);
      a.block(b, u, rh - 0.016, -0.051, pitch - 0.051, 0.069, d - 0.074, steelPan);
      for (let k = -3; k <= 3; k++) a.block(b, u + k * 0.122, rh - 0.053, 0.025, 0.029, 0.019, 0.623, nickel);
      a.block(b, u, rh - 0.057, -d * 0.414, pitch - 0.143, 0.022, 0.044, washLight);
      for (let k = -1; k <= 1; k++) {
        const x = u + k * pitch * 0.25;
        a.tube(locate(b, x, rh - 0.194, d * 0.294), locate(b, x, rh - 0.016, d * 0.294), 0.012, black, 5);
        a.tube(
          locate(b, x, rh - 0.293, d * 0.273),
          locate(b, x, rh - 0.293, d * 0.312),
          0.123,
          k === 0 ? black : steel(0xad5936, 0.32),
          12,
          0.098,
        );
      }
      continue;
    }
    if (oven) {
      c.put('B2 baker oven', bakeryOven, b, u, height, 0.081, pitch * 0.866, 1, 1);
      continue;
    }
    if (coffeeBar && pearlSteep) {
      c.put('PEARL STEEP twin tea brewer',pearlSteepBrewer,b,u,height,-.018);
    } else if (coffeeBar) {
      const dark = s.variant % 2 === 1;
      c.put('B2 coffee ' + (dark ? 'red' : 'green'), (a) => coffeeMachine(a, dark), b, u, height, -0.077);
    } else if (j === n - 1) c.put('B2 bar basin', basin, b, u, height, 0);
    else {
      const style = (s.variant + j) % 3;
      if(s.id===pepperBoxUnit)c.put('PEPPER BOX behind-counter selection '+style,kit=>pepperBoxServe(kit,style),b,u,height,-.037,Math.min(1,pitch/.66),1,1);
      else if (trufavo) c.put('TRUFAVO open mise '+style,(a)=>trufavoMise(a,style),b,u,height,.014,Math.min(1,pitch*.85),1,1);
      else c.put('B2 jar ' + style, (a) => stackKitchen(a, style), b, u, height, 0.021, pitch * 0.82);
      a.block(b, u, height + 0.014, -0.239, pitch - 0.191, 0.028, 0.162, wooden ? oak : ceramic);
    }
    for (let k = 0; k < 2; k++) {
      const z = d / 2 - 0.252,
        ht = y + 1.497 + k * 0.411;
      const style = sweet ? (k + j) % 3 : ((k + 1) % 3) + 1;
      a.block(b, u, ht, z, pitch - 0.014, 0.043, 0.413, st.cabinetry);
      a.block(b, u, ht - 0.031, z - 0.161, pitch - 0.091, 0.021, 0.021, st.lamp);
      c.put('B2 jar ' + style, (a) => stackKitchen(a, style), b, u, ht + 0.025, z, pitch * 0.924, 1, 1);
    }
  }

  if(isQuietCorner(s.id)){
    const z=-d*.47-.070;
    a.block(b,0,y+2.774,z+.066,w-.091,.924,.131,st.fascia);
    quietMark(c,s.id,b,0,y+2.899,z-.006,w-.28,.40);
    c.mill.print.sign(a,b,0,y+2.612,z-.006,Math.min(1.43,w-.27),.12,
      s.id==='B2-07'?'TRÀ XANH · LÁ RỜI':'CƠM NHÀ · GỌI MÓN',0xffedc0,3,.36);
    return;
  }
  if (s.form === 'food') {
    if (pearlSteep) return pearlSteepMenu(c,b,d);
    if (s.id===hokkaiUnit) return hokkaiMenu(c,b,d);
    if(s.id===vicayaUnit) return vicayaMenu(c,b,d);
    if (s.id === tabbyRollsUnit) return tabbyRollsMenu(c,b,d);
    if (s.id === azukiSoraUnit) {
      const faceZ = -d * .5 - .065;
      const panelH = Math.min(.57,(w-.13)/3);
      a.block(b,0,y+2.71,faceZ, panelH*3+.085, panelH+.061,.128,azukiSoraFace);
      a.face(b,0,y+2.71,faceZ-.071,panelH*3,panelH,azukiSoraMenuBkg);
      c.mill.print.azukiSoraMenu(a,b,0,y+2.71,faceZ-.078,panelH);
      return;
    }
    const foods = s.id === 'B2-05' ? ['VANI', 'DÂU', 'SÔ CÔ LA', 'BÁNH KEM']
      : s.id === 'B2-06' ? ['SU VANI', 'SU CACAO', 'SU DÂU', 'SU MATCHA', 'SU KEM']
        : menu(s.use);
    const panels = Math.min(foods.length, Math.max(1, Math.floor(w / 1.85)));
    const pitch = (w - 0.134) / panels;
    for (let j = 0; j < panels; j++) {
      const u = (j - (panels - 1) * 0.5) * pitch,
        v = -d * 0.5 - 0.065;
      const h = y + 2.71;
      a.block(b, u, h, v, pitch - 0.026, 0.614, 0.143, black);
      a.face(
        b,
        u,
        h,
        v - 0.081,
        pitch - 0.067,
        0.55,
        paint(j % 2 ? 0x172921 : 0x532723, Finish.enamel, 0.37, 0.08, 0.41),
      );
      if (s.use === 'bakery' || s.use === 'dessert') {
        const x = u + pitch * 0.29;
        // A coloured pastry medallion on each bakery light box.
        for (const [rad, offset, tone] of [
          [0.212, 0.092, brass],
          [0.196, 0.108, ceramic],
          [0.153, 0.123, oak],
        ] as const)
          a.tube(locate(b, x, h, v - offset), locate(b, x, h, v - offset - 0.014), rad, tone, 18);
        for (let k = 0; k < 7; k++) {
          const angle = (k * Math.PI * 2) / 7;
          const at = locate(b, x + 0.088 * Math.cos(angle), h + 0.088 * Math.sin(angle), v - 0.147);
          a.oval(...at, 0.043, 0.042, 0.031, [red, beech, coffee][j % 3], 7, 4);
        }
        a.oval(...locate(b, x, h, v - 0.154), 0.052, 0.052, 0.034, porcelain, 8, 4);
      } else c.mill.print.poster(a, b, u + pitch * 0.302, h, v - 0.088, 0.334, 0.513, ((j + s.variant) % 2) + 2, false, false, tenantCampaign(s));
      c.mill.print.sign(
        a,
        b,
        u - pitch * 0.102,
        h + 0.084,
        v - 0.092,
        pitch * 0.55,
        0.186,
        foods[j % foods.length],
        0xffebc9,
        3,
        0.91,
      );
      for (const k of [-1, 1])
        a.face(b, u - pitch * 0.102 + k * pitch * 0.162, h - 0.104, v - 0.093, pitch * 0.115, 0.009, st.lamp);
      c.mill.print.sign(
        a,
        b,
        u - pitch * 0.102,
        h - 0.104,
        v - 0.095,
        pitch * 0.184,
        0.104,
        s.id === 'B2-06' ? 'BEARD MAMA’S' : s.id === 'B2-05' ? 'BASKIN RABBITS' : b2FixtureBrand(s.id, s.name, 'menu'),
        0xffe3aa,
        1,
        0.84,
      );
    }
  } else if (s.id === annomCafeUnit) {
    annomMenu(c,i);
  } else if (s.id === lowlandsUnit) {
    lowlandsMenu(a,b,y,d,i.number,c.mill);
  } else if (s.id === starducksUnit) {
    if ((i.number % 2) === 0) starducksMenu(a,b,y,d,c.mill);
  } else if (s.id==='B2-38'){
    const z=-d*.47-.070;
    a.block(b,0,y+2.774,z+.066,w-.091,.924,.131,st.fascia);
    localSpecialistMark(c.mill.print,a,'B2-38',b,0,y+2.899,z-.006,w-.28,.405);
    c.mill.print.sign(a,b,0,y+2.612,z-.006,Math.min(1.43,w-.27),.12,'PAD THÁI · HỦ TIẾU XÀO',0xffedc0,3,.36);
  } else if (s.id===pepperBoxUnit){
    pepperBoxMenu(c,b,d);
  } else if (trufavo) {
    trufavoBackbar(c,i);
  } else if (skiff) {
    skiffBackbar(c,i);
  } else if (s.id===katsuIoriUnit) {
    katsuIoriBackbar(c,i);
  } else if (w > 3.23) {
    a.block(b, 0, y + 2.774, -d * 0.47, w - 0.091, 0.924, 0.131, st.fascia);
    c.mill.print.sign(
      a,
      b,
      0,
      y + 2.774,
      -d * 0.47 - 0.07,
      Math.min(3.38, w - 0.317),
      0.452,
      b2FixtureBrand(s.id, s.name, 'backbar'),
      st.logo,
      st.style,
      1.13,
    );
    for (const sign of [-1, 1])
      a.block(b, w * 0.41 * sign, y + 2.774, -d * 0.47 - 0.075, 0.073, 0.824, 0.019, st.lamp);
  }
}
function menu(u: Use) {
  if (u === 'sushi') return ['NIGIRI', 'MAKI', 'SASHIMI'];
  if (u === 'cafe' || u === 'tea') return ['TRÀ SEN', 'MATCHA', 'CÀ PHÊ'];
  if (u === 'dessert' || u === 'bakery') return ['TARTE', 'BRIOCHE', 'CACAO', 'CHOUX', 'BƠ'];
  if (u === 'noodles') return ['PHỞ', 'RAMEN', 'UDON'];
  return ['CƠM', 'BÒ', 'GÀ'];
}

// B2 only. Leave every other floor on its own established joinery path.
export function b2FoodItem(d: Deck, i: Item) {
  return (
    d.label === 'B2' &&
    catering(i.use) &&
    (i.kind === 'kitchen' || i.kind === 'table' || i.kind === 'booth' || i.kind === 'counter')
  );
}
export function b2Dining(c: Joinery, i: Item) {
  switch (i.kind) {
    case 'kitchen':
      return c.s.id===chatefraisUnit ? chatefraisBackbar(c,i) : barKit(c, i);
    case 'table':
    case 'booth':
      return plates(c, i);
    case 'counter':
      return displayFood(c, i);
  }
}

// Authored shop identity on the opaque LA MIE return facing the lift aisle.
// Keep the relief inside the 0.2 m pedestrian clearance, including the lights.
export function bakeryReturn(
  a: Atelier,
  room: import('./fit').Room,
  y: number,
  mill: Joinery['mill'],
  fine: boolean,
) {
  const wall = room.walls.find((w) => w.kind === 'side' && w.b.dz > 0.99);
  if (!wall || wall.b.width < 7) return;
  const b = rotated(wall.b, 0, wall.depth * 0.5, wall.b.width, Math.PI);
  const enamel = paint(0x0c302b, Finish.enamel, 0.31, 0.1),
    gilt = steel(0xd8ad6e, 0.29);
  const center = y + 1.78;
  const label = (u: number, h: number, w: number, size: number, text: string, style = 0) =>
    mill.print.sign(a, b, u, center + h, -0.094, w, size, text, 0xffedc4, style, 1.32);
  a.block(b, 0, center, -0.041, 3.31, 1.45, 0.068, gilt);
  a.block(b, 0, center, -0.079, 3.263, 1.403, 0.022, enamel);
  if(!mill.print.suppliedSign(room.s.id,a,b,0,center+.105,-.095,.793))
    label(0, 0.095, 2.52, 0.485, 'LA MIE', 1);
  label(0, -0.36, 2.03, 0.131, 'BOULANGERIE   •   CAFÉ', 3);
  for (const k of [-1, 1]) {
    a.block(b, k * 1.129, center + 0.46, -0.093, 0.718, 0.015, 0.005, gilt);
    a.block(b, k * 0.889, center + 0.46, -0.094, 0.104, 0.043, 0.005, gilt);
    const u = k * 2.58;
    const disc = (r: number, v: number, tone: typeof gilt) =>
      a.tube(locate(b, u, center, v), locate(b, u, center, v - 0.019), r, tone, 36);
    disc(0.638, -0.031, gilt);
    disc(0.613, -0.052, enamel);
    if (!fine) continue;
    disc(0.559, -0.073, gilt);
    disc(0.546, -0.093, enamel);
    for (const stem of [-1, 0, 1]) {
      const lean = 0.61 * stem;
      const at = (along: number, out: number) =>
        locate(
          b,
          u + along * Math.sin(lean) + out * Math.cos(lean),
          center - 0.308 + along * Math.cos(lean) - out * Math.sin(lean),
          -0.12,
        );
      a.tube(at(-0.102, 0), at(0.716, 0), 0.011, gilt, 5);
      for (let j = 0; j < 4; j++)
        for (const sign of [-1, 1]) {
          const atY = 0.261 + j * 0.093;
          a.tube(at(atY, 0), at(atY + 0.054, sign * 0.052), 0.009, gilt, 6, 0.029);
          a.tube(at(atY + 0.054, sign * 0.052), at(atY + 0.117, sign * 0.081), 0.029, gilt, 6, 0.003);
        }
    }
    for (const x of [k * 1.38, u]) {
      a.block(b, x, center + 0.938, -0.068, 0.034, 0.091, 0.144, black);
      a.block(b, x, center + 0.916, -0.144, 0.542, 0.062, 0.066, brass);
      a.block(b, x, center + 0.878, -0.143, 0.507, 0.013, 0.051, light(0xffdc99, 1.55));
      a.halo(b, x, center + 0.835, -0.148, 0.91, 0.325, 0xffe3b7, 0.206);
    }
  }
}
