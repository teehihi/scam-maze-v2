import { Atelier, axis, brass, Finish, locate, paint, steel, type Skin, type V3 } from './atelier';
import { form } from './forms';

const porcelain = paint(0xe2cfb5, Finish.enamel, 0.38);
const leather = paint(0x341f20, Finish.enamel, 0.32, 0.08);
const buckle = steel(0xe9bf72, 0.212);
const textile = (rgb: number) => paint(rgb, Finish.textile, 0.69);
const tau = Math.PI * 2;

type Ring = [height: number, width: number, depth: number, x: number, z: number, pleat?: number, tilt?: number];

function normal(l: V3, r: V3, d: V3, u: V3): V3 {
  const x = u[0] - d[0],
    y = u[1] - d[1],
    z = u[2] - d[2];
  const a = r[0] - l[0],
    b = r[1] - l[1],
    c = r[2] - l[2];
  const nx = y * c - z * b,
    ny = z * a - x * c,
    nz = x * b - y * a;
  const size = Math.hypot(nx, ny, nz) || 1;
  return [nx / size, ny / size, nz / size];
}

/** Smooth offset cross sections. Tilt the hem and shoulders independently
 * and gradually gather the fabric at the waist. All dimensions in metres. */
function tailor(a: Atelier, sections: Ring[], skin: Skin, n = 16, folds = 0, spin = 0) {
  const cs = Math.cos(spin),
    sn = Math.sin(spin);
  const rings = sections.map(([h, w, d, x, z, pleat = 0, tilt = 0]) =>
    Array.from({ length: n }, (_, i): V3 => {
      const t = (tau * i) / n;
      const f = 1 + pleat * Math.sin(folds * t + h * 0.7);
      const dx = w * Math.cos(t) * f,
        dz = d * Math.sin(t) * f;
      return [
        x + cs * dx + sn * dz,
        h + tilt * Math.cos(t) + pleat * 0.056 * Math.cos(folds * t),
        z + cs * dz - sn * dx,
      ];
    }),
  );
  const normals = rings.map((r, j) =>
    r.map((_, i) =>
      normal(
        r[(i + n - 1) % n],
        r[(i + 1) % n],
        rings[Math.max(0, j - 1)][i],
        rings[Math.min(j + 1, rings.length - 1)][i],
      ),
    ),
  );
  for (let j = 1; j < rings.length; j++) {
    const p = rings[j - 1],
      q = rings[j],
      l = normals[j - 1],
      h = normals[j];
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      a.quad(
        p[k],
        p[i],
        q[i],
        q[k],
        skin,
        [i / n, sections[j - 1][0], (i + 1) / n, sections[j][0]],
        l[k],
        l[i],
        h[i],
        h[k],
      );
    }
  }
  return rings;
}

/** Locate the two sides of a pattern on the sewn shell. The lateral value
 * runs from -1 to 1 across its front, even as the mannequin leans or twists. */
function facing(a: Atelier, rings: V3[][], sections: Ring[]) {
  const n = rings[0].length;
  function at(y: number, u: number, relief: number): V3 {
    const j = sections.findIndex(([h], i) => i > 0 && h >= y);
    const t = (y - sections[j - 1][0]) / (sections[j][0] - sections[j - 1][0]);
    const col = n * (0.5 + Math.acos(-u) / tau);
    const i = Math.floor(col);
    const between = (r: V3[], k: number) => r[i][k] + (r[(i + 1) % n][k] - r[i][k]) * (col - i);
    const interp = (k: number) => between(rings[j - 1], k) * (1 - t) + between(rings[j], k) * t;
    return [interp(0), interp(1), interp(2) - relief];
  }
  function strip(rows: [number, number, number][], fabric: Skin, relief = 0.005, piped = false) {
    let prev: V3[] | undefined;
    for (const [y, l, r] of rows) {
      const line = Array.from({ length: 5 }, (_, i) => at(y, l + (r - l) * i * 0.25, relief));
      if (prev) {
        for (let i = 0; i < 4; i++) a.quad(prev[i], prev[i + 1], line[i + 1], line[i], fabric);
        if (piped) a.tube(prev[4], line[4], 0.0027, buckle, 6);
      }
      prev = line;
    }
  }
  return { at, strip };
}

