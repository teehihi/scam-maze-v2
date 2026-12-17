import { Finish, light, locate, paint, steel, type Atelier } from './atelier';
import { rotated } from './fit';
import type { Bay } from './geometry';
import { gogiMural } from './gogiArt';
import { gogiDiningOak, gogiOlive, gogiTimber } from './gogiHouse';
import { gogiSpots } from './gogiLighting';
import { gogiPlan } from './gogiPlan';
import type { Space } from './programme';

const charcoal = paint(0x333138, Finish.gogiDeck, .77, .13);
const dark = paint(0x262429, Finish.gogiDeck, .83);
const graphite = paint(0x423e40, Finish.gogiDeck, .694, .11);
const duct = paint(0x575760, Finish.brushedBand, .64, .42);
const foil = paint(0xb0b4ba, Finish.brushedRail, .33, .64);
const crease = steel(0x3b3b43, .52);
const oliveEdge = paint(0x4d573e, Finish.enamel, .64);
const cove = light(0xe6efca, 1.12);
const warm = light(0xffdfb4, 1.95);
const pin = light(0xfff6dc, 2.94);

// Lower frames divide the seating into rooms without closing the sightlines.
// The light is recessed inside each channel, behind a narrow dark return.
function frame(a: Atelier, b: Bay, y: number, u: number, v: number, w: number, turn: number) {
  const rail = rotated(b, u, v, w, turn);
  a.block(rail, 0, y + 2.635, 0, w, .263, .072, gogiOlive);
  a.block(rail, 0, y + 2.782, 0, w, .044, .14, oliveEdge);
  a.block(rail, 0, y + 2.496, 0, w, .065, .138, gogiOlive);
  for (const k of [-1, 1]) {
    a.block(rail, 0, y + 2.535, k * .045, w - .047, .015, .019, cove);
    a.halo(rail, 0, y + 2.571, k * .039, w, .31, 0xdceabc, .113);
  }
}

function framing(a: Atelier, b: Bay, y: number) {
  const post = (u: number, v: number, foot: number) => {
    a.block(b, u, y + (foot + 2.798) / 2, v, .096, 2.798 - foot, .096, gogiOlive);
    a.block(b, u, y + 2.446, v, .111, .036, .111, oliveEdge);
    a.block(b, u, y + 3.072, v, .032, .563, .032, charcoal);
  };
  for (const k of [-1, 1]) {
    frame(a, b, y, k * 7.573, 6.778, 13.036, Math.PI / 2);
    for (const v of [.32, 2.467, 6.091, 9.43, 13.246]) post(k * 7.573, v, v < .5 || v > 8 ? .019 : .997);
  }
  frame(a, b, y, -2.355, 13.246, 10.426, 0);
  for (const u of [-5.75, -2.11, 2.804]) post(u, 13.246, u < 0 ? .91 : .018);
  frame(a, b, y, -2.76, 5.021, 5.462, Math.PI / 2);
  for (const v of [2.349, 5.929, 7.688]) post(-2.76, v, .994);
  frame(a, b, y, -5.155, 2.349, 4.86, 0);
  frame(a, b, y, -5.155, 7.688, 4.86, 0);
  // The frontmost frame terminates on the tiled pier behind reception.
  frame(a, b, y, 2.847, 2.057, 2.253, 0);
  for (const u of [1.821, 3.889]) post(u, 2.057, .026);
  frame(a, b, y, 2.586, 6.618, 3.703, 0);
  for (const u of [.827, 4.355]) post(u, 6.618, .995);
  frame(a, b, y, 4.355, 4.357, 4.625, Math.PI / 2);
  // End frame at the cooler-side aisle. The post footprint is inside the
  // booth return so it never steals clearance from the walking route.
  frame(a, b, y, .827, 5.661, 1.982, Math.PI / 2);
  frame(a, b, y, 2.59, 4.719, 3.596, 0);
  post(.827, 4.719, .016);
  post(4.355, 4.719, .016);
  frame(a, b, y, 5.749, 2.057, 3.649, 0);
  frame(a, b, y, -3.983, .376, 7.218, 0);
  frame(a, b, y, 4.732, .376, 5.724, 0);
}

