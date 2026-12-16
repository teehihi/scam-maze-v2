import { bladeLighting } from "./bladeLighting";
import { plantingCrowns, resolvePlanting, type PlantedCrown } from "./botanicalProjection";
import type { ShadePlanting } from "../testbus/openworld/world/foliageAndProps";
import { buildEaveSection, EAVE_GLSL, EAVE_LIGHT, type EaveSurvey } from "./streetEaves";
import { StreetAir } from "./streetAir";
import { CanopyScatter } from "./canopyScatter";
import { CanopyProjection, type TreeShape } from "./canopyProjection";
import { StreetNightLights, streetLightFinish, streetLightUniforms } from "./saigonStreetLights";
import { DataTexture, LinearFilter, MathUtils, RGBAFormat, RGFormat, Vector3, Vector4, type Material, type Texture } from "three";
import type { CityRect } from "./cityGen";
import type { FlatRainCover } from "../testbus/openworld/world/cityRainShelterField";

const SIDE = 256;
const SPAN = 64;
const SCALE = SIDE / SPAN;
const CELL = 8;
const CROWN_HEIGHT_RANGE = 24;
const quantize = (v: number) => Math.round(v / CELL) * CELL - SPAN / 2;
const start = (u: number) => Math.max(0, Math.ceil(u * SCALE - .5));
const end = (u: number) => Math.min(SIDE - 1, Math.floor(u * SCALE - .5));

const LEAF_PATCH_CELLS = 3; // 75 cm clusters, sampled by the existing 25 cm field.
const leafCluster = (x: number, z: number) => {
  const hash = Math.imul(x, 73856093) ^ Math.imul(z, 19349663);
  return (Math.imul(hash ^ (hash >>> 13), 1274126177) >>> 24) / 255;
};

function leafCover(wx: number, wz: number) {
  const x = wx / LEAF_PATCH_CELLS, z = wz / LEAF_PATCH_CELLS;
  const ix = Math.floor(x), iz = Math.floor(z);
  const u = MathUtils.smoothstep(x - ix, 0, 1), v = MathUtils.smoothstep(z - iz, 0, 1);
  const a = MathUtils.lerp(leafCluster(ix, iz), leafCluster(ix + 1, iz), u);
  const b = MathUtils.lerp(leafCluster(ix, iz + 1), leafCluster(ix + 1, iz + 1), u);
  return 18 + 206 * MathUtils.smoothstep(MathUtils.lerp(a, b, v), .22, .78);
}
type Block = CityRect & { heightM: number; walkable?: boolean };
type Fixture = CityRect & { heightM?: number; shadowMapped?: boolean };
export type CrownVolume = { x: number; z: number; height: number; rx: number; rz: number };
export type StreetCrown = CrownVolume & {
  shadowMapped?: boolean;
  shape?: TreeShape;
  planted?: PlantedCrown;
  /** Measured clusters for locating openings in nearby crowns. */
  sprays?: readonly CrownVolume[];
};

/**
 * Local irradiance mask for road and paving receivers. R holds sunlight
 * occlusion, G the sky deficit, BA the warm and cool lamp pools. The shadow camera owns
 * building shadows when enabled. Both paths need the missing crowns and
 * parked-bike contacts. World-locked 25 cm cells, no depth re-render.
 */
export class StreetIrradiance {
  private readonly pixels = new Uint8Array(SIDE * SIDE * 4);
  readonly texture = new DataTexture(this.pixels, SIDE, SIDE, RGBAFormat);
  // A separate canopy-only field avoids projecting building footprints onto
  // their own walls. R is beam occlusion; G stores the last blocking height.
  private facade?: { pixels: Uint8Array<ArrayBuffer>; texture: DataTexture };
  private readonly facadeProjection = new Vector4();
  readonly branches?: CanopyProjection;
  readonly scatter?: CanopyScatter;
  readonly eaves?: ReturnType<typeof buildEaveSection>;
  readonly lights = new StreetNightLights();
  readonly bounds = new Vector4(0, 0, 1 / SPAN, 0);
  private readonly direction = new Vector3();
  private readonly buildings: readonly Block[];
  private readonly awnings: FlatRainCover[];
  // Reuse the solar sweep as a broad phase for the narrow opening rays.
  private readonly nearWalls: Block[] = [];
  private readonly nearRoofs: FlatRainCover[] = [];
  private useMap?: boolean;
  private lampsOn = false;
  readonly crowns: StreetCrown[] = [];
  readonly contacts: Fixture[] = [];
  private readonly plantReceivers = new Map<Material, () => void>();
  private readonly airShadow = { value: 0 };
  private readonly batches: { leaves: ShadePlanting["leaves"]; visible: boolean }[] = [];