export const collectionColours = [0x192e46, 0xa22535, 0xb3814e, 0xf2dcc1, 0x666f54, 0x195952];
const armPose = [0, 1, 2, 3, 2, 1];
const turns = [0.35, -0.28, -0.41, 0.29, 0.17, -0.22];
const offsets = [-0.018, 0.038, -0.031, -0.039, 0.027, 0.036];

function boot(a: Atelier, x: number, z: number, angle: number, dress: boolean, tone: Skin) {
  const b = axis(x, z, angle);
  const heel = dress ? 0.038 : 0.018;
  // Flatten the heel and toe against a single datum. The ankle enters the
  // boot, unlike a separate oval hovering in front of the shin.
  const sole = paint(0x201719, Finish.enamel, 0.41);
  form(
    a,
    b,
    0,
    0,
    0.014,
    [
      [0, 0.044, 0.046],
      [heel, 0.043, 0.048],
    ],
    sole,
    12,
    0.65,
  );
  form(
    a,
    b,
    0,
    0,
    -0.102,
    [
      [0, 0.046, 0.08],
      [0.012, 0.05, 0.081],
    ],
    sole,
    14,
    0.8,
  );
  form(
    a,
    b,
    0,
    0,
    0,
    [
      [0.012, 0.049, 0.082, 0, -0.103],
      [heel + 0.002, 0.054, 0.121, 0, -0.061],
      [0.05, 0.052, 0.113, 0, -0.055],
      [0.076, 0.048, 0.079, 0, -0.02],
      [0.101, 0.039, 0.055, 0, 0],
      [dress ? 0.151 : 0.126, 0.04, 0.046, 0, 0.004],
    ],
    tone,
    16,
    0.8,
  );
  form(
    a,
    b,
    0,
    dress ? 0.137 : 0.114,
    0.004,
    [
      [0, 0.041, 0.048],
      [0.012, 0.041, 0.048],
    ],
    dress ? buckle : leather,
    12,
    1,
    false,
  );
  if (!dress)
    for (let j = 0; j < 3; j++) a.block(b, 0, 0.071 + 0.005 * j, -0.099 + 0.012 * j, 0.063, 0.006, 0.007, leather);
  a.shade(b, 0, -0.007, -0.055, 0.18, 0.344, 0.42);
}

function legs(a: Atelier, style: number, fabric: Skin, dress: boolean, shift: number) {
  const leading = style % 2 === 1 ? -1 : 1;
  const wide = style === 4;
  const stance = [0.127, 0.088, 0.142, 0.112, 0.093, 0.105][style];
  for (const k of [-1, 1]) {
    const front = k === leading;
    const ankle = k * stance + shift * 0.23 + (front ? -0.025 * k : 0);
    const z = front ? -0.054 : 0.067;
    const knee = k * 0.082 + shift * 0.61;
    const bend = dress || style === 2 ? (front ? -0.031 : 0.009) : front ? -0.071 : -0.003;
    const hip = k * 0.076 + shift;
    boot(
      a,
      ankle,
      z,
      -k * (front ? 0.112 : 0.24),
      dress,
      style === 1 ? leather : paint(0x241c20, Finish.enamel, 0.216),
    );
    if (dress) {
      // End the mould inside the hem. A full hidden thigh would emerge
      // through the innermost valley of the pleats on a bent knee.
      const exposed: Ring[] = [
        [0.103, 0.029, 0.037, ankle, z],
        [0.194, 0.032, 0.037, ankle, z],
        [0.309, 0.049, 0.052, (ankle + knee) / 2, (z + bend) * 0.5 + 0.022],
        [0.379, 0.053, 0.057, (ankle + knee) / 2, bend + 0.025],
        [0.48, 0.045, 0.052, knee, bend],
        [0.521, 0.051, 0.064, knee, bend - 0.007],
        [0.58, 0.062, 0.07, knee, bend],
        [0.639, 0.064, 0.072, knee, bend * 0.56],
      ];
      tailor(a, exposed.slice(0, style === 5 ? 3 : style === 1 ? 5 : 8), porcelain, 12);
    } else {
      tailor(
        a,
        [
          [0.077, 0.077, 0.082, ankle, z - 0.012, 0.021],
          [0.11, 0.079, 0.086, ankle, z - 0.009, 0.039, -k * 0.009],
          [0.164, 0.07, 0.072, ankle, z, 0.024, k * 0.009],
          [0.302, 0.073, 0.077, (ankle + knee) / 2, (z + bend) * 0.5 + 0.012, 0.018],
          [0.454, 0.072, 0.078, knee, bend + 0.009, 0.02],
          [0.489, 0.071, 0.077, knee, bend, 0.054, k * 0.008],
          [0.521, 0.076, 0.08, knee, bend - 0.005, 0.023],
          [0.666, 0.083, 0.092, knee, bend * 0.71, 0.012],
          [0.847, 0.095, 0.104, hip, 0, 0.012],
          [0.968, 0.091, 0.107, hip, 0],
        ]
          .filter(([height]) => style !== 2 || height <= 0.666)
          .map(
            ([y, w, d, x, z, f, t]): Ring => [
              y,
              w + (wide ? 0.02 : style === 2 ? -0.01 : 0),
              d + (wide ? 0.014 : style === 2 ? -0.014 : 0),
              x,
              z,
              f,
              t,
            ],
          ),
        fabric,
        16,
        5,
      );
    }
  }
}

