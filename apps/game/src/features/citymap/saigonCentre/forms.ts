import { Atelier, locate, type Skin, type V3 } from './atelier';
import { point, type Bay } from './geometry';

type Profile = readonly [height: number, xRadius: number, zRadius: number, shiftX?: number, shiftZ?: number];
const tau = Math.PI * 2;
const power = (x: number, n: number) => Math.sign(x) * Math.abs(x) ** n;

/** A shaped cross-section with separate radii and independently offset rings.
 * Useful for draped fabric, flared crockery and rounded leather panels. */
export function form(
  a: Atelier,
  b: Bay,
  u: number,
  y: number,
  v: number,
  sections: readonly Profile[],
  skin: Skin,
  count = 10,
  exponent = 1,
  caps = true,
) {
  const at = (s: Profile, i: number): V3 => {
    const t = (i * tau) / count;
    return locate(
      b,
      u + (s[3] ?? 0) + s[1] * power(Math.cos(t), exponent),
      y + s[0],
      v + (s[4] ?? 0) + s[2] * power(Math.sin(t), exponent),
    );
  };
  for (let j = 1; j < sections.length; j++) {
    const l = sections[j - 1],
      h = sections[j];
    for (let i = 0; i < count; i++) {
      const q = (i + 1) % count;
      a.quad(at(l, q), at(l, i), at(h, i), at(h, q), skin, [i / count, l[0], (i + 1) / count, h[0]]);
    }
  }
  if (caps)
    for (const low of [true, false]) {
      const s = sections[low ? 0 : sections.length - 1];
      if (Math.min(s[1], s[2]) < 0.0001) continue;
      const outline = Array.from({ length: count }, (_, i) => {
        const p = at(s, i);
        return [p[0], p[2]] as [number, number];
      });
      a.plane(outline, y + s[0], skin, [], low);
    }
}
export function arc(
  a: Atelier,
  b: Bay,
  u: number,
  y: number,
  v: number,
  w: number,
  h: number,
  rad: number,
  skin: Skin,
  parts = 8,
  phase = 0,
  span = Math.PI,
) {
  const pos = (i: number) => {
    const t = phase + (i * span) / parts;
    return locate(b, u + w * Math.cos(t), y + h * Math.sin(t), v);
  };
  for (let i = 0; i < parts; i++) a.tube(pos(i), pos(i + 1), rad, skin, 5, rad, false);
}
export function leaf(
  a: Atelier,
  b: Bay,
  u: number,
  y: number,
  v: number,
  length: number,
  width: number,
  top: number,
  curve: number,
  spin: number,
  skin: Skin,
) {
  const p = (f: number, side: number) => {
    const w = side * width * Math.sin(Math.PI * f);
    const [x, z] = point(
      b,
      u + Math.cos(spin) * length * f - Math.sin(spin) * w,
      v + Math.sin(spin) * length * f + Math.cos(spin) * w,
    );
    return [x, y + f * top + curve * f * (1 - f) * 4 - Math.abs(w) * 0.48, z] as V3;
  };
  for (const k of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const f = j / 3,
        t = (j + 1) / 3;
      a.quad(p(f, 0), p(t, 0), p(t, k), p(f, k), skin);
    }
}
export function random(seed: number) {
  let state = Math.imul(48271, seed) >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
