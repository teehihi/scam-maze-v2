import { axis, Finish, paint, type Atelier, type UV, type V3 } from './atelier';
import { form } from './forms';

const table = axis(0, 0);
const spoonSteel = paint(0xc4c7c5, Finish.gogiCutlery, .27, .91);
const stickSteel = paint(0xbfc4c3, Finish.gogiCutlery, .33, .92);
const bowlSteel = paint(0xc3c6c4, Finish.gogiCutleryBowl, .282, .91);
const bowlRim = paint(0xc0c4c5, Finish.gogiCutleryBowl, .196, .93);
const oiledRest = paint(0x674630, Finish.wood, .73);
const tau = 2 * Math.PI;
const restZ = -.041;
const restTop = .014;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function cross(a: V3, b: V3): V3 {
  const n: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n) || 1;
  return [n[0] / length, n[1] / length, n[2] / length];
}
const signedPow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);

type Section = readonly [z: number, x: number, y: number, halfWidth: number, halfThickness: number];

// Pressed flat stock with eased edges and radiused ends. A shallow tilt
// supports the tools on the rest at one end and the table at the handle.
function stem(a: Atelier, profile: readonly Section[], skin: typeof spoonSteel, squareness: number) {
  const sides = 20, start = profile[0][0], end = profile[profile.length - 1][0];
  const v = (i: number) => (profile[i][0] - start) / (end - start);
  function vertex(i: number, j: number): V3 {
    const [z, x, y, w, h] = profile[i];
    const t = j / sides * tau;
    return [x + w * signedPow(Math.cos(t), squareness), y + h * signedPow(Math.sin(t), squareness), z];
  }
  const normal = (i: number, j: number): V3 =>
    cross(sub(vertex(i, j + 1), vertex(i, j - 1)),
      sub(vertex(Math.min(i + 1, profile.length - 1), j), vertex(Math.max(i - 1, 0), j)));
  for (let i = 1; i < profile.length; i++) for (let j = 0; j < sides; j++) {
    // The chart wraps the entire rounded cross-section. Long brush strokes
    // follow the cutting/grain direction rather than world position.
    const x = j / sides, q = (j + 1) / sides;
    a.quad(vertex(i - 1, j), vertex(i - 1, j + 1), vertex(i, j + 1), vertex(i, j), skin,
      [x, v(i - 1), q, v(i)],
      normal(i - 1, j), normal(i - 1, j + 1), normal(i, j + 1), normal(i, j));
  }
  for (const [i, side] of [[0, -1], [profile.length - 1, 1]]) {
    const [z, x, y] = profile[i];
    const vertices = Array.from({ length: sides + 1 }, (_, j): V3 => j === sides ? [x, y, z] : vertex(i, j));
    const normals = vertices.map((): V3 => [0, 0, side]);
    const tris = vertices.slice(0, sides).flatMap((_, j) => side > 0
      ? [sides, j, (j + 1) % sides] : [sides, (j + 1) % sides, j]);
    const chart = vertices.map(([u, v]): UV => [.5+(u-x)*110, .5+(v-y)*280]);
    a.retailMesh(vertices, normals, tris, skin, [0, 0, 0], 0, chart);
  }
}

function stick(a: Atelier, x: number, toe: number, nudge: number) {
  const tip = -.131 + nudge, tail = .092 + nudge;
  const y = (z: number) => .00211 + (.01665 - .00211) * (tail - z) / (tail - restZ);
  const p = (z: number, w: number, h: number): Section =>
    [z, x + toe * ((tail - z) / (tail - tip)) + .00045 * Math.sin((z - tip) * 13), y(z), w, h];
  stem(a, [
    p(tip, .00058, .00047), p(tip + .0014, .00108, .00067), p(tip + .011, .00116, .00074),
    p(-.067, .00165, .00083), p(restZ, .00187, .00092), p(.028, .00236, .00112),
    p(tail - .017, .00271, .00114), p(tail - .002, .00267, .00114), p(tail, .00162, .00085),
  ], stickSteel, .56);
  // Diffused occlusion follows the whole stick; strongest where the
  // radius eases down toward the table.
  a.shade(table, x + toe * .69, -.0085, -.07 + nudge, .012, .112, .17);
  a.shade(table, x + toe * .18, -.0083, .056 + nudge, .0072, .095, .346);
}

