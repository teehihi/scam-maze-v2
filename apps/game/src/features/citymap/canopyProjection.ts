import {
  DataTexture, LinearFilter, RGFormat, Vector4, type Matrix4, type Texture,
} from "three";

/** Full world axes of the existing 1 × 1 leaf planes before geometry batching. */
export interface LeafCard {
  x: number; y: number; z: number;
  ux: number; uy: number; uz: number;
  vx: number; vy: number; vz: number;
}

type Point = [number, number, number];
export interface TreeLimb { a: Point; b: Point; radius: number }
export interface TreeShape { cards: LeafCard[]; limbs: TreeLimb[] }

export function leafCard(matrix: Matrix4): LeafCard {
  const e = matrix.elements;
  return {
    x: e[12], y: e[13], z: e[14],
    ux: e[0], uy: e[1], uz: e[2],
    vx: e[4], vy: e[5], vz: e[6],
  };
}

const SOURCE = 96;
const RANGE = 24;
const SIDE = 768;
// Snap the lattice at the height of the mature crowns. The centre of a
// spray then moves very little relative to the samples as the sun moves.
const ANCHOR = 6;
const first = (v: number) => Math.max(0, Math.ceil(v - .5));
const last = (v: number) => Math.min(SIDE - 1, Math.floor(v - .5));

/**
 * One ground-intercept chart shared by all nearby native trees. R stores
 * blocked direct light, G stores the top intersection along that solar ray.
 * It is rebuilt with the existing street field, never per rendered frame.
 * The projected alpha comes from the actual, already-owned street image.
 */
export class CanopyProjection {
  private readonly pixels = new Uint8Array(SIDE * SIDE * 2);
  readonly texture = new DataTexture(this.pixels, SIDE, SIDE, RGFormat);
  readonly ray = new Vector4(0, 0, RANGE, 0);
  readonly shift = new Vector4();
  readonly uniforms = {
    uCanopyMap: { value: this.texture }, uCanopyRay: { value: this.ray }, uCanopyShift: { value: this.shift },
  };
  readonly shader = /* glsl */ `
    uniform sampler2D uCanopyMap;
    uniform vec4 uCanopyRay, uCanopyShift;
    float branchShade(vec2 uv, float y) {
      uv += uCanopyShift.xy + uCanopyShift.zw * y;
      if (uCanopyRay.w == 0. || any(greaterThan(abs(uv - .5), vec2(.499)))) return 0.;
      vec2 sampleLeaf = texture2D(uCanopyMap, uv).rg;
      return sampleLeaf.x * smoothstep(.025, .32, sampleLeaf.y * uCanopyRay.z - y);
    }
  `;
  private readonly masks: Uint8Array[] = [];
  private sampled: unknown;
  private ox = 0;
  private oz = 0;
  private scale = 1;
  private originU = 0;
  private originV = 0;
  private marked = false;
  private dirty = false;

  private readonly source?: Texture;

  constructor(source?: Texture) {
    this.source = source;
    this.texture.name = "street-projected-branches";
    this.texture.magFilter = this.texture.minFilter = LinearFilter;
    this.texture.needsUpdate = true;
  }