  addPlantings(batches: readonly ShadePlanting[] = []) {
    for (const batch of batches) this.addPlanting(batch);
  }

  private addPlanting(batch: ShadePlanting) {
    this.crowns.push(...plantingCrowns(batch, !!this.branches));
    this.batches.push({leaves: batch.leaves, visible: true});
    if (this.branches) {
      const install = (m: Material, kind: "sprig" | "wood") => {
        if (!this.plantReceivers.has(m)) this.plantReceivers.set(m, this.receiveVertical(m, kind));
      };
      install(batch.leaves.material, "sprig");
      const bark = batch.trunks?.material;
      if (bark) for (const mat of Array.isArray(bark) ? bark : [bark]) install(mat, "wood");
    }
    this.useMap = undefined;
  }

  constructor(buildings: readonly Block[], awnings: readonly FlatRainCover[], source?: Texture, survey?: EaveSurvey) {
    if (survey) this.eaves = buildEaveSection(survey);
    if (source) {
      this.branches = new CanopyProjection(source);
      this.scatter = new CanopyScatter(new StreetAir(this.bounds,SIDE));
    }
    this.buildings = buildings.filter(b => !b.walkable && b.heightM > 0);
    this.awnings = [...awnings];
    this.texture.minFilter = this.texture.magFilter = LinearFilter;
    this.texture.name = "street-sky-visibility";
  }

  /** Install nearby streamed props once, including when the sun and
   * player have stayed still throughout the asset download. */
  addFixtures(bases: readonly Fixture[], awnings: readonly FlatRainCover[] = []) {
    this.contacts.push(...bases);
    this.awnings.push(...awnings);
    this.useMap = undefined;
  }

  /** Keep the same acoustic radius and leaf sources when GPU shadows take over. */
  foliageAt(x: number, z: number) {
    let presence = 0;
    for (const crown of this.crowns) {
      const dx = Math.max(0, Math.abs(crown.x - x) - crown.rx);
      const dz = Math.max(0, Math.abs(crown.z - z) - crown.rz);
      if (dx > 5 || dz > 5) continue;
      presence = Math.max(presence, 1 - MathUtils.smoothstep(dx * dx + dz * dz, 0, 25));
      if (presence === 1) break;
    }
    return presence;
  }