function walls(a: Atelier, s: Space, y: number) {
  const { front, width, depth } = s;
  const reveal = paint(0x454144, Finish.stone, .73);
  const tile = paint(0x817b78, Finish.stone, .74);
  const paper = paint(0xafa38f, Finish.fabric, .8);
  for (const k of [-1, 1]) {
    const w = depth - .454, side = rotated(front, k * (width / 2 - .17), depth * .5, w, -k * Math.PI / 2);
    a.block(side, 0, y + 1.62, 0, w, 3.202, .071, reveal);
    // Narrow, fluted mineral tiles in staggered warm grey sections.
    const count = 6;
    for (let j = 0; j < count; ++j) {
      const u = w * ((j + .5) / count - .5);
      a.face(side, u, y + 1.777, -.041, w / count - .016, 1.854, tile, [0, 0, 3.42, .95]);
      for (let i = -4; i <= 4; i++) {
        const x = u + i * .237;
        a.block(side, x, y + 1.767, -.043, .007, 1.745, .012, reveal);
      }
      if (j % 2 === 0) {
        a.block(side, u, y + .922, -.068, w / count - .013, .094, .122, gogiTimber);
        a.block(side, u, y + .975, -.118, w / count - .049, .015, .028, warm);
      }
    }
    a.block(side, 0, y + .446, -.061, w, .866, .053, gogiDiningOak);
    a.block(side, 0, y + .066, -.089, w, .104, .011, oliveEdge);
    for (let j = 1; j < 15; j++)
      a.block(side, w * (j / 15 - .5), y + .484, -.089, .003, .72, .009, reveal);
    a.block(side, 0, y + 2.633, -.059, w, .148, .075, oliveEdge);
  }
  const back = rotated(front, 0, depth - .195, width - .356);
  a.block(back, 0, y + 1.694, 0, back.width, 3.294, .064, reveal);
  a.block(back, 0, y + .519, -.043, back.width - .029, .992, .074, gogiDiningOak);
  a.block(back, 0, y + .064, -.079, back.width - .037, .086, .014, oliveEdge);
  for (let j = 1; j < 21; j++)
    a.block(back, (back.width - .029) * (j / 21 - .5), y + .55, -.083, .003, .85, .009, reveal);
  for (const [i, u] of [-5.744, -2.114, 1.516].entries()) {
    a.block(back, u, y + 1.815, -.075, 3.595, 1.634, .079, paper);
    a.block(back, u, y + 1.045, -.132, 3.597, .075, .119, gogiTimber);
    a.block(back, u, y + 1.095, -.139, 3.574, .019, .033, warm);
    a.halo(back, u, y + 1.1, -.121, 3.586, .632, 0xffbf77, .157);
    if (i !== 2) gogiMural(a, back, u, y + 1.65, -.117);
    else {
      for (let j = -6; j <= 6; j++) {
        const x = u + j * .248;
        a.block(back, x, y + 1.815, -.119, .01, 1.424, .012, reveal);
      }
    }
    // Recessed cover battens bridge the gaps between wall linings.
    a.block(back, u + 1.817, y + 1.758, -.124, .064, 1.629, .054, gogiTimber);
  }
}

// Flex branches leave the upright at a different height from the trusses.
// A short curved elbow and separate corrugations catch light along the bend.
function branch(a: Atelier, b: Bay, h: number, u: number, v: number, du: number, dv: number) {
  const dist = Math.hypot(du, dv);
  const at = (t: number) => locate(b, u + du * t * t, h - .292 + .158 * (2 * t - t * t), v + dv * t * t);
  for (let j = 0; j < 6; j++) a.tube(at(j / 6), at((j + 1) / 6), .066, foil, 12, .066, false);
  const rings = Math.max(6, Math.round(dist * 14));
  for (let j = 0; j < rings; j++) {
    const t = Math.sqrt((j + .32) / rings);
    a.tube(at(t), at(t + .012), .07, crease, 12, .07, false);
  }
}