function scoop(a: Atelier, x: number, z: number) {
  const count = 48;
  // A slightly asymmetric oval (broader at the front, tighter at the neck).
  // Profile depth is 6.6 mm; the underside follows the same draw so this
  // is pressed sheet, not a solid pebble with a concavity painted on.
  const point = (r: number, t: number, outer: number): V3 => {
    const c = Math.cos(t), s = Math.sin(t), edge = .02215 + .00664 * Math.pow(r, 2.28);
    return [
      x + (.0208 + outer * .0004) * r * s * (.985 - .137 * c),
      edge + .00184 * r * c - outer * .00112,
      z + (.031 + outer * .00042) * r * c,
    ];
  };
  const normal = (r: number, t: number, outer: number): V3 => {
    const dr = sub(point(r + .003, t, outer), point(Math.max(.00005, r - .003), t, outer));
    const dt = sub(point(r, t + .008, outer), point(r, t - .008, outer));
    const n = cross(dr, dt);
    return outer ? [-n[0], -n[1], -n[2]] : n;
  };
  // Stamp-aligned planar unwrap makes the brushing run uninterrupted from
  // the well toward the neck instead of spiralling around surface rings.
  const chart = ([u, , v]: V3): UV => [.5+(u-x)*18.5,.5+(v-z)*14.9];
  const rings = [.083, .253, .438, .599, .727, .821, .899, .958, .984, 1];
  for (const outer of [0, 1]) {
    const fan: V3[] = [point(0, 0, outer)];
    for (let j = 0; j < count; j++) fan.push(point(rings[0], j / count * tau, outer));
    const indices = Array.from({ length: count }, (_, j) =>
      outer ? [0, 1 + (j + 1) % count, 1 + j] : [0, 1 + j, 1 + (j + 1) % count]).flat();
    const fanNormals=[normal(.002, 0, outer),
      ...Array.from({length:count},(_,j)=>normal(rings[0],j/count*tau,outer))];
    a.retailMesh(fan, fanNormals, indices, bowlSteel, [0, 0, 0], 0, fan.map(chart));
    for (let k = 1; k < rings.length; k++) for (let j = 0; j < count; j++) {
      const r = rings[k - 1], s = rings[k], t = j / count * tau, u = (j + 1) / count * tau;
      const pts = [point(r, t, outer), point(s, t, outer), point(s, u, outer), point(r, u, outer)] as const;
      const ns = [normal(r, t, outer), normal(s, t, outer), normal(s, u, outer), normal(r, u, outer)] as const;
      if (outer) a.quad(pts[3], pts[2], pts[1], pts[0], bowlSteel, undefined, ns[3], ns[2], ns[1], ns[0],
        [chart(pts[3]), chart(pts[2]), chart(pts[1]), chart(pts[0])]);
      else a.quad(...pts, bowlSteel, undefined, ...ns, [chart(pts[0]), chart(pts[1]), chart(pts[2]), chart(pts[3])]);
    }
  }
  for (let j = 0; j < count; j++) {
    const t = j / count * tau, u = (j + 1) / count * tau;
    const n: V3 = [Math.sin(t), .23, Math.cos(t)], m: V3 = [Math.sin(u), .23, Math.cos(u)];
    a.quad(point(1, u, 0), point(1, t, 0), point(1, t, 1), point(1, u, 1), bowlRim,
      [t / tau, 0, u / tau, .001], m, n, n, m);
  }
}

export function gogiUtensils(a: Atelier) {
  form(a, table, .151, 0, restZ, [
    [.0003, .0371, .0099], [.0021, .0401, .0113], [.011, .0401, .0113],
    [restTop, .0372, .0096],
  ], oiledRest, 24, .33);
  a.shade(table, .151, -.008, restZ, .105, .048, .47);
  stick(a, .128, -.0017, -.004);
  stick(a, .142, .0008, .0016);

  const x = .1765;
  scoop(a, x + .0006, -.109);
  // Rounded neck sweeps down from the pressed bowl to the wooden bridge,
  // flattening into a widened handle rather than a cylindrical rod.
  stem(a, [
    [-.082, x + .00065, .02745, .0034, .00062],
    [-.074, x + .00018, .02592, .00287, .00073],
    [-.062, x - .00013, .02165, .00262, .00093],
    [restZ, x - .00028, .01675, .00325, .00103],
    [-.002, x - .00035, .01248, .00388, .00104],
    [.046, x + .00138, .00713, .00478, .00113],
    [.076, x + .00224, .00303, .0058, .00115],
    [.086, x + .00183, .00155, .00577, .00107],
    [.0905, x + .00133, .00142, .00443, .00082],
    [.093, x + .00098, .0013, .00175, .0006],
  ], spoonSteel, .69);
  a.shade(table, x + .0012, -.0086, -.111, .05, .073, .205);
  a.shade(table, x + .0014, -.0084, -.043, .016, .08, .189);
  a.shade(table, x + .0017, -.0082, .073, .014, .064, .395);
}
