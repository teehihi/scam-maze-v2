import { Atelier, black, light, locate, paint, Finish, type Skin } from './atelier';
import type { Deck } from './plan';
import { form } from './forms';
import type { Space } from './programme';
import type { Scheme } from './shopStyles';

const soft = light(0xffedce, 1.81);
const cool = light(0xe6eff7, 2.16);
const rail = paint(0x222125, Finish.enamel, 0.55);

// Overhead mechanical grid and light bars fit beneath the existing slab.
// A separate shop downlight rig is built only for a resident near sector.
export function familyCeiling(a: Atelier, d: Deck, s: Space, st: Scheme) {
  const sports = s.use === 'sport' || s.use === 'shoes';
  const toys = s.use === 'toys';
  if (!sports && !toys && s.use !== 'home' && s.use !== 'bedding') return false;
  const b = s.front,
    w = b.width,
    l = s.depth,
    h = d.soffit;
  a.block(b, 0, h - 0.059, l * 0.5, w - 0.115, 0.114, l - 0.145, st.ceiling);
  const channels = Math.max(1, Math.round(w / 3.14));
  const count = Math.max(2, Math.round(l / 2.34));
  const metal: Skin = sports ? rail : st.trim;
  // Two exposed ducts are hung over the running floor. Light tracks cross
  // underneath them, and pairs of spots are aimed out at each display wall.
  if (sports) {
    for (const k of [-1, 1]) {
      const off = k * w * 0.264;
      a.tube(locate(b, off, h - 0.271, 0.206), locate(b, off, h - 0.271, l - 0.159), 0.122, black, 10);
      for (let j = 1; j <= count; j++) {
        const z = (l * j) / (count + 1);
        a.tube(locate(b, off, h - 0.271, z - 0.021), locate(b, off, h - 0.271, z + 0.021), 0.134, 0x635e5c, 10);
        a.block(b, off, h - 0.412, z, w * 0.153, 0.024, 0.042, black);
      }
    }
  } else {
    // Recessed cove with a shadow gap around the outside edge.
    a.block(b, 0, h - 0.179, l / 2, w - 1.089, 0.115, l - 1.037, st.ceiling);
    for (const k of [-1, 1]) {
      a.block(b, k * (w / 2 - 0.47), h - 0.123, l / 2, 0.089, 0.024, l - 0.859, soft);
      a.block(b, 0, h - 0.123, l / 2 + k * (l / 2 - 0.47), w - 1.032, 0.024, 0.089, soft);
    }
  }
  const y = h - (sports ? 0.478 : 0.264);
  for (let j = 0; j < count; j++) {
    const v = 0.823 + ((l - 1.646) * j) / (count - 1);
    a.block(b, 0, y, v, w - 0.622, 0.052, 0.067, metal);
    for (const k of [-1, 1]) {
      if (sports) a.block(b, k * (w * 0.5 - 0.465), h - 0.301, v, 0.028, 0.372, 0.034, black);
      for (let i = 0; i < channels; i++) {
        const u = w * ((i + 0.5) / channels - 0.5);
        const tip = locate(b, u + k * 0.214, y - 0.246, v + (j % 2 ? 0.099 : -0.099));
        a.tube(locate(b, u + k * 0.118, y, v), tip, 0.057, rail, 7, 0.081);
        a.tube(tip, [tip[0], tip[1] - 0.017, tip[2]], 0.079, sports ? cool : soft, 7);
      }
    }
  }
  if (sports) {
    // The open frame follows the entrance and the two main runs of track.
    for (const k of [-1, 1]) {
      const off = k * Math.min(w * 0.308, 4.68);
      a.block(b, off, y - 0.055, l / 2, 0.089, 0.048, l - 1.36, rail);
      a.block(b, off, y - 0.082, l / 2, 0.059, 0.014, l - 1.41, cool);
    }
    if (s.id === 'L3-28') {
      // The two bell pendants flank the training display. Viewed through
      // the entrance, three lines meet above the centre of the plinth.
      const centre = 2.5475;
      const copper = paint(0xb0874f, Finish.steel, 0.4, 0.5);
      for (const k of [-1, 1]) {
        for (const v of [3.3, 5.95]) {
          const u = v < 4 ? k * 3.56 : centre + k * 1.94;
          const h0 = y - (v < 4 ? 0.724 : 1.017);
          a.tube(locate(b, u, h - 0.123, v), locate(b, u, h0 + 0.187, v), 0.011, rail, 6);
          form(
            a,
            b,
            u,
            h0,
            v,
            [
              [0, 0.174, 0.174],
              [0.102, 0.161, 0.161],
              [0.178, 0.093, 0.093],
              [0.207, 0.03, 0.03],
            ],
            copper,
            14,
          );
          a.round(...locate(b, u, h0 - 0.013, v), 0.165, 0.029, soft, 14);
        }
        for (let j = 0; j < 3; j++) {
          const z = 4.966 + j * 0.325;
          const start = locate(b, centre, y - 0.676, z),
            end = locate(b, centre + 2.12 * k, y - 0.676, z - 1.02);
          a.beam(start, end, 0.108, 0.091, rail);
          start[1] -= 0.056;
          end[1] -= 0.056;
          a.beam(start, end, 0.074, 0.027, cool);
          if (j !== 1)
            a.tube(
              locate(b, centre + 2.12 * k, y - 0.676, z - 1.02),
              locate(b, centre + 2.12 * k, h - 0.13, z - 1.02),
              0.009,
              rail,
              5,
            );
        }
      }
    }
  } else if (toys) {
    const skins = [0xdd9943, 0x437c82, 0xd16248];
    for (let j = 0; j < 3; j++) {
      const u = (j - 1) * w * 0.218,
        v = l * 0.364 + (j % 2) * 0.63;
      const p = locate(b, u, y - 0.415, v);
      const r = Math.min(w * 0.094, 0.942);
      for (const k of [-1, 1])
        a.tube(locate(b, u + (k * r) / 2, h - 0.22, v), locate(b, u + (k * r) / 2, y - 0.413, v), 0.012, black, 5);
      a.round(...p, r, 0.126, skins[j], 24);
      a.round(p[0], p[1] - 0.067, p[2], r - 0.084, 0.015, soft, 24);
    }
  }
  return true;
}