function services(a: Atelier, b: Bay, h: number) {
  // Main trunks run only over the seating they collect. Rectangular plenums
  // and access panels sit higher than the lighting tracks.
  const trunk = (u: number, v: number, len: number, turn: number) => {
    const p = rotated(b, u, v, len, turn);
    a.block(p, 0, h - .113, 0, len, .206, .418, graphite);
    a.block(p, 0, h - .216, -.095, len, .017, .03, charcoal);
    const n = Math.ceil(len / 1.387);
    for (let j = 0; j < n; j++)
      a.block(p, len * ((j + .5) / n - .5), h - .129, 0, .031, .211, .435, duct);
  };
  for (const k of [-1, 1]) trunk(k * 5.91, 4.684, 8.616, Math.PI / 2);
  trunk(-2.76, 4.891, 6.91, Math.PI / 2);
  trunk(2.915, 6.62, 5.874, 0);
  trunk(.057, 8.885, 12.26, 0);
  trunk(-2.76, 11.61, 9.516, 0);
  trunk(.463, 10.243, 3.18, Math.PI / 2);
  gogiPlan((kind, u, v) => {
    if (kind !== 'table' && kind !== 'booth') return;
    if (v > 11) branch(a, b, h, u, v, 0, 11.61 - v);
    else if (v > 9) branch(a, b, h, u, v, 0, 8.885 - v);
    else if (Math.abs(u) > 5) branch(a, b, h, u, v, Math.sign(u) * 5.91 - u, 0);
    else if (u < 0) branch(a, b, h, u, v, -2.76 - u, 0);
    else branch(a, b, h, u, v, 0, 6.62 - v);
  });
  for (const [u, v, len] of [[-4.958, 6.966, 12.84], [-.39, 4.26, 7.96], [4.912, 6.588, 12.09], [1.104, 10.91, 4.99]])
    a.block(b, u, h - .244, v, .052, .082, len, charcoal);
  for (const [u, v, len] of [[0, 1.01, 15.221], [-3.54, 4.17, 7.92], [3.896, 4.682, 7.45],
    [-.046, 7.962, 15.23], [-2.843, 10.873, 9.28], [4.454, 10.43, 6.652], [0, 13.1, 15.202]]) {
    a.block(b, u, h - .263, v, len, .046, .057, graphite);
    for (let j = -.43; j <= .45; j += .215)
      a.block(b, u + len * j, h - .121, v, .014, .242, .014, duct);
  }
  for (const [u, v] of [[-4.956, 5.484], [4.83, 3.485], [.421, 7.124], [3.839, 11.73]]) {
    a.block(b, u, h - .157, v, .775, .266, .746, dark);
    for (let j = 0; j < 5; ++j) {
      const r = .356 - j * .062;
      for (const side of [-1, 1]) {
        a.block(b, u + side * r, h - .296, v, .026, .034, r * 2, duct);
        a.block(b, u, h - .296, v + side * r, r * 2, .034, .026, duct);
      }
    }
  }
  for (const x of [-.773, -.667, 4.688]) {
    a.tube(locate(b, x, h - .172, 1.018), locate(b, x, h - .172, 10.43), .023,
      x === -.773 ? paint(0x762433, Finish.enamel, .57) : graphite, 8);
    for (let j = 0; j < 5; j++)
      a.block(b, x, h - .192, 1.785 + 1.922 * j, .079, .035, .032, crease);
  }
  // Shallow suspension rails below the larger ducts, above the olive
  // framing. The cross pieces stop at the trunk instead of continuing
  // as a regular false-ceiling grid over the entire lease.
  for (const [u, v, len] of [[-3.12, 3.227, 5.58], [-2.39, 5.536, 4.79],
    [-3.24, 6.522, 6.06], [2.224, 3.19, 4.84], [3.059, 8.98, 6.252]]) {
    a.block(b, u, h - .351, v, len, .034, .044, graphite);
    for (const k of [-1, 1])
      a.block(b, u + len * .446 * k, h - .183, v, .013, .351, .013, duct);
  }
  for (const [u, v] of gogiSpots) {
    a.round(...locate(b, u, h - .333, v), .059, .121, dark, 12);
    a.round(...locate(b, u, h - .397, v), .046, .009, duct, 12);
    a.round(...locate(b, u, h - .403, v), .035, .009, pin, 12);
  }
}

export function gogiInterior(a: Atelier, s: Space, y: number, height: number) {
  walls(a, s, y);
  framing(a, s.front, y);
  services(a, s.front, y + height);
}
