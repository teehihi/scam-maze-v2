import { MathUtils, SkinnedMesh, Vector3, type BufferGeometry, type Object3D } from "three";

export const alexEmotions = ["joy", "sadness", "anger", "surprise"] as const;
export type AlexEmotion = typeof alexEmotions[number];
type Mix = Partial<Record<AlexEmotion, number>>;

/** A single mix drives the whole face. Optional overrides stagger the brow
 * and the cheek/lid beats relative to the corners of the mouth. */
export type AlexExpression = Mix & { brows?: Mix; cheeks?: Mix };

// Brow lift at inner and outer ends, gather, lid closure, cheek lift,
// corner rise and corner spread. Distances are millimetres in Alex's bind pose.
const shapes = {
  joy:      [.56, 1.14, -.24, .132, 2.06, 3.68, 2.65],
  sadness:  [3.65, -.83, 1.24, .085, -.62, -2.55, -.48],
  anger:    [-2.68, .31, 1.92, .18, .52, -1.28, -1.14],
  surprise: [3.95, 4.28, -.6, -.122, -.28, -.31, -1.47],
} as const;

function blend(mix: Mix) {
  const result = [0, 0, 0, 0, 0, 0, 0];
  let total = 0;
  for (const name of alexEmotions) {
    const amount = mix[name];
    if (!amount || amount < 0 || !Number.isFinite(amount)) continue;
    const weight = Math.min(1, amount);
    total += weight;
    shapes[name].forEach((v, j) => { result[j] += weight * v; });
  }
  return total > 1 ? result.map(v => v / total) : result;
}

const ramp = MathUtils.smoothstep;

// Both lip edges share one smooth displacement near the commissure.
// Keep the central seal, nose, bridge, eye sockets and head outline fixed.
function regions(x: number, y: number, z: number) {
  const u = Math.abs(x);
  // The highest lash root is just below 1625.1. Keep the skin under it
  // on the authored blink so a raised brow cannot pull away from the lashes.
  const ridge = ramp(y, 1625.2, 1633.8) * (1 - ramp(y, 1645, 1676))
    * ramp(u, 2, 10) * (1 - ramp(u, 53, 67)) * ramp(z, 111, 131);
  const outer = ramp(u, 12, 44);
  const cheek = ramp(y, 1557, 1583) * (1 - ramp(y, 1593, 1609))
    * ramp(u, 14, 31) * (1 - ramp(u, 43, 65)) * ramp(z, 130, 142);
  // Spread the visible edge sooner than the recessed lining. A continuous
  // field across the UV seam protects the lower arch and the inner lip fold.
  const rim = MathUtils.lerp(ramp(u, 20.5, 26.5), ramp(u, 9, 24), ramp(z, 145, 150));
  const corner = ramp(y, 1543, 1555) * (1 - ramp(y, 1563, 1578))
    * rim * (1 - ramp(u, 30, 55)) * ramp(z, 132, 142)
    * (1 - ramp(y, 1565, 1570) * (1 - ramp(u, 14, 20)));
  return [ridge * (1 - outer), ridge * outer, cheek, corner];
}

function field(geometry: BufferGeometry) {
  const position = geometry.attributes.position;
  const points = [];
  for (let i = 0; i < position.count; ++i) {
    const x = position.getX(i) * 1000, y = position.getY(i) * 1000, z = position.getZ(i) * 1000;
    if (y < 1532 || y > 1676 || z < 109 || Math.abs(x) > 67) continue;
    const mask = regions(x, y, z);
    if (!mask.some(Boolean)) continue;
    // Retain the original shading across UV seams. The local gradient
    // transports normals through the same smooth displacement as the skin.
    const diff = (a: number[], b: number[]) => a.map((v, j) => (v - b[j]) * 2);
    const dx = diff(regions(x + .25, y, z), regions(x - .25, y, z));
    const dy = diff(regions(x, y + .25, z), regions(x, y - .25, z));
    const dz = diff(regions(x, y, z + .25), regions(x, y, z - .25));
    points.push({ i, side: x < 0 ? 0 : 1, mask, dx, dy, dz });
  }
  return points;
}

