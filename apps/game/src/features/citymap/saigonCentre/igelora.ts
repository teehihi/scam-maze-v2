import { Atelier, Finish, axis, locate, nickel, paint, steel } from './atelier';
import { form } from './forms';
import type { Bay } from './geometry';

export const geloraBody = paint(0x237b77, Finish.ceramic, 0.34);
export const geloraFrame = paint(0x153c48, Finish.enamel, 0.42);
export const geloraCream = paint(0xf4e8d2, Finish.granite, 0.39);
export const geloraCeramic = paint(0xe9e8d6, Finish.ceramic, 0.32);
const geloraPink = paint(0xe5a2aa, Finish.enamel, 0.42);
const panMetal = steel(0xb0c2c2, 0.39);
const coldBed = paint(0x527b7b, Finish.enamel, 0.54);
const card = paint(0xf2ede0, Finish.carton, 0.67);

// Original flavours use broad dairy/nut/fruit groups, not a replica of this branch's menu.
// Keep the two service faces visibly different: dairy & nuts vs fruit & tea.
const flavours = [
  [0xf4e4bd, 0xffefd2], [0xdcc7a0, 0xf0d5a8], [0x67443c, 0x805b4d],
  [0x96aa68, 0xb7c485], [0xe1cab1, 0xf0ddc8], [0xf4edcf, 0xfff4d7],
  [0xa68baa, 0xb79cbe], [0xb08a64, 0xc4a080], [0xc5bdb4, 0xdad7cd], [0xe7c8a4, 0xeed7b9],
  [0xe6a21f, 0xf4bc39], [0xd77489, 0xec92a4], [0x874257, 0xaa5871],
  [0xc6c472, 0xe0db9a], [0xbbcf93, 0xd8dfaa], [0xefc998, 0xf5d9a7],
  [0xc96749, 0xe48968], [0xcabf8c, 0xe0daba], [0x944866, 0xb26384], [0xf1d070, 0xf3db91],
] as const;

// Continuous channel-raked gelato, individual metal pans, and a scooped out
// portion near the customer edge. These are handmade pan contents, not loose balls.
export function geloraPanRack(a: Atelier, b: Bay, x: number, y: number, serviceSide: boolean) {
  a.block(b, x, y + .027, 0, 1.994, .054, .58, coldBed);
  for (let j = 0; j < 10; j++) {
    const u = x + (j - 4.5) * .193;
    const colors = flavours[j + (serviceSide ? 10 : 0)];
    const flavor = paint(colors[0], Finish.ceramic, .67);
    const fold = paint(colors[1], Finish.ceramic, .66);
    const v = .02 * (j % 2);
    a.block(b, u, y + .051, v, .181, .054, .448, panMetal);
    a.block(b, u, y + .079, v, .151, .013, .413, flavor);
    for (const sign of [-1, 1]) {
      a.block(b, u + sign * .0824, y + .087, v, .014, .033, .449, nickel);
      a.block(b, u, y + .086, v + sign * .220, .157, .029, .012, nickel);
    }
    for (let r = 0; r < 4; r++) {
      const ridgeY = .108 + [0, .013, .018, .023][(r + j) % 4];
      const ridgeX = (r - 1.5) * .030;
      a.oval(...locate(b, u + ridgeX, y + ridgeY, v + .057), .030, .035, .131, r % 3 ? flavor : fold, 9, 4);
      if ((j + r) % 4 !== 0) a.oval(...locate(b, u + ridgeX * .89, y + ridgeY - .02, v - .104),
        .027, .028, .072, r % 2 ? fold : flavor, 8, 4);
    }
    // Small colour-keyed product tags and their bases are legible shapes at walking scale.
    a.block(b, u, y + .111, -.247, .093, .042, .018, geloraFrame);
    a.block(b, u, y + .118, -.258, .073, .014, .004, card);
  }
}

const root = axis(0, 0);
export function geloraServewares(a: Atelier, b: Bay, x: number, y: number, pickup: boolean) {
  a.block(b, x, y + .014, .005, .62, .028, .51, geloraCream);
  for (let j = 0; j < 3; j++) {
    const u = x - .183 + j * .172;
    const base = y + .028;
    const count = j === 1 ? 3 : 4;
    for (let n = 0; n < count; n++) {
      const p = locate(b, u, base + n * .021, .119);
      form(a, root, p[0], p[1], p[2], [[0,.045,.045],[.07,.064,.064]], n === 0 ? geloraFrame : geloraCeramic, 12);
      a.round(p[0], p[1] + .073, p[2], .065, .005, n % 2 ? geloraPink : geloraBody, 12);
    }
  }
  if (pickup) {
    // Wooden tasting paddles on a sanitizable service tray.
    a.block(b, x - .015, y + .031, -.126, .438, .020, .173, panMetal);
    for (let j = 0; j < 7; j++) {
      const u = x - .148 + .043 * j;
      const handle = paint(0xc99a65, Finish.wood, .67);
      a.tube(locate(b, u, y + .049, -.165), locate(b, u + .017, y + .054, -.089), .005, handle, 5);
      a.oval(...locate(b, u + .018, y + .055, -.076), .014, .007, .018, handle, 8, 4);
    }
  } else {
    a.block(b, x + .053, y + .063, -.123, .33, .07, .14, geloraFrame);
    for (let j = 0; j < 2; j++) {
      const p = locate(b, x + .128 - j * .148, y + .074, -.123);
      const wafer = paint(j ? 0xc3975c : 0xd2a16a, Finish.wood, .67);
      form(a, root, p[0], p[1], p[2], [[0,.014,.014],[.143,.047,.047],[.158,.048,.048]], wafer, 10);
      for (let k = 0; k < 3; k++) a.round(p[0], p[1] + .057 + k * .038, p[2],
        .027 + k * .010, .005, paint(0x9d6a45, Finish.wood, .74), 10);
    }
  }
}