  /** Revisit stationary cameras when the asynchronous texture arrives. */
  refresh() {
    const image = this.source?.image;
    if (!image?.width || !image.height || image === this.sampled || typeof document === "undefined") return false;
    this.sampled = image;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = SOURCE;
      const context = canvas.getContext("2d");
      if (!context) return false;
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, SOURCE, SOURCE);
      const rgba = context.getImageData(0, 0, SOURCE, SOURCE).data;
      const alpha = new Uint8Array(SOURCE * SOURCE);
      for (let j = 0; j < alpha.length; ++j) alpha[j] = rgba[4 * j + 3];
      this.setAlpha(alpha);
      return true;
    } catch {
      // Unreadable images keep the six-cluster projection instead.
      return false;
    }
  }

  setAlpha(mask: Uint8Array) {
    if (mask.length !== SOURCE * SOURCE) throw new RangeError("Expected 96 × 96 canopy coverage");
    // A single projected texel can span several source leaves. Average
    // alpha coverage in advance instead of picking a different tiny gap
    // every time an almost edge-on plane traverses a sample centre.
    this.masks.length = 0;
    this.masks.push(mask);
    for (let n = SOURCE; n > 12; n /= 2) {
      const smaller = new Uint8Array(n * n / 4);
      for (let j = 0, k = 0; j < n; j += 2) {
        for (let i = 0; i < n; i += 2) {
          const p = j * n + i;
          smaller[k++] = (mask[p] + mask[p+1] + mask[p+n] + mask[p+n+1] + 2) >> 2;
        }
      }
      this.masks.push(smaller);
      mask = smaller;
    }
  }

  begin(left: number, top: number, span: number, dx: number, dz: number) {
    if (this.marked) this.pixels.fill(0);
    this.dirty = this.marked;
    this.marked = false;
    this.scale = SIDE / span;
    const u = dx * ANCHOR * this.scale, v = dz * ANCHOR * this.scale;
    this.originU = (Math.round(u) - u) / SIDE;
    this.originV = (Math.round(v) - v) / SIDE;
    this.ox = left - this.originU * span;
    this.oz = top - this.originV * span;
    this.ray.set(dx, dz, RANGE, 0);
    this.follow(dx, dz);
  }

  /** Move the projected pattern with the actual solar ray between uploads.
   * A receiver half way to the crown moves through half the ground offset. */
  follow(dx: number, dz: number) {
    const du = (dx - this.ray.x) * this.scale / SIDE;
    const dv = (dz - this.ray.y) * this.scale / SIDE;
    this.shift.set(this.originU - du * ANCHOR, this.originV - dv * ANCHOR, du, dv);
  }

  project(shape: TreeShape): boolean {
    if (!this.masks.length || !shape.cards.length) return false;
    for (const card of shape.cards) this.leaves(card);
    for (const limb of shape.limbs) this.branch(limb);
    return true;
  }

  get hasLeaves() { return this.marked; }

  /** Filter the gap against the same texel centres as the GPU. Selecting
   * one texel at the moving tip caused a whole shaft to blink at its edge. */
  opening(x: number, z: number) {
    const u = (x - this.ox) * this.scale - .5, v = (z - this.oz) * this.scale - .5;
    const i = Math.floor(u), j = Math.floor(v);
    if (i < 7 || i >= SIDE-7 || j < 7 || j >= SIDE-7) return 0;
    const a = u-i, b = v-j, k = 2*(j*SIDE+i), next = k+2*SIDE;
    return (1-b)*((1-a)*this.gap(k)+a*this.gap(k+2))
      + b*((1-a)*this.gap(next)+a*this.gap(next+2));
  }

  // Require a transmissive core surrounded by shadow. Neither a bare
  // patch of road nor solid foliage emits a column of scattered light.
  private gap(k: number) {
    const row = 2 * SIDE;
    const a = this.pixels;
    const core = (.5 * a[k] + .125 * (a[k-2]+a[k+2]+a[k-row]+a[k+row])) / 255;
    const rim = (a[k-10]+a[k+10]+a[k-5*row]+a[k+5*row]+
      a[k-4*row-8]+a[k-4*row+8]+a[k+4*row-8]+a[k+4*row+8]) / (8*255);
    return Math.min(1, 2.35 * rim) * (1 - core) ** 2;
  }

  end(groundEnabled = true) {
    this.ray.w = this.marked && groundEnabled ? 1 : 0;
    if (groundEnabled && (this.marked || this.dirty)) this.texture.needsUpdate = true;
  }

  private stamp(at: number, opacity: number, height: number) {
    if (opacity < 2) return;
    const previous = this.pixels[at];
    this.pixels[at] = Math.min(249, previous + (1 - previous / 255) * opacity);
    this.pixels[at + 1] = Math.max(this.pixels[at + 1], Math.min(255, height * 255 / RANGE));
    this.marked = true;
  }

  private leaves(c: LeafCard) {
    const { x: dx, y: dz } = this.ray;
    const cx = (c.x - this.ox + c.y * dx) * this.scale;
    const cz = (c.z - this.oz + c.y * dz) * this.scale;
    const ax = (c.ux + c.uy * dx) * this.scale, az = (c.uz + c.uy * dz) * this.scale;
    // Texture rows run top to bottom on the original, vertically flipped image.
    const bx = -(c.vx + c.vy * dx) * this.scale, bz = -(c.vz + c.vy * dz) * this.scale;
    const w = .5 * (Math.abs(ax) + Math.abs(bx)), h = .5 * (Math.abs(az) + Math.abs(bz));
    if (cx + w < 0 || cz + h < 0 || cx - w > SIDE || cz - h > SIDE) return;
    const det = ax * bz - az * bx;
    if (Math.abs(det) < 2) return;
    // Choose by the actual size of the plane. Basing this on its
    // projection would switch levels as the sun passes overhead.
    const span = this.scale * Math.sqrt(Math.hypot(
      c.uy * c.vz - c.uz * c.vy, c.uz * c.vx - c.ux * c.vz, c.ux * c.vy - c.uy * c.vx,
    ));
    const level = span < 12 ? 3 : span < 24 ? 2 : span < 48 ? 1 : 0;
    const alpha = this.masks[level], size = SOURCE >> level;
    const du = bz / det, dv = -az / det;
    const left = first(cx - w), right = last(cx + w), bottom = last(cz + h);
    for (let j = first(cz - h); j <= bottom; ++j) {
      let u = (left + .5 - cx) * du - (j + .5 - cz) * bx / det;
      let v = (left + .5 - cx) * dv + (j + .5 - cz) * ax / det;
      for (let i = left; i <= right; ++i, u += du, v += dv) {
        if (Math.abs(u) >= .5 || Math.abs(v) >= .5) continue;
        const fx = Math.max(0, (u + .5) * size - .5), fy = Math.max(0, (v + .5) * size - .5);
        const sx = Math.floor(fx), sy = Math.floor(fy);
        const stepX = sx < size - 1 ? 1 : 0;
        const k = sy * size + sx, next = sy < size - 1 ? k + size : k;
        const pu = fx - sx, pv = fy - sy;
        const coverage = (1 - pv) * ((1 - pu) * alpha[k] + pu * alpha[k + stepX])
          + pv * ((1 - pu) * alpha[next] + pu * alpha[next + stepX]);
        this.stamp((j * SIDE + i) * 2, coverage * .88, c.y + c.uy * u - c.vy * v);
      }
    }
  }

  private branch({ a, b, radius }: TreeLimb) {
    const { x: dx, y: dz } = this.ray;
    const x = (a[0] - this.ox + a[1] * dx) * this.scale;
    const z = (a[2] - this.oz + a[1] * dz) * this.scale;
    const u = (b[0] - a[0] + (b[1] - a[1]) * dx) * this.scale;
    const v = (b[2] - a[2] + (b[1] - a[1]) * dz) * this.scale;
    const r = this.scale * radius, reach = r + .65;
    const left = first(x + Math.min(0, u) - reach), right = last(x + Math.max(0, u) + reach);
    const top = first(z + Math.min(0, v) - reach), bottom = last(z + Math.max(0, v) + reach);
    if (left > right || top > bottom) return;
    const inv = 1 / Math.max(1e-5, u * u + v * v);
    for (let j = top; j <= bottom; ++j) for (let i = left; i <= right; ++i) {
      const px = i + .5 - x, pz = j + .5 - z;
      const t = Math.max(0, Math.min(1, (px * u + pz * v) * inv));
      const d = Math.sqrt((px - u * t) ** 2 + (pz - v * t) ** 2);
      this.stamp((j * SIDE + i) * 2, 244 * Math.min(1, reach - d), a[1] + t * (b[1] - a[1]));
    }
  }
}
