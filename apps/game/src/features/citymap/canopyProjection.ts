import {
  DataTexture, LinearFilter, RGBAFormat, Vector4, type Matrix4, type Texture,
} from "three";

/** Full world axes of the existing 1 × 1 leaf planes before geometry batching. */
export interface LeafCard {
  x: number; y: number; z: number;
  ux: number; uy: number; uz: number;
  vx: number; vy: number; vz: number;
  /** The patch's centre and extent in the top-down image (a full card by default). */
  uv?: { x: number; y: number; w: number; h: number };
}

type Point = [number, number, number];
export interface TreeLimb { a: Point; b: Point; radius: number }
export interface TreeShape {
  cards: LeafCard[];
  limbs: TreeLimb[];
  /** Optional coverage of a different blade or sprig shared by a whole batch. */
  masks?: readonly Uint32Array[];
}

export function leafCard(matrix: Matrix4): LeafCard {
  const e = matrix.elements;
  return {
    x: e[12], y: e[13], z: e[14],
    ux: e[0], uy: e[1], uz: e[2],
    vx: e[4], vy: e[5], vz: e[6],
  };
}

const SOURCE = 96;
export function readLeafMasks(source?: Texture) {
  const image = source?.image;
  if (!image?.width || !image.height || typeof document === "undefined") return;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SOURCE;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, SOURCE, SOURCE);
    const rgba = context.getImageData(0, 0, SOURCE, SOURCE).data;
    const alpha = new Uint8Array(SOURCE * SOURCE);
    for (let j = 0; j < alpha.length; ++j) alpha[j] = rgba[4 * j + 3];
    return coverageLevels(alpha);
  } catch {
    // Unreadable images keep the analytic crown as a fallback.
    return;
  }
}

export function coverageLevels(mask: Uint8Array) {
  if (mask.length !== SOURCE * SOURCE) throw new RangeError("Expected 96 × 96 canopy coverage");
  // A single projected texel can span several source leaves. Average
  // alpha coverage in advance instead of picking a different tiny gap
  // every time an almost edge-on plane traverses a sample centre.
  const levels = [mask];
  for (let n = SOURCE; n > 12; n /= 2) {
    const smaller = new Uint8Array(n * n / 4);
    for (let j = 0, k = 0; j < n; j += 2) {
      for (let i = 0; i < n; i += 2) {
        const p = j * n + i;
        smaller[k++] = (mask[p] + mask[p+1] + mask[p+n] + mask[p+n+1] + 2) >> 2;
      }
    }
    levels.push(smaller);
    mask = smaller;
  }
  // One packed word contains all four neighbours of a bilinear lookup.
  // A zero word rejects a fully transparent footprint before interpolation.
  // Store border repeats here so a projected leaf cannot sample the next row.
  return levels.map((level, i) => {
    const n = SOURCE >> i, packed = new Uint32Array(level.length);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = y*n + x, right = x + 1 < n ? 1 : 0, next = y + 1 < n ? k + n : k;
      packed[k] = level[k] | (level[k + right] << 8) |
        (level[next] << 16) | (level[next + right] << 24);
    }
    return packed;
  });
}

const RANGE = 24;
const SIDE = 768;
// Snap the lattice at the height of the mature crowns. The centre of a
// spray then moves very little relative to the samples as the sun moves.
const ANCHOR = 6;
const first = (v: number) => Math.max(0, Math.ceil(v - .5));
const last = (v: number) => Math.min(SIDE - 1, Math.floor(v - .5));

/**
 * One ground-intercept chart shared by all nearby trees. R stores
 * blocked direct light, G stores the top intersection along that solar ray.
 * It is rebuilt with the existing street field, never per rendered frame.
 * BA hold the previous coverage and height at the same leaf coordinates
 * during continuous motion. All four values use one filtered texture read.
 * The projected alpha comes from the actual, already-owned street image.
 */