function skirt(a: Atelier, style: number, shift: number, skin: Skin) {
  const full = style === 1,
    long = style === 5;
  const y = long ? 0.171 : full ? 0.353 : 0.544;
  const hem = long ? 0.282 : full ? 0.323 : 0.21;
  const length = full ? 0.19 : 0.179;
  const tilt = full ? 0.036 : long ? -0.046 : -0.018;
  const spread = full ? 0.113 : 0.062;
  tailor(
    a,
    [
      [y, hem, length, -shift * 0.38, -0.012, spread, tilt],
      [y + 0.024, hem - 0.004, length - 0.003, -shift * 0.366, -0.012, spread, tilt],
      [0.642, full ? 0.223 : 0.194, 0.144, shift * 0.6, -0.009, spread * 0.64, tilt * 0.3],
      [0.858, 0.182, 0.114, shift, 0.002, 0.028, tilt * 0.2],
      [0.933, 0.167, 0.113, shift, 0.001, 0.017],
      [1.052, 0.121, 0.088, shift * 0.66, 0.001, 0.011],
    ],
    skin,
    48,
    11,
  );
  tailor(
    a,
    [
      [y - 0.002, hem + 0.002, length + 0.001, -shift * 0.38, -0.012, spread, tilt],
      [y + 0.009, hem + 0.001, length + 0.001, -shift * 0.38, -0.012, spread, tilt],
    ],
    full ? textile(0xd47c64) : brass,
    48,
    11,
  );
}

function head(a: Atelier, style: number, offset: number) {
  const angle = turns[style];
  const topX = offset + 0.012 * Math.sin(angle);
  tailor(
    a,
    [
      [1.369, 0.061, 0.063, offset, 0.006],
      [1.457, 0.044, 0.047, offset, 0.003],
      [1.53, 0.047, 0.051, topX, 0.005],
      [1.58, 0.058, 0.051, topX, 0.003],
    ],
    porcelain,
    14,
  );
  // Satin display heads have a continuous jawline and a flat eye plane.
  const ring = (y: number, w: number, d: number, v: number): Ring => [
    y,
    w,
    d,
    topX + Math.sin(angle) * v,
    v * Math.cos(angle),
  ];
  tailor(
    a,
    [
      ring(1.501, 0.014, 0.015, -0.06),
      ring(1.509, 0.033, 0.04, -0.037),
      ring(1.536, 0.058, 0.065, -0.019),
      ring(1.566, 0.073, 0.084, -0.006),
      ring(1.61, 0.084, 0.097, 0.001),
      ring(1.65, 0.084, 0.099, 0.004),
      ring(1.684, 0.079, 0.09, 0.009),
      ring(1.716, 0.064, 0.078, 0.013),
      ring(1.739, 0.04, 0.054, 0.013),
      ring(1.749, 0.018, 0.027, 0.013),
      ring(1.751, 0.001, 0.001, 0.013),
    ],
    porcelain,
    20,
    0,
    angle,
  );
  const b = axis(topX, 0, angle);
  for (const k of [-1, 1]) {
    a.oval(...locate(b, k * 0.078, 1.595, 0.008), 0.011, 0.026, 0.018, porcelain, 8, 5, angle);
    if (style === 1 || style === 5) {
      a.oval(...locate(b, k * 0.083, 1.575, 0.008), 0.009, 0.009, 0.009, buckle);
      a.oval(...locate(b, k * 0.083, 1.551, 0.008), 0.008, 0.017, 0.008, 0xe9c58d);
    }
  }
}