  update(x: number, z: number, sun: Vector3, cloud: number, useMap: boolean, seconds?: number) {
    const left = quantize(x), top = quantize(z);
    this.bounds.w = MathUtils.smoothstep(sun.y, .04, .23) * (1 - .86 * MathUtils.smoothstep(cloud, .25, .95));
    // Animated traffic reuses the light list and leaves the static map untouched.
    const slope = -1 / Math.max(.48, sun.y);
    this.lights.uniforms.uVehicleShadow.value.set(sun.x * slope, sun.z * slope, useMap ? .22 : .91);
    const lampsOn = this.lights.uniforms.uStreetLight.value.x > .001;
    const ready = this.branches?.refresh();
    // A streamed model can replace a group of card trees at a fixed camera.
    for (const group of this.batches) {
      const visible = group.leaves.visible && group.leaves.parent?.visible !== false;
      if (visible !== group.visible) {
        group.visible = visible;
        this.useMap = undefined;
      }
    }
    const dx = -sun.x / Math.max(.13, sun.y), dz = -sun.z / Math.max(.13, sun.y);
    // At very low sun a small angular change can move the shadow by metres.
    // Limit the approximation to about two 8 cm texels at crown height.
    const leaves = this.branches?.hasLeaves && sun.y > .04;
    const settled = !leaves || Math.max(Math.abs(dx - this.facadeProjection.x),
      Math.abs(dz - this.facadeProjection.y)) < .026;
    if (!ready && settled && left === this.bounds.x && top === this.bounds.y && useMap === this.useMap && lampsOn === this.lampsOn &&
        (this.direction.dot(sun) > .99997 || (this.direction.y <= .04 && sun.y <= .04))) {
      if (leaves) {
        this.branches?.follow(dx, dz, seconds);
        this.scatter?.follow(dx, dz);
      }
      return false;
    }

    // A receiver mode switch also changes which previous coverage is valid.
    const transition = this.useMap === useMap ? seconds : undefined;
    this.lampsOn = lampsOn;
    this.useMap = useMap;
    this.bounds.set(left, top, 1 / SPAN, this.bounds.w);
    this.direction.copy(sun);
    this.pixels.fill(0);
    this.facade?.pixels.fill(0);
    this.facadeProjection.set(dx, dz, CROWN_HEIGHT_RANGE, 0);
    this.branches?.begin(left, top, SPAN, dx, dz, transition);
    if (sun.y > .04) {
      for (const tree of this.crowns) if (tree.planted) resolvePlanting(tree, left, top, SPAN, dx, dz);
    }
    const air = this.scatter?.air;
    const shafts = sun.y > .095 && sun.y < .965;
    const shadeFurniture = !useMap && sun.y > .04 && this.contacts.some(f =>
      f.shadowMapped === false && f.x1 >= left && f.x0 <= left + SPAN && f.z1 >= top && f.z0 <= top + SPAN);
    air?.begin(shadeFurniture || (sun.y > .04 && this.crowns.some(tree =>
      tree.shape && (shafts || (!useMap && tree.planted)) &&
      Math.abs(tree.x-left-SPAN/2) < SPAN && Math.abs(tree.z-top-SPAN/2) < SPAN)));
    this.nearWalls.length = this.nearRoofs.length = 0;
    for (const b of this.buildings) {
      const x0 = b.x0 - left, x1 = b.x1 - left, z0 = b.z0 - top, z1 = b.z1 - top;
      const height = (!useMap || air?.active || shafts) && sun.y > .04 ? b.heightM : 0;
      const reachX = height * dx, reachZ = height * dz;
      if (x1 + Math.max(0, reachX) < -3 || x0 + Math.min(0, reachX) > SPAN + 3 ||
          z1 + Math.max(0, reachZ) < -3 || z0 + Math.min(0, reachZ) > SPAN + 3) continue;
      this.contact(x0, x1, z0, z1, 2.8, .42);
      if (shafts) this.nearWalls.push(b);
      if (height > 0 && (!useMap || air?.active)) this.sweep(x0, x1, z0, z1, reachX, reachZ, height, !useMap);
    }
    for (const b of this.contacts) {
      const x0 = b.x0 - left, x1 = b.x1 - left, z0 = b.z0 - top, z1 = b.z1 - top;
      if (x1 >= -1 && z1 >= -1 && x0 <= SPAN + 1 && z0 <= SPAN + 1) {
        this.contact(x0, x1, z0, z1, .44, .8);
      }
      if (b.heightM && (!useMap || b.shadowMapped === false) && sun.y > .04) {
        const ax = b.heightM*dx, az = b.heightM*dz;
        if (x1+Math.max(0,ax) >= -1 && z1+Math.max(0,az) >= -1 &&
            x0+Math.min(0,ax) <= SPAN + 1 && z0+Math.min(0,az) <= SPAN + 1) {
          this.sweep(x0,x1,z0,z1,ax,az);
        }
      }
    }
    // Project the sheet at its real height. The gap underneath is open.
    for (const b of this.awnings) {
      const x0 = b.x0 - left, x1 = b.x1 - left, z0 = b.z0 - top, z1 = b.z1 - top;
      const ax = b.roofY * dx, az = b.roofY * dz;
      if (x1 >= -1 && z1 >= -1 && x0 <= SPAN + 1 && z0 <= SPAN + 1) {
        this.contact(x0, x1, z0, z1, .85, .21);
      }
      if (sun.y > .04 && x1 + ax >= -1 && z1 + az >= -1 && x0 + ax <= SPAN + 1 && z0 + az <= SPAN + 1) {
        if (shafts) this.nearRoofs.push(b);
        this.sweep(x0 + ax, x1 + ax, z0 + az, z1 + az, 0, 0, b.roofY);
      }
    }
    for (const tree of this.crowns) {
      const x = tree.x - left, z = tree.z - top;
      const base = Math.min(.22, .047 * tree.height, tree.rx * .2, tree.rz * .2);
      // Fill the sidewalk contact without a separate transparent plane per tree.
      if (x > -1 && z > -1 && x < SPAN + 1 && z < SPAN + 1) {
        const bed = !tree.planted && !!tree.sprays;
        this.contact(x - base, x + base, z - base, z + base, bed ? 1.1 : .62, bed ? .62 : .74);
      }
      if (sun.y <= .04) continue;
      // Omit exactly the parts owned by the GPU depth pass on receivers.
      // Every nearby card still contributes to the solar path through air.
      const missing = useMap && !tree.shadowMapped
        ? (tree.planted?.batch.trunks?.castShadow ? "leaves" : "whole") : undefined;
      if (tree.shape && (!useMap || missing || air?.active) &&
          this.branches?.project(tree.shape, missing)) continue;
      if (useMap && tree.shadowMapped) continue;
      const h = tree.height * .71, r = base * .73;
      if (x + Math.max(0, dx * h) >= -r && z + Math.max(0, dz * h) >= -r &&
          x + Math.min(0, dx * h) <= SPAN + r && z + Math.min(0, dz * h) <= SPAN + r) {
        this.sweep(x - r, x + r, z - r, z + r, dx * h, dz * h);
      }
      if (tree.sprays?.length) {
        for (const tip of tree.sprays) this.projectCrown(tip, left, top, dx, dz);
      } else {
        this.projectCrown(tree, left, top, dx, dz);
      }
    }
    // The static light footprints share the shadow field upload and sampler.
    // Inverse-square falloff with a cosine receiver, smoothly cut before the edge.
    if (lampsOn) for (const light of this.lights.sources) {
      const cx = light.x - left, cz = light.z - top, h = light.height;
      const r = 2.25 * h;
      if (cx + r < 0 || cx - r > SPAN || cz + r < 0 || cz - r > SPAN) continue;
      const last = end(cz + r), stop = end(cx + r), channel = light.output < 0 ? 3 : 2;
      for (let j = start(cz - r); j <= last; j++) for (let i = start(cx - r); i <= stop; i++) {
        const d2 = ((i + .5) / SCALE - cx) ** 2 + ((j + .5) / SCALE - cz) ** 2;
        if (d2 >= r * r) continue;
        const cosine = h / Math.sqrt(h*h + d2);
        let power = Math.abs(light.output) * cosine ** 3 * (1 - (d2 / (r*r)) ** 2);
        const clip = light.bounds;
        if (clip) {
          const wx = (i + .5) / SCALE + left, wz = (j + .5) / SCALE + top;
          const margin = Math.min(wx - clip.x0, clip.x1 - wx, wz - clip.z0, clip.z1 - wz);
          power *= MathUtils.smoothstep(margin, -.12, clip.fade);
        }
        const k = 4 * (j * SIDE + i) + channel;
        this.pixels[k] = Math.min(255, this.pixels[k] + 255 * power);
      }
    }
    this.texture.needsUpdate = true;
    if (this.facade) this.facade.texture.needsUpdate = true;
    if (this.branches) {
      this.branches.end(!useMap);
      this.airShadow.value = !useMap && air?.active && (shadeFurniture || this.branches.hasLeaves) ? 1 : 0;
      this.scatter?.rebuild(this.branches, this.crowns, this.nearWalls, this.nearRoofs, sun.y);
    }
    return true;
  }