export class CanopyProjection {
  private readonly pixels = new Uint8Array(SIDE * SIDE * 4);
  private readonly pairs = new Uint16Array(this.pixels.buffer);
  // In shadow-map mode the air still needs all trees, but the surface only
  // needs leaves or wood omitted from the depth pass. Reuse one GPU sampler.
  private unmapped?: Uint8Array<ArrayBuffer>;
  private writing?: Uint8Array<ArrayBuffer>;
  private extraCover = false;
  get airCoverage() { return this.pixels; }
  readonly texture = new DataTexture(this.pixels, SIDE, SIDE, RGBAFormat);
  readonly fade = { value: 1 };
  private lastFrame?: number;
  private changedAt?: number;
  private oldSlopeX = 0;
  private oldSlopeZ = 0;
  readonly ray = new Vector4(0, 0, RANGE, 0);
  readonly shift = new Vector4();
  readonly uniforms = {
    uCoverFade: this.fade,
    uCanopyMap: { value: this.texture }, uCanopyRay: { value: this.ray }, uCanopyShift: { value: this.shift },
  };
  readonly shader = /* glsl */ `
    uniform sampler2D uCanopyMap;
    uniform vec4 uCanopyRay, uCanopyShift;
    uniform float uCoverFade;
    float branchShade(vec2 uv, float y) {
      uv += uCanopyShift.xy + uCanopyShift.zw * y;
      if (uCanopyRay.w == 0. || any(greaterThan(abs(uv - .5), vec2(.499)))) return 0.;
      vec4 leaves = texture2D(uCanopyMap, uv);
      vec2 shade = leaves.rb * smoothstep(vec2(.025), vec2(.32), leaves.ga * uCanopyRay.z - y);
      return mix(shade.y, shade.x, uCoverFade);
    }
  `;
  private masks: Uint32Array[] = [];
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
    const masks = readLeafMasks(this.source);
    if (!masks) return false;
    this.masks = masks;
    return true;
  }

  setAlpha(mask: Uint8Array) {
    this.masks = coverageLevels(mask);
  }

  /** Only reproject over small solar steps within one resident tile. The
   * snapped lattice guarantees an integer offset, avoiding a second filter.
   * Keep the RG values intact until the entire BA copy is complete. */
  private preserve(stepX: number, stepZ: number, pairs = this.pairs) {
    const offset = 2 * (stepZ * SIDE + stepX);
    const left = 2 * Math.max(0, -stepX), right = 2 * Math.min(SIDE, SIDE - stepX);
    for (let j = 0; j < SIDE; ++j) {
      const start = j * SIDE * 2, end = start + SIDE * 2;
      if (j + stepZ < 0 || j + stepZ >= SIDE) {
        for (let i = start; i < end; i += 2) pairs[i+1] = 0;
        continue;
      }
      for (let i = start; i < start + left; i += 2) pairs[i+1] = 0;
      for (let i = start + left; i < start + right; i += 2) pairs[i+1] = pairs[i+offset];
      for (let i = start + right; i < end; i += 2) pairs[i+1] = 0;
    }
    for (let i = 0; i < pairs.length; i += 2) pairs[i] = 0;
  }

  begin(left: number, top: number, span: number, dx: number, dz: number, seconds?: number) {
    const scale = SIDE / span;
    const now = this.lastFrame;
    const continuous = this.ray.w > 0 && seconds !== undefined && now !== undefined
      && seconds > now && seconds - now < .2 && scale === this.scale
      && Math.abs(this.ox - left) * scale < 1 && Math.abs(this.oz - top) * scale < 1
      && Math.max(Math.abs(dx - this.ray.x), Math.abs(dz - this.ray.y)) < .04;
    this.changedAt = continuous ? now : undefined;
    if (continuous) {
      const offset = (a: number, b: number) => Math.round(a * ANCHOR * scale) - Math.round(b * ANCHOR * scale);
      this.oldSlopeX = this.ray.x - dx;
      this.oldSlopeZ = this.ray.y - dz;
      const x = offset(this.ray.x, dx), z = offset(this.ray.y, dz);
      this.preserve(x,z);
      if (this.unmapped && this.extraCover) this.preserve(x,z,new Uint16Array(this.unmapped.buffer));
    } else if (this.marked) {
      this.pixels.fill(0);
      if (this.extraCover) this.unmapped?.fill(0);
    }
    this.extraCover = false;
    this.dirty = this.marked;
    this.marked = false;
    this.scale = scale;
    const u = dx * ANCHOR * this.scale, v = dz * ANCHOR * this.scale;
    this.originU = (Math.round(u) - u) / SIDE;
    this.originV = (Math.round(v) - v) / SIDE;
    this.ox = left - this.originU * span;
    this.oz = top - this.originV * span;
    this.ray.set(dx, dz, RANGE, 0);
    this.follow(dx, dz, seconds);
  }

  /** Move the projected pattern with the actual solar ray between uploads.
   * A receiver half way to the crown moves through half the ground offset. */
  follow(dx: number, dz: number, seconds?: number) {
    this.lastFrame = seconds;
    this.fade.value = this.changedAt === undefined || seconds === undefined || seconds < this.changedAt
      ? 1 : Math.min(1, (seconds - this.changedAt) / .2);
    const du = (dx - this.ray.x) * this.scale / SIDE;
    const dv = (dz - this.ray.y) * this.scale / SIDE;
    this.shift.set(this.originU - du * ANCHOR, this.originV - dv * ANCHOR, du, dv);
  }

  project(shape: TreeShape, missing?: "leaves" | "whole"): boolean {
    const masks = shape.masks ?? this.masks;
    if (!masks.length || !shape.cards.length) return false;
    if (missing) this.writing = this.unmapped ??= new Uint8Array(this.pixels.length);
    for (const card of shape.cards) this.leaves(card, masks);
    if (missing === "leaves") this.writing = undefined;
    for (const limb of shape.limbs) this.branch(limb);
    this.writing = undefined;
    return true;
  }

  get hasLeaves() { return this.marked; }

  /** Filter the gap against the same texel centres as the GPU. Selecting
   * one texel at the moving tip caused a whole shaft to blink at its edge. */
  opening(x: number, z: number, previousHeight?: number) {
    if (previousHeight !== undefined) {
      // BA already includes motion at crown height. Account only for the
      // additional displacement of the specific opening above or below it.
      x += this.oldSlopeX * (previousHeight - ANCHOR);
      z += this.oldSlopeZ * (previousHeight - ANCHOR);
    }
    const u = (x - this.ox) * this.scale - .5, v = (z - this.oz) * this.scale - .5;
    const i = Math.floor(u), j = Math.floor(v);
    if (i < 7 || i >= SIDE-7 || j < 7 || j >= SIDE-7) return 0;
    const a = u-i, b = v-j;
    const k = 4 * (j * SIDE + i) + (previousHeight === undefined ? 0 : 2), next = k + 4 * SIDE;
    return (1-b)*((1-a)*this.gap(k)+a*this.gap(k+4))
      + b*((1-a)*this.gap(next)+a*this.gap(next+4));
  }

  // Require a transmissive core surrounded by shadow. Neither a bare
  // patch of road nor solid foliage emits a column of scattered light.
  private gap(k: number) {
    const row = 4 * SIDE;
    const a = this.pixels;
    const core = (.5 * a[k] + .125 * (a[k-4]+a[k+4]+a[k-row]+a[k+row])) / 255;
    const rim = (a[k-20]+a[k+20]+a[k-5*row]+a[k+5*row]+
      a[k-4*row-16]+a[k-4*row+16]+a[k+4*row-16]+a[k+4*row+16]) / (8*255);
    return Math.min(1, 2.35 * rim) * (1 - core) ** 2;
  }

  end(groundEnabled = true) {
    this.ray.w = (groundEnabled ? this.marked : this.extraCover) ? 1 : 0;
    if (this.ray.w || (groundEnabled && this.dirty)) {
      this.texture.image.data = groundEnabled ? this.pixels : this.unmapped!;
      this.texture.needsUpdate = true;
    }
  }

  private stamp(at: number, opacity: number, height: number) {
    if (opacity < 2) return;
    const previous = this.pixels[at];
    const top = Math.min(255, height * 255 / RANGE);
    this.pixels[at] = Math.min(249, previous + (1 - previous / 255) * opacity);
    this.pixels[at+1] = Math.max(this.pixels[at+1], top);
    const extra = this.writing;
    if (extra) {
      extra[at] = Math.min(249, extra[at] + (1 - extra[at] / 255) * opacity);
      extra[at+1] = Math.max(extra[at+1], top);
      this.extraCover = true;
    }
    this.marked = true;
  }

  private leaves(c: LeafCard, masks: readonly Uint32Array[]) {
    const { x: dx, y: dz } = this.ray;
    const cx = (c.x - this.ox + c.y * dx) * this.scale;
    const cz = (c.z - this.oz + c.y * dz) * this.scale;
    const ax = (c.ux + c.uy * dx) * this.scale, az = (c.uz + c.uy * dz) * this.scale;
    // Texture rows run top to bottom on the original, vertically flipped image.
    const bx = -(c.vx + c.vy * dx) * this.scale, bz = -(c.vz + c.vy * dz) * this.scale;
    const w = .5 * (Math.abs(ax) + Math.abs(bx)), h = .5 * (Math.abs(az) + Math.abs(bz));
    if (cx + w < 0 || cz + h < 0 || cx - w > SIDE || cz - h > SIDE) return;
    const left = first(cx - w), right = last(cx + w), top = first(cz - h), bottom = last(cz + h);
    if (right < left || bottom < top) return;
    const det = ax * bz - az * bx;
    const uMid = c.uv?.x ?? .5, vMid = c.uv?.y ?? .5;
    const uWidth = c.uv?.w ?? 1, vHeight = c.uv?.h ?? 1;
    if (Math.abs(det) < 2 * uWidth * vHeight) return;
    // Choose by the actual size of the plane. Basing this on its
    // projection would switch levels as the sun passes overhead.
    const nx = c.uy*c.vz - c.uz*c.vy, ny = c.uz*c.vx - c.ux*c.vz, nz = c.ux*c.vy - c.uy*c.vx;
    const scale = this.scale * this.scale / (uWidth * vHeight);
    const area2 = (nx*nx + ny*ny + nz*nz) * scale * scale;
    const level = area2 < 12**4 ? 3 : area2 < 24**4 ? 2 : area2 < 48**4 ? 1 : 0;
    const alpha = masks[level], size = SOURCE >> level;
    const du = bz / det, dv = -az / det;
    for (let j = top; j <= bottom; ++j) {
      let u = (left + .5 - cx) * du - (j + .5 - cz) * bx / det;
      let v = (left + .5 - cx) * dv + (j + .5 - cz) * ax / det;
      for (let i = left; i <= right; ++i, u += du, v += dv) {
        if (Math.abs(u) >= .5 || Math.abs(v) >= .5) continue;
        const fx = Math.max(0, (u * uWidth + uMid) * size - .5);
        const fy = Math.max(0, (v * vHeight + vMid) * size - .5);
        const sx = Math.floor(fx), sy = Math.floor(fy);
        const quad = alpha[sy * size + sx];
        if (!quad) continue;
        const pu = fx - sx, pv = fy - sy;
        const coverage = (1 - pv) * ((1 - pu) * (quad & 255) + pu * ((quad >>> 8) & 255))
          + pv * ((1 - pu) * ((quad >>> 16) & 255) + pu * (quad >>> 24));
        this.stamp((j * SIDE + i) * 4, coverage * .88, c.y + c.uy * u - c.vy * v);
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
      this.stamp((j * SIDE + i) * 4, 244 * Math.min(1, reach - d), a[1] + t * (b[1] - a[1]));
    }
  }
}
