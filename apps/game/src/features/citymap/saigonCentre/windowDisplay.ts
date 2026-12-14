import { Atelier, brass, Finish, light, locate, paint, steel } from './atelier';
import { bag } from './arcade';
import type { Joinery } from './casework';
import { collectionColours, displayArm, windowModel } from './collection';
import { rotated, type Item } from './fit';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { Space } from './programme';
import type { Scheme } from './shopStyles';

const warm = light(0xffdda3, 1.41);
const bronze = steel(0xc69a60, 0.29);
const stone = paint(0xbaa991, Finish.stone, 0.39);
const ebony = paint(0x201d20, Finish.enamel, 0.33);
const lining = [0xbba78a, 0xd5b992, 0x314955, 0x2f4346, 0xd3b996, 0xc39169];
const looks = [0, 1, 3, 2, 4, 5];
const turns = [-0.159, 0.12, 0.213, -0.128, -0.209, 0.173];
const heights = [1.046, 1.005, 1.027, 0.973, 1.016, 1.019];

function outline(a: Atelier, b: Bay, u: number, y: number, style: number) {
  const coat = paint(collectionColours[style], Finish.textile, 0.71);
  const top = style === 3 ? paint(0x37382f, Finish.textile, 0.71) : coat;
  const skin = paint(0xe2cfb5, Finish.enamel, 0.34);
  const dress = style % 2 === 1;
  const cloth = dress ? skin : paint(style === 4 ? 0xd0bda4 : 0x26232a, Finish.textile, 0.66);
  const scale = heights[style];
  const bay = rotated(b, u, 0, 0.83, -turns[style]);
  const at = ([x, h, z]: number[]) => locate(bay, x * scale, y + h * scale, z * scale);
  const hem = [0.81, 0.353, 0.592, 0.544, 0.902, 0.171][style];
  for (const k of [-1, 1]) {
    const { shoulder, elbow, wrist } = displayArm(style, k);
    const sleeve = style === 1 || style === 5 ? skin : top;
    a.tube(
      at([k * 0.103, 0.046, -0.012 * k]),
      at([k * 0.078, hem + 0.07, 0]),
      dress ? 0.032 : 0.067,
      cloth,
      6,
      dress ? 0.051 : 0.09,
    );
    a.tube(at(wrist), at(elbow), 0.029, sleeve, 6, 0.049, false);
    a.tube(at(elbow), at(shoulder), 0.049, sleeve, 6, 0.063);
    a.block(bay, k * 0.103, y + 0.032, -0.044, 0.087, 0.064, 0.204, ebony);
  }
  form(
    a,
    bay,
    0,
    y,
    0,
    [
      [hem * scale, dress ? 0.263 : style === 2 ? 0.247 : 0.18, 0.142],
      [0.918 * scale, 0.178, 0.114],
      [1.06 * scale, 0.137, 0.102],
    ],
    coat,
    8,
  );
  form(
    a,
    bay,
    0,
    y,
    0,
    [
      [0.918 * scale, 0.18, 0.118],
      [1.061 * scale, 0.143, 0.106],
      [1.377 * scale, 0.198, 0.102],
      [1.46 * scale, 0.062, 0.058],
    ],
    top,
    8,
  );
  a.round(...at([0, 1.491, 0]), 0.055, 0.142, skin, 8);
  a.oval(...at([0, 1.629, 0]), 0.086, 0.12, 0.096, skin);
}

/** Each north-facing wall unit contains two bays. The cladding, plinths
 * and back-lighting stay put while the full outfits stream in. */