  // Project the ellipsoid along the actual sun vector. The off-diagonal
  // term keeps a low diagonal sun from turning a long narrow shadow into a disk.
  private projectCrown(crown: CrownVolume, left: number, top: number, dx: number, dz: number) {
    const { height, rx, rz } = crown;
    if (rx <= 0 || rz <= 0) return;
    const cx = crown.x - left + dx * height, cz = crown.z - top + dz * height;
    const depth = Math.min(rx, rz) * .65;
    const ax = depth * dx, az = depth * dz;
    const width = Math.sqrt(rx * rx + ax * ax), length = Math.sqrt(rz * rz + az * az);
    if (cx + width < 0 || cx - width > SPAN || cz + length < 0 || cz - length > SPAN) return;
    const sx = ax / rx, sz = az / rz, inv = 1 / (1 + sx * sx + sz * sz);
    const topByte = 255 * Math.min(1, (height + depth) / CROWN_HEIGHT_RANGE);
    const facade = this.facade?.pixels;
    const first = start(cx - width), stop = end(cx + width), last = end(cz + length);
    for (let j = start(cz - length); j <= last; j++) {
      const v = ((j + .5) / SCALE - cz) / rz;
      for (let i = first; i <= stop; i++) {
        const u = ((i + .5) / SCALE - cx) / rx;
        const projected = u * sx + v * sz;
        const r2 = u * u + v * v - projected * projected * inv;
        if (r2 >= 1) continue;
        // Interpolate world-locked clusters instead of single-texel peppering.
        // Openings send direct light to paving without a new shadow pass.
        const wx = i + left * SCALE, wz = j + top * SCALE;
        const k = 4 * (j * SIDE + i);
        const opacity = leafCover(wx, wz) * Math.min(1, (1 - r2) * 2.5);
        // Transmittances multiply through overlapping sprays. A fully
        // shaded building or trunk is already opaque in the same channel.
        const previous = this.pixels[k];
        this.pixels[k] = Math.max(previous, Math.min(228, previous + (1 - previous / 255) * opacity));
        // Dense leaf clusters restrict a little of the sky lobe as well as
        // the solar beam. Leave architectural contact shading intact.
        this.pixels[k + 1] = Math.max(this.pixels[k + 1], Math.floor(0.22 * opacity));
        if (facade) {
          const fk = k >> 1;
          const a = facade[fk];
          facade[fk] = Math.min(242, a + (1 - a / 255) * opacity);
          facade[fk + 1] = Math.max(facade[fk + 1], topByte);
        }
      }
    }
  }