function torso(a: Atelier, style: number, shift: number, offset: number, cloth: Skin, dress: boolean) {
  const suit = style === 0,
    trench = style === 2,
    silk = style === 5;
  const broad = suit || trench;
  const shoulder = broad ? 0.212 : 0.176;
  const length = trench ? 0.901 : style === 4 ? 0.957 : 0.796;
  const waist = dress ? 0.123 : broad ? 0.157 : 0.139;
  const tilt = shift * 0.36;
  const lining = style === 3 ? textile(0x37382f) : cloth;
  const collar = textile(suit ? 0xe6e0d4 : trench ? 0x282022 : 0xe4cea2);
  if (trench)
    tailor(
      a,
      [
        [0.592, 0.254, 0.164, shift * 0.55, -0.009, 0.057, 0.016],
        [0.858, 0.211, 0.147, shift, 0.001, 0.038, 0.009],
        [1.043, 0.16, 0.113, shift * 0.67, 0, 0.026],
      ],
      cloth,
      28,
      7,
    );
  const sections: Ring[] = [
    // Tuck the blouse and skirt into the same belt. Avoid a second bodice
    // surface emerging through the pleats below it.
    [
      dress ? 1.035 : length,
      dress ? 0.125 : 0.19,
      dress ? 0.091 : 0.124,
      shift * (dress ? 0.69 : 1),
      0,
      0.014,
      -tilt,
    ],
    [
      dress ? 1.044 : 0.978,
      dress ? 0.124 : 0.179,
      dress ? 0.09 : 0.119,
      shift * (dress ? 0.68 : 0.89),
      0.001,
      0.012,
      -tilt,
    ],
    [1.056, waist, dress ? 0.093 : 0.113, shift * 0.65, 0, 0.023, -tilt],
    [1.117, waist + 0.003, dress ? 0.092 : 0.11, shift * 0.4, 0, 0.014],
    [1.219, waist + 0.021, 0.11, offset * 0.45, -0.007, 0.019],
    [1.297, shoulder * 0.852, 0.123, offset * 0.82, -0.015, 0.012, tilt],
    [1.339, shoulder * 0.869, 0.108, offset * 0.91, -0.009, 0.008, tilt],
    [1.401, shoulder, 0.084, offset, 0, 0, tilt],
    [1.43, shoulder * 0.79, 0.072, offset, 0.002, 0, tilt],
    [1.459, 0.067, 0.059, offset, 0],
    [1.458, 0.048, 0.049, offset, 0],
  ];
  const { at, strip } = facing(a, tailor(a, sections, lining, 24, 7), sections);
  if (dress || trench) {
    const belt = style === 5 ? buckle : leather;
    const w = waist + 0.011,
      d = (dress ? 0.094 : 0.113) + 0.008;
    tailor(
      a,
      [
        [1.039, w, d, shift * 0.68, 0, 0, -tilt],
        [1.081, w - 0.005, d - 0.003, shift * 0.56, 0, 0, -tilt],
      ],
      belt,
      22,
    );
    a.box(shift * 0.62, 1.061, -d, 0.059, 0.035, 0.011, brass);
    a.box(shift * 0.62, 1.061, -d - 0.007, 0.035, 0.021, 0.005, leather);
  }
  if (dress) {
    if (silk || style === 1) {
      strip(
        [
          [1.43, 0.22, 0.74],
          [1.401, 0.173, 0.573],
          [1.339, 0.027, 0.351],
          [1.297, -0.142, 0.093],
          [1.219, -0.563, -0.281],
          [1.151, -0.728, -0.506],
          [1.117, -0.79, -0.589],
          [1.077, -0.843, -0.612],
        ],
        cloth,
        0.006,
        true,
      );
    }
    if (style === 3) {
      tailor(
        a,
        [
          [1.425, 0.087, 0.078, offset, 0],
          [1.458, 0.061, 0.067, offset, 0],
          [1.487, 0.059, 0.058, offset, 0],
        ],
        lining,
      );
      for (let i = 0; i < 23; i++) {
        const t = (i / 22 - 0.5) * 2.48;
        const p: V3 = [offset + 0.103 * Math.sin(t), 1.435 - 0.084 * Math.cos(t), -0.118 * Math.cos(t) - 0.002];
        a.oval(...p, 0.007, 0.007, 0.007, 0xffdcab, 6, 4);
      }
    }
    return;
  }
  // Stitch the pocket flaps, contrast collar and folded lapels to the
  // silhouette of each jacket, including its off-centre waist and shoulders.
  const lapel = textile(suit ? 0x273d55 : trench ? 0xc9955c : 0x819070);
  strip(
    [
      [1.45, -0.61, 0.61],
      [1.43, -0.46, 0.46],
      [1.401, -0.36, 0.36],
      [1.339, -0.36, 0.36],
      [1.297, -0.34, 0.34],
      [1.219, -0.214, 0.214],
      [1.127, -0.067, 0.067],
    ],
    collar,
    0.004,
  );
  for (const k of [-1, 1]) {
    strip(
      [
        [1.452, 0.52 * k, 0.65 * k],
        [1.43, 0.27 * k, 0.61 * k],
        [1.401, 0.245 * k, 0.681 * k],
        [1.365, 0.292 * k, 0.52 * k],
        [1.354, 0.31 * k, 0.46 * k],
      ],
      lapel,
      0.009,
    );
    strip(
      [
        [1.397, 0.26 * k, 0.334 * k],
        [1.35, 0.297 * k, 0.842 * k],
        [1.339, 0.301 * k, 0.805 * k],
        [1.297, 0.274 * k, 0.58 * k],
        [1.219, 0.157 * k, 0.31 * k],
        [1.117, 0.02 * k, 0.116 * k],
      ],
      lapel,
      0.012,
    );
    if (suit) {
      strip(
        [
          [0.939, 0.355 * k, 0.824 * k],
          [0.911, 0.355 * k, 0.824 * k],
          [0.905, 0.407 * k, 0.781 * k],
        ],
        lapel,
        0.005,
      );
    }
    if (style !== 4 && (k === 1 || trench)) {
      for (let j = 0; j < 3; j++) {
        const p = at(1.1 - j * 0.074, trench ? k * 0.39 : 0, 0.003);
        a.oval(...p, 0.009, 0.009, 0.006, suit ? leather : buckle, 8, 4);
      }
    }
  }
  if (suit) {
    const wine = textile(0x742032);
    strip(
      [
        [1.403, -0.089, 0.089],
        [1.38, -0.05, 0.05],
        [1.339, -0.083, 0.083],
        [1.297, -0.102, 0.102],
        [1.219, -0.1, 0.1],
        [1.162, -0.034, 0.034],
      ],
      wine,
      0.011,
    );
    strip(
      [
        [1.322, 0.714, 0.729],
        [1.297, 0.593, 0.861],
      ],
      0xefe0c8,
      0.006,
    );
    strip(
      [
        [1.301, 0.558, 0.88],
        [1.29, 0.558, 0.88],
      ],
      lapel,
      0.01,
    );
  }
}