export function collectionWindow(a: Atelier, s: Space, item: Item, y: number, st: Scheme, c?: Joinery) {
  const d = item.depth,
    w = item.b.width,
    b = rotated(item.b, 0, 0, w, Math.PI);
  const section = Math.floor((3 * (b.x - s.front.x)) / s.depth);
  const wall = d / 2 - 0.08,
    half = w * 0.25;
  a.block(b, 0, y + 1.515, d / 2 - 0.033, w, 3.03, 0.063, st.backing);
  a.block(b, 0, y + 0.085, 0, w, 0.17, d, ebony);
  a.block(b, 0, y + 0.229, 0, w, 0.118, d, st.cabinetry);
  a.block(b, 0, y + 0.299, 0, w, 0.022, d, brass);
  a.block(b, 0, y + 0.334, 0, w, 0.048, d, st.top);
  a.block(b, 0, y + 0.266, -d / 2 + 0.012, w - 0.049, 0.019, 0.034, warm);
  a.block(b, 0, y + 2.966, 0, w, 0.148, d, ebony);
  for (const sign of [-1, 1]) {
    a.block(b, sign * (w / 2 - 0.034), y + 1.627, 0, 0.062, 2.534, d, bronze);
    a.block(b, sign * (w / 2 - 0.082), y + 1.628, wall - 0.021, 0.023, 2.513, 0.043, warm);
  }
  for (let j = 0; j < 2; j++) {
    const slot = section * 2 + j,
      style = looks[slot];
    const u = j === 0 ? -half : half;
    const radius = half - 0.164;
    const inset = paint(lining[style], Finish.fabric, 0.661, 0.03, 0.058);
    const end = y + 2.043;
    a.block(b, u, (end + y + 0.358) * 0.5, wall, 2 * radius, end - y - 0.358, 0.021, inset);
    // Fit the semicircle and the straight jambs to one continuous radius.
    for (let i = 0; i < 26; i++) {
      const edge = (k: number) =>
        locate(
          b,
          u + Math.cos((k * Math.PI) / 26) * radius,
          end + Math.sin((k * Math.PI) / 26) * radius,
          wall - 0.0105,
        );
      a.quad(locate(b, u, end, wall - 0.0105), edge(i + 1), edge(i), locate(b, u, end, wall - 0.0105), inset);
    }
    arc(a, b, u, end, wall - 0.026, radius, radius, 0.017, bronze, 24);
    arc(a, b, u, end, wall - 0.033, radius - 0.026, radius - 0.026, 0.009, warm, 24);
    for (const k of [-1, 1]) {
      a.block(b, u + k * radius, y + 1.202, wall - 0.026, 0.034, 1.688, 0.036, bronze);
      a.block(b, u + k * (radius - 0.026), y + 1.202, wall - 0.031, 0.016, 1.688, 0.017, warm);
    }
    a.halo(b, u, y + 2.1, wall - 0.025, radius * 1.89, 1.449, 0xffd394, 0.41);
    a.block(b, u, y + 2.885, -0.178, half * 1.57, 0.026, 0.048, warm);
    const shelf = j === section % 2;
    const side = section === 1 ? -1 : 1;
    const model = u + (shelf ? -0.166 * side : 0.049);
    const riser = (slot % 3) * 0.044 + 0.047;
    const datum = y + 0.358 + riser;
    const base = rotated(b, model, 0, 0.83);
    form(
      a,
      base,
      0,
      y + 0.358,
      0,
      [
        [0, 0.415, 0.272],
        [riser, 0.415, 0.272],
      ],
      stone,
      20,
      0.59,
    );
    form(
      a,
      base,
      0,
      datum - 0.022,
      0,
      [
        [0, 0.418, 0.276],
        [0.012, 0.418, 0.276],
      ],
      bronze,
      20,
      0.59,
      false,
    );
    a.shade(b, model, datum - 0.007, 0, 0.729, 0.456, 0.23);
    if (!c) outline(a, b, model, datum, style);
    else {
      const size = heights[style];
      c.put(
        'GENT look ' + style,
        (a) => windowModel(a, style),
        b,
        model,
        datum,
        0,
        size,
        size,
        size,
        turns[style],
      );
    }
    if (shelf) {
      const x = u + side * 0.464;
      const h = 0.41 + section * 0.085;
      a.round(...locate(b, x, y + 0.358 + h / 2, 0), 0.187, h, st.cabinetry, 20);
      a.round(...locate(b, x, y + 0.358 + h + 0.017, 0), 0.2, 0.034, bronze, 20);
      bag(a, b, x, y + 0.392 + h, 0, section + 1);
    }
    if (c) {
      const mark = lining[style] > 0x888888 ? 0x462f27 : 0xf6dfb9;
      c.mill.print.sign(a, b, u, y + 2.478, wall - 0.017, 0.65, 0.107, 'G E N T', mark, 1, 0.32);
      for (const k of [-1, 1]) {
        a.round(...locate(b, u + k * 0.346, y + 2.836, 0.079), 0.064, 0.129, ebony, 11);
        a.round(...locate(b, u + k * 0.346, y + 2.765, 0.079), 0.057, 0.015, warm, 11);
      }
    }
  }
}