  // The swept box is the intersection of an axis-aligned rectangle and
  // a strip parallel to the ray. Its three pairs of edges let us filter
  // just the fringe while leaving the large, fully shaded spans opaque.
  private sweep(x0: number, x1: number, z0: number, z1: number, dx: number, dz: number, height = 0, ground = true) {
    const air = height && this.scatter?.air?.active ? this.scatter.air.pixels : undefined;
    const minX = x0 + Math.min(dx, 0), maxX = x1 + Math.max(dx, 0);
    const minZ = z0 + Math.min(dz, 0), maxZ = z1 + Math.max(dz, 0);
    const diagonal = Math.abs(dx) > 1e-6 && Math.abs(dz) > 1e-6;
    const slope = diagonal ? dx / dz : 0;
    const nx = 1 / Math.sqrt(1 + slope * slope);
    // A cell on either side keeps the bilinear reconstruction nearly
    // linear through the midpoint. Only walls and roofs carry a height.
    // Keep the centre sample intact on thin trunks and small fixtures.
    const half = 1 / SCALE;
    // The sun spans about 0.53 degrees. Limit distant towers to three
    // cells of additional spread, tapering to zero at ground contact.
    const spread = ground && height ? Math.min(.75, .00465 * Math.sqrt(height*height + dx*dx + dz*dz)) : 0;
    const pad = ground && height ? Math.sqrt(half*half + spread*spread) : 0;
    const sidePad = pad / nx;
    const last = end(maxZ + pad);
    for (let j = start(minZ - pad); j <= last; j++) {
      const z = (j + .5) / SCALE;
      const low = diagonal ? x0 + slope * (z - (slope > 0 ? z1 : z0)) : -Infinity;
      const high = diagonal ? x1 + slope * (z - (slope > 0 ? z0 : z1)) : Infinity;
      const depth = Math.min(z - minZ, maxZ - z);
      const upto = dz === 0 ? 1 : Math.min(1, (z - (dz > 0 ? z0 : z1)) / dz);
      const row = 4 * j * SIDE;

      // Use real intersections for the air above the street, never the
      // fade on the ground. Hardware shadows still need these heights.
      if (air && depth >= 0) {
        const stop = end(Math.min(maxX, high));
        for (let i = start(Math.max(minX, low)); i <= stop; i++) {
          const x = (i + .5) / SCALE;
          const exit = dx === 0 ? upto : Math.min(upto, (x - (dx > 0 ? x0 : x1)) / dx);
          const k = row + 4 * i;
          air[k] = Math.max(air[k], Math.min(255, Math.round(height * exit * (255/32))));
        }
      }
      if (!ground) continue;
      const first = start(Math.max(minX - pad, low - sidePad));
      const stop = end(Math.min(maxX + pad, high + sidePad));
      const left = start(Math.max(minX + pad, low + sidePad));
      const right = depth < pad ? -1 : end(Math.min(maxX - pad, high - sidePad));
      for (let i = left; i <= right; i++) this.pixels[row + 4 * i] = 242;
      if (!pad) continue;
      for (let i = first; i <= stop; i++) {
        if (i === left && i <= right) { i = right; continue; }
        const k = row + 4 * i;
        if (this.pixels[k] === 242) continue;
        const x = (i + .5) / SCALE;
        const dist = Math.min(x - minX, maxX - x, depth, nx * Math.min(x - low, high - x));
        const exit = dx === 0 ? upto : Math.min(upto, (x - (dx > 0 ? x0 : x1)) / dx);
        const radius = spread * Math.max(0, exit);
        const fraction = dist / Math.sqrt(half*half + radius*radius);
        if (fraction > -1) {
          const shade = Math.min(242, Math.round(121 * (1 + fraction)));
          this.pixels[k] = Math.max(this.pixels[k], shade);
        }
      }
    }
  }

