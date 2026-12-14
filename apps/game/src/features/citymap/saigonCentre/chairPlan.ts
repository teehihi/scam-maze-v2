// Offsets at the chair centres. The same transforms position the joinery
// and the guest, including turned chairs and the two alcove orientations.
export type ChairSite = { u: number; v: number; angle: number; top: number };
export function teaChair(id: number, j: number, side: number, width: number): ChairSite {
  const communal = width > 4,
    pairs = communal ? 7 : 2;
  return {
    u: (communal ? width - 1.259 : 1.287) * ((j + 0.5) / pairs - 0.5),
    v: side * ((communal ? 0.659 : 0.588) + ((j + id + side + 1) % 3) * 0.032),
    angle: (side === -1 ? Math.PI : 0) + Math.sin(j * 17 + id) * 0.095,
    top: 0.507,
  };
}
export function dinerChair(n: number, m: number, k: number): ChairSite {
  const angled = k < 0 && m === 1 && n % 3 === 2;
  return {
    u: m * 0.353,
    v: k * (angled ? 0.708 : 0.642),
    angle: (k < 0 ? Math.PI : 0) + (angled ? -0.09 : 0),
    top: 0.479,
  };
}
export function alcoveSpin(n: number) {
  const side = n < 4 ? -1 : 1;
  return (n % 5 < 2 ? side : -side) * Math.PI * 0.5 - 1.452;
}
export function alcoveChair(n: number, k: number): ChairSite {
  const angle = alcoveSpin(n) + (k * Math.PI * 2) / (4 + (n % 2)) + 0.262;
  return { u: 1.038 * Math.sin(angle), v: 1.038 * Math.cos(angle), angle, top: 0.492 };
}
