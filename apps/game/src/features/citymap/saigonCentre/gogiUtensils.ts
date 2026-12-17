import { axis, Finish, paint, type Atelier, type UV, type V3 } from './atelier';
import { form } from './forms';

const table = axis(0, 0);
// HAEMO STS304 Korean set: 210 mm spoon, 230 mm chopsticks.
// https://www.haemo316.com/bbs/board.php?bo_table=product1&lang=eng&wr_id=33
// Generic real-world sizing, not a verified GoGi supplier.
const spoonSteel = paint(0xc8cac7, Finish.gogiCutlery, .238, .92);
const stickSteel = paint(0xc6c9c7, Finish.gogiCutlery, .27, .93);
const bowlSteel = paint(0xc8cbc9, Finish.gogiCutleryBowl, .24, .93);
const bowlRim = paint(0xc8cbd0, Finish.gogiCutleryBowl, .177, .94);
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
  const tip = -.1365 + nudge, tail = .0935 + nudge;
  const y = (z: number) => .00211 + (.01665 - .00211) * (tail - z) / (tail - restZ);
  const p = (z: number, w: number, h: number): Section =>
    [z, x + toe * ((tail - z) / (tail - tip)) + .00045 * Math.sin((z - tip) * 13), y(z), w, h];
  stem(a, [
    p(tip, .00044, .00042), p(tip + .0014, .00088, .00057), p(tip + .011, .00104, .00064),
    p(-.067, .00143, .00077), p(restZ, .00158, .00083), p(.028, .00198, .00087),
    p(tail - .016, .00235, .00092), p(tail - .0026, .00231, .00086), p(tail - .0009, .00193, .00077),
    p(tail, .00082, .00055),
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
    const c = Math.cos(t), s = Math.sin(t), edge = .02156 + .0081 * Math.pow(r, 2.28);
    return [
      x + (.01765 + outer * .00032) * r * s * (.985 - .095 * c),
      edge + .00132 * r * c - outer * .00096,
      z + (.027 + outer * .00038) * r * c,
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
  const chart = ([u, , v]: V3): UV => [.5+(u-x)*21.7,.5+(v-z)*17];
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
  scoop(a, x + .0006, -.0965);
  // Rounded neck sweeps down from the pressed bowl to the wooden bridge,
  // flattening into a widened handle rather than a cylindrical rod.
  stem(a, [
    [-.0735, x + .00065, .02748, .0026, .00057],
    [-.0691, x + .0004, .02715, .00251, .00061],
    [-.063, x + .00012, .02468, .00248, .00072],
    [-.056, x - .00013, .02096, .00255, .00078],
    [restZ, x - .00035, .01669, .00284, .00089],
    [-.016, x - .00041, .01372, .0032, .00091],
    [.019, x + .00002, .00982, .00345, .00091],
    [.049, x + .00103, .00617, .00386, .00093],
    [.071, x + .00143, .00306, .00441, .00095],
    [.080, x + .00129, .0017, .00445, .00087],
    [.0841, x + .001, .00143, .00382, .00073],
    [.0857, x + .00087, .00125, .00281, .00065],
    [.0867, x + .00072, .00119, .00106, .00053],
  ], spoonSteel, .69);
  a.shade(table, x + .0012, -.0086, -.0965, .041, .065, .19);
  a.shade(table, x + .0014, -.0084, -.043, .016, .08, .189);
  a.shade(table, x + .0013, -.0082, .066, .0115, .055, .355);
}