  private contact(x0: number, x1: number, z0: number, z1: number, radius: number, strength: number) {
    const last = end(z1 + radius), stop = end(x1 + radius);
    if (stop < 0 || x0 - radius > SPAN || last < 0 || z0 - radius > SPAN) return;
    for (let j = start(z0 - radius); j <= last; j++) {
      const z = (j + .5) / SCALE, dz = Math.max(0, z0 - z, z - z1);
      for (let i = start(x0 - radius); i <= stop; i++) {
        const x = (i + .5) / SCALE, dx = Math.max(0, x0 - x, x - x1);
        const f = Math.max(0, 1 - Math.sqrt(dx * dx + dz * dz) / radius);
        const k = 4 * (j * SIDE + i) + 1;
        this.pixels[k] = Math.max(this.pixels[k], 255 * strength * f * f);
      }
    }
  }

  /** Reuse the light-ray projection at wall height. Keep this on selected
   * opaque exterior materials only; actual shadow-map casters are excluded
   * from the field when the renderer can represent their shadows directly. */
  receiveFacade(material: Material, surveyed = true) {
    return this.receiveVertical(material, surveyed ? "survey" : "edited");
  }

  /** A curved card can move slightly relative to its projection. A larger
   * bias keeps it out of its own shadow, while upper sprays shade the wood
   * and leaves below. Keep transmitted light and lamp contributions intact. */
  receiveCanopy(material: Material) {
    if (!this.branches) return () => {};
    return this.receiveVertical(material, "crown");
  }