function surface(mesh: SkinnedMesh) {
  const neutral = mesh.geometry;
  let points: ReturnType<typeof field> | undefined;
  // The speech rig selects a corrected jaw target only while speaking.
  // Track each input separately, including the sub-threshold lining tint.
  const copies = new Map<BufferGeometry, { geometry: BufferGeometry; color: unknown }>();
  let source: BufferGeometry | undefined;
  const pos = new Vector3(), normal = new Vector3(), tmp = new Vector3();
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  function release() {
    if (source) mesh.geometry = source;
    source = undefined;
  }
  return {
    apply(move: Vector3[][]) {
      source = mesh.geometry;
      let copy = copies.get(source);
      if (!copy) {
        copy = { geometry: source.clone(), color: source.attributes.color };
        copies.set(source, copy);
      }
      const input = source.attributes;
      const output = copy.geometry.attributes;
      if (input.color && input.color !== copy.color) {
        output.color.array.set(input.color.array);
        output.color.needsUpdate = true;
        copy.color = input.color;
      }
      // Re-read this frame's lip rolls even where the expression is zero.
      output.position.array.set(input.position.array);
      points ??= field(neutral);
      for (const { i, side, mask, dx, dy, dz } of points) {
        const vectors = move[side];
        pos.fromBufferAttribute(input.position, i);
        a.set(1, 0, 0);
        b.set(0, 1, 0);
        c.set(0, 0, 1);
        for (let j = 0; j < vectors.length; ++j) {
          pos.addScaledVector(vectors[j], .001 * mask[j]);
          a.addScaledVector(vectors[j], dx[j]);
          b.addScaledVector(vectors[j], dy[j]);
          c.addScaledVector(vectors[j], dz[j]);
        }
        const n = input.normal;
        normal.crossVectors(b, c).multiplyScalar(n.getX(i))
          .addScaledVector(tmp.crossVectors(c, a), n.getY(i))
          .addScaledVector(tmp.crossVectors(a, b), n.getZ(i)).normalize();
        output.position.setXYZ(i, pos.x, pos.y, pos.z);
        output.normal.setXYZ(i, normal.x, normal.y, normal.z);
      }
      output.position.needsUpdate = output.normal.needsUpdate = true;
      mesh.geometry = copy.geometry;
    },
    release,
    dispose() {
      release();
      for (const { geometry } of copies.values()) geometry.dispose();
      copies.clear();
    },
  };
}

/** A temporary expression layer on the stationary Alex. Never owns the jaw,
 * the teeth, the tongue, the gaze directions or the bed animation. */
export function createAlexExpressions(actor: Object3D) {
  const body = actor.getObjectByName("Body");
  const brows = actor.getObjectByName("Brows");
  const lashes = actor.getObjectByName("Lashes");
  if (!(body instanceof SkinnedMesh && brows instanceof SkinnedMesh && lashes instanceof SkinnedMesh)) return;
  const lids: { index: number; weights: number[]; rest: number }[] = [];
  for (const mesh of [body, lashes]) {
    const index = mesh.morphTargetDictionary?.EyesClosed;
    const weights = mesh.morphTargetInfluences;
    if (index === undefined || !weights) return;
    lids.push({ index, weights, rest: 0 });
  }
  const surfaces = [surface(body), surface(brows)];
  let active = false;
  function reset() {
    if (!active) return;
    for (const layer of surfaces) layer.release();
    for (const lid of lids) lid.weights[lid.index] = lid.rest;
    active = false;
  }
  return {
    apply(mix: AlexExpression, aperture: number) {
      reset();
      const [inner, outer, gather] = blend(mix.brows ?? mix);
      const [, , , closure, cheek] = blend(mix.cheeks ?? mix);
      const [, , , , , up, out] = blend(mix);
      if (!(inner || outer || gather || closure || cheek || up || out)) return;
      active = true;
      const freedom = 1 - .29 * ramp(aperture, .12, .95);
      const move = [-1, 1].map(side => {
        const scale = 1 + .042 * side;
        return [
          new Vector3(-side * gather, inner * scale, .12 * gather),
          new Vector3(-side * gather * .22, outer / scale, .13 * gather),
          new Vector3(side * .11 * cheek, cheek * scale, .29 * cheek),
          new Vector3(side * out, up * scale, -.23 * out).multiplyScalar(freedom),
        ];
      });
      for (const layer of surfaces) layer.apply(move);
      for (const lid of lids) {
        lid.rest = lid.weights[lid.index];
        // The paired relative blink also supports a small retraction. At
        // full closure it always wins, including during surprise.
        lid.weights[lid.index] = lid.rest + (1 - lid.rest) * closure;
      }
    },
    reset,
    dispose() {
      reset();
      for (const layer of surfaces) layer.dispose();
    },
  };
}