function armature(style: number, offset: number, dress: boolean, k: number) {
  const pose = armPose[style],
    bent = (pose === 1 && k === -1) || (pose === 2 && k === 1);
  const cross = pose === 3 && k === 1;
  const slope = k * offset * 0.42;
  const shoulder: V3 = [offset + k * (dress ? 0.162 : 0.193), 1.375 - slope, 0.004];
  const elbow: V3 = [
    k * (bent ? 0.328 : cross ? 0.243 : 0.25) + offset * 0.3,
    1.119 - slope,
    bent ? 0.022 : cross ? -0.044 : k * (style % 2 ? 0.027 : -0.013),
  ];
  const wrist: V3 = cross
    ? [0.048, 1.111, -0.172]
    : bent
      ? [k * 0.182, 1.013, -0.079]
      : [k * (0.24 + 0.012 * (style % 3)), 0.874 - slope, k > 0 ? -0.058 : -0.09];
  return { shoulder, elbow, wrist, cross, bent };
}

export function displayArm(style: number, k: number) {
  return armature(style, -offsets[style] * 0.62, style % 2 === 1, k);
}

function arms(a: Atelier, style: number, offset: number, cloth: Skin, dress: boolean) {
  for (const k of [-1, 1]) {
    const { shoulder, elbow, wrist, cross, bent } = armature(style, offset, dress, k);
    const joint = (t: number): V3 => elbow.map((v, i) => v + (wrist[i] - v) * t) as V3;
    const cap = style === 3 ? textile(0x37382f) : cloth;
    const sleeveless = style === 1 || style === 5;
    const skin = sleeveless ? porcelain : cap;
    a.oval(...shoulder, 0.067, 0.061, 0.073, skin, 14, 6);
    a.tube(shoulder, elbow, 0.065, skin, 12, sleeveless ? 0.039 : 0.052);
    a.oval(...elbow, sleeveless ? 0.039 : 0.052, 0.051, sleeveless ? 0.04 : 0.052, skin, 12, 6);
    a.tube(elbow, joint(0.33), sleeveless ? 0.039 : 0.052, skin, 11, sleeveless ? 0.041 : 0.054);
    a.tube(joint(0.33), joint(0.92), sleeveless ? 0.041 : 0.054, skin, 11, sleeveless ? 0.026 : 0.041);
    a.tube(joint(0.86), wrist, 0.03, porcelain, 10, 0.025);
    if (!sleeveless) a.tube(joint(0.84), joint(0.92), 0.044, style === 0 ? 0xf6e5c9 : cap, 12, 0.043);
    if (k === 1 && (style === 1 || style === 3 || style === 5))
      a.tube(joint(0.94), joint(0.984), 0.031, buckle, 12, 0.031);
    const palm: V3 = cross
      ? [-0.031, 1.103, -0.166]
      : bent
        ? [k * 0.145, 0.968, -0.096]
        : [wrist[0] + k * 0.003, wrist[1] - 0.063, wrist[2] - 0.022];
    a.tube(wrist, palm, 0.023, porcelain, 10, 0.027);
    a.oval(...palm, cross ? 0.038 : 0.024, cross ? 0.023 : 0.041, 0.027, porcelain, 9, 5);
    const thumb: V3 = [palm[0] - k * 0.022, palm[1] + 0.017, palm[2] - 0.022];
    a.oval(...thumb, 0.011, 0.028, 0.011, porcelain, 8, 4);
    for (let finger = 0; finger < 4; finger++) {
      const t = (finger - 1.5) * 0.011;
      const x = palm[0] - k * 0.005;
      const base: V3 = cross ? [x - 0.014, palm[1] + t, palm[2]] : [x, palm[1] - 0.018, palm[2] + t];
      const len = 0.051 + 0.008 * (1 - Math.abs(finger - 1.4));
      const end: V3 = cross
        ? [base[0] - len, base[1] - 0.014, base[2] + 0.018]
        : [x - 0.012 * k, base[1] - len, base[2] + 0.004];
      a.tube(base, end, 0.007, porcelain, 6, 0.0055);
    }
  }
}

/** Six looks for the atrium-facing GENT vitrines. Feet share the y=0 datum. */
export function windowModel(a: Atelier, style: number, palette?: { body: number; trousers: number }) {
  const shift = offsets[style],
    offset = -shift * 0.62;
  const dress = style % 2 === 1;
  const cloth = textile(palette?.body ?? collectionColours[style]);
  if (dress) skirt(a, style, shift, cloth);
  legs(a, style, textile(palette?.trousers ?? (style === 2 ? 0x3c3633 : style === 4 ? 0xd0bda4 : 0x182736)), dress, shift);
  torso(a, style, shift, offset, cloth, dress);
  head(a, style, offset);
  arms(a, style, offset, cloth, dress);
}