  private receiveVertical(material: Material, surface: "survey" | "edited" | "crown" | "sprig" | "wood" | "furniture") {
    if (!this.facade) {
      const pixels = new Uint8Array(SIDE * SIDE * 2);
      const texture = new DataTexture(pixels, SIDE, SIDE, RGFormat);
      texture.name = "street-facade-leaf-shadow";
      texture.minFilter = texture.magFilter = LinearFilter;
      texture.needsUpdate = true;
      this.facade = { pixels, texture };
      this.useMap = undefined;
    }
    const texture = this.facade.texture;
    const previous = material.onBeforeCompile;
    const previousKey = material.customProgramCacheKey;
    const key = previousKey.call(material);
    const detail = this.branches;
    const eaves = surface === "survey" ? this.eaves : undefined;
    const planting = surface === "sprig" || surface === "wood";
    const crown = surface === "crown" || planting;
    const sheltered = planting || surface === "furniture";
    material.customProgramCacheKey = () => key + (detail ? "-facade-branches-v1" : "-facade-leaf-v1")
      + (eaves ? "-eaves-v1" : "") + (crown || sheltered ? "-surface-depth-" + surface : "");
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer);
      Object.assign(shader.uniforms, {
        uFacadeLeaves: { value: texture },
        uFacadeDomain: { value: this.bounds },
        uFacadeProjection: { value: this.facadeProjection },
      });
      if (detail) Object.assign(shader.uniforms, detail.uniforms);
      if (eaves) Object.assign(shader.uniforms, eaves);
      if (sheltered) Object.assign(shader.uniforms, {
        uSurfaceLight: this.lights.uniforms.uStreetLight,
        uPlantAir: {value: this.scatter!.air!.texture}, uPlantAirStrength: this.airShadow,
      });
      shader.vertexShader = "varying vec3 vFacadePoint;\n" + shader.vertexShader.replace("#include <project_vertex>", `
        #include <project_vertex>
        vec4 facadePoint = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          facadePoint = instanceMatrix * facadePoint;
        #endif
        vFacadePoint = (modelMatrix * facadePoint).xyz;
      `);
      shader.fragmentShader = `varying vec3 vFacadePoint;
        uniform sampler2D uFacadeLeaves;
        uniform vec4 uFacadeDomain, uFacadeProjection;
        ${sheltered ? "uniform sampler2D uPlantAir; uniform float uPlantAirStrength; uniform vec2 uSurfaceLight;" : ""}
        ${eaves ? EAVE_GLSL : ""}
        ${detail?.shader ?? ""}
      ` + shader.fragmentShader.replace("#include <lights_fragment_end>", `
        #include <lights_fragment_end>
        ${eaves ? EAVE_LIGHT : ""}
        vec2 facadeGroundRay = vFacadePoint.xz + uFacadeProjection.xy * vFacadePoint.y;
        vec2 facadeUV = (facadeGroundRay - uFacadeDomain.xy) * uFacadeDomain.z;
        vec2 facadeDistance = abs(vFacadePoint.xz - cameraPosition.xz);
        ${surface === "sprig" ? "float sprigSun = 1.;" : ""}
        float facadeFade = (1. - smoothstep(19., 27., max(facadeDistance.x, facadeDistance.y))) * uFacadeDomain.w;
        if (facadeFade > .002 && vFacadePoint.y < uFacadeProjection.z &&
            all(lessThan(abs(facadeUV - .5), vec2(.496)))) {
          ${crown ? `
          // A coarse crown proxy would also shadow the outer leaf surface.
          float shade = .85 * facadeFade * branchShade(facadeUV, vFacadePoint.y + .32);
          ` : `
          vec2 foliage = texture2D(uFacadeLeaves, facadeUV).rg;
          float stopY = foliage.y * uFacadeProjection.z;
          float shade = foliage.x * facadeFade * smoothstep(0., .70, stopY - vFacadePoint.y);
          ${detail ? "shade = max(shade, facadeFade * branchShade(facadeUV, vFacadePoint.y));" : ""}
          `}
          ${sheltered ? `
          // Use the last opaque crossing along the sun ray. A surface
          // above a thin awning can still receive direct light.
          if (uPlantAirStrength > 0.) {
            float stop = 32. * texture2D(uPlantAir, facadeUV).r;
            shade = max(shade, facadeFade * smoothstep(.08,.52,stop - vFacadePoint.y));
          }
          ${surface === "sprig" ? "sprigSun = 1. - shade;" : ""}
          ` : ""}
          reflectedLight.directDiffuse *= 1. - shade * .94;
          reflectedLight.directSpecular *= 1. - shade * .94;
        }
        ${surface === "sprig" ? `
          float sprigOpen = smoothstep(2.8,7.5,vFacadePoint.y) * sprigSun;
          reflectedLight.indirectDiffuse *= mix(.72,1.,sprigOpen);
          ${bladeLighting("sprigOpen", "sprigSun")}
        ` : ""}
      `);
      if (sheltered) {
        // Exposed surfaces share the retained water film. Bark darkens
        // more than enamel, and leaves pick up a tighter specular lobe.
        const bark = surface === "wood";
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <color_fragment>", `
            #include <color_fragment>
            float exteriorFilm = clamp(uSurfaceLight.y, 0., 1.);
            diffuseColor.rgb *= 1. - ${bark ? ".28" : ".09"} * exteriorFilm;
          `)
          .replace("#include <roughnessmap_fragment>", `
            #include <roughnessmap_fragment>
            roughnessFactor *= 1. - ${bark ? ".20" : ".31"} * exteriorFilm;
          `);
      }
    };
    material.needsUpdate = true;
    return () => {
      material.onBeforeCompile = previous;
      material.customProgramCacheKey = previousKey;
      material.needsUpdate = true;
    };
  }

  dispose() {
    for (const restore of this.plantReceivers.values()) restore();
    this.plantReceivers.clear();
    this.facade?.texture.dispose();
    this.eaves?.uStreetEaves.value.dispose();
    this.branches?.texture.dispose();
    this.scatter?.air?.texture.dispose();
    this.texture.dispose();
  }

  receive(material: Material) {
    // A cabinet casts onto the walk. On the cabinet itself sample only
    // overhanging geometry, never its own projected ground footprint.
    if (this.branches && material.userData.saigonGround === "furniture") {
      return this.receiveVertical(material, "furniture");
    }
    const previous = material.onBeforeCompile;
    const previousKey = material.customProgramCacheKey;
    const key = previousKey.call(material);
    const detail = this.branches;
    material.customProgramCacheKey = () => key + (detail ? "-street-sky-branches-v1" : "-street-sky-v3");
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer);
      if (shader.uniforms.uStreetIrradiance) return;
      shader.uniforms.uStreetIrradiance = { value: this.texture };
      if (detail) Object.assign(shader.uniforms, detail.uniforms);
      Object.assign(shader.uniforms, this.lights.uniforms);
      shader.uniforms.uStreetDomain = { value: this.bounds };
      shader.vertexShader = "varying vec3 vStreetPoint;\n" + shader.vertexShader.replace("#include <project_vertex>", `
        #include <project_vertex>
        vec4 streetPoint = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          streetPoint = instanceMatrix * streetPoint;
        #endif
        vStreetPoint = (modelMatrix * streetPoint).xyz;
      `);
      shader.fragmentShader = `varying vec3 vStreetPoint;
        uniform sampler2D uStreetIrradiance;
        uniform vec4 uStreetDomain;
        ${detail?.shader ?? ""}
        ${streetLightUniforms}
      ` + shader.fragmentShader.replace("#include <aomap_fragment>", `
        #include <aomap_fragment>
        vec2 fieldUV = (vStreetPoint.xz - uStreetDomain.xy) * uStreetDomain.z;
        vec2 offsetXZ = abs(vStreetPoint.xz - cameraPosition.xz);
        float weight = (1.-smoothstep(19.,27.,max(offsetXZ.x,offsetXZ.y))) * (1.-smoothstep(.45,1.5,vStreetPoint.y));
        if(weight>0. && all(lessThan(abs(fieldUV-.5),vec2(.5)))) {
          vec4 skySample = texture2D(uStreetIrradiance,fieldUV);
          vec2 occ = skySample.rg * weight;
          ${detail ? `
          // A sloped curb intercepts the ray above the road. The attachment
          // is zeroed while hardware owns the directional shadow.
          vec2 branchUV = fieldUV + uCanopyRay.xy * (vStreetPoint.y * uStreetDomain.z);
          float leafCover = branchShade(branchUV, vStreetPoint.y) * weight;
          occ.x = max(occ.x, leafCover);
          occ.y = max(occ.y, .19 * leafCover);
          ` : ""}
          float direct = (1.-occ.x*uStreetDomain.w) * (1.-.66*occ.y);
          reflectedLight.directDiffuse *= direct;
          reflectedLight.directSpecular *= direct;
          reflectedLight.indirectDiffuse *= 1.-occ.y*vec3(.74,.84,.94);
          reflectedLight.indirectSpecular *= 1.-occ.y;
          // Diffuse interreflection from ochre walls reaches the shaded floor.
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.084,.065,.046) * occ.x * uStreetDomain.w;
          ${streetLightFinish}
        }
      `);
    };
    material.needsUpdate = true;
    return () => {
      material.onBeforeCompile = previous;
      material.customProgramCacheKey = previousKey;
      material.needsUpdate = true;
    };
  }
}
