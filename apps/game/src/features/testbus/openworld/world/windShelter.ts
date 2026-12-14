import { DataTexture, LinearFilter, MathUtils, RGBAFormat, Vector2, Vector3 } from "three";

/** One metre cells. Store shelter from the west, east, north and south so
 * a turning squall can change direction without rasterising the blocks. */
const SIDE = 96, STEP = 16;
type Block = { x0: number; x1: number; z0: number; z1: number; heightM: number; walkable?: boolean };
type Roof = Omit<Block, "heightM"> & { roofY: number };

export const windShelterUniforms = {
  uWindShelter: { value: null as DataTexture | null },
  uWindArea: { value: new Vector3() },
};

export class WindShelter {
  private readonly pixels = new Uint8Array(SIDE * SIDE * 4);
  readonly texture = new DataTexture(this.pixels, SIDE, SIDE, RGBAFormat);
  readonly area = new Vector3();

  private readonly blocks: readonly Block[];
  private readonly roofs: readonly Roof[];

  constructor(blocks: readonly Block[], roofs: readonly Roof[]) {
    this.blocks = blocks;
    this.roofs = roofs;
    this.texture.name = "saigon-wind-shelter";
    this.texture.minFilter = this.texture.magFilter = LinearFilter;
  }

  move(x: number, z: number) {
    const left = Math.round(x / STEP) * STEP - SIDE / 2;
    const top = Math.round(z / STEP) * STEP - SIDE / 2;
    if (this.area.z && this.area.x === left && this.area.y === top) return false;
    this.area.set(left, top, 1 / SIDE);
    this.pixels.fill(0);
    for (const b of this.blocks) {
      if (b.walkable || b.heightM < 1.2) continue;
      const span = Math.min(15, b.heightM * 1.45);
      const x0 = b.x0 - left, z0 = b.z0 - top, x1 = b.x1 - left, z1 = b.z1 - top;
      if (x0 > SIDE + span || z0 > SIDE + span || x1 < -span || z1 < -span) continue;
      const peak = 224 * Math.min(1, b.heightM / 4.5);
      const lastX = Math.min(SIDE, Math.ceil(x1 + span)), lastZ = Math.min(SIDE, Math.ceil(z1 + span));
      for (let j = Math.max(0, Math.floor(z0 - span)); j < lastZ; j++) {
        const dz = Math.max(0, z0 - j - .5, j + .5 - z1);
        for (let i = Math.max(0, Math.floor(x0 - span)); i < lastX; i++) {
          const dx = Math.max(0, x0 - i - .5, i + .5 - x1);
          const k = 4 * (j * SIDE + i);
          // Air flows along the wall. Shelter across it fades outside the
          // building's width, with a small wake extending past the corners.
          if (dz === 0 || (dx > 0 && dz < 1 + .16*dx)) {
            const value = peak * (1 - dx / span) * (1 - dz / (1 + .16*dx));
            if (i + .5 >= x0) this.pixels[k] = Math.max(this.pixels[k], value);
            if (i + .5 <= x1) this.pixels[k+1] = Math.max(this.pixels[k+1], value);
          }
          if (dx === 0 || (dz > 0 && dx < 1 + .16*dz)) {
            const value = peak * (1 - dz / span) * (1 - dx / (1 + .16*dz));
            if (j + .5 >= z0) this.pixels[k+2] = Math.max(this.pixels[k+2], value);
            if (j + .5 <= z1) this.pixels[k+3] = Math.max(this.pixels[k+3], value);
          }
        }
      }
    }
    for (const roof of this.roofs) {
      if (roof.roofY > 7 || roof.roofY < 1.2) continue;
      const lastX = Math.min(SIDE, Math.ceil(roof.x1 - left - .5));
      const lastZ = Math.min(SIDE, Math.ceil(roof.z1 - top - .5));
      for (let j = Math.max(0, Math.ceil(roof.z0 - top - .5)); j < lastZ; j++) {
        for (let i = Math.max(0, Math.ceil(roof.x0 - left - .5)); i < lastX; i++) {
          const k = 4 * (j * SIDE + i);
          for (let c = k; c < k+4; c++) this.pixels[c] = Math.max(this.pixels[c], 109);
        }
      }
    }
    this.texture.needsUpdate = true;
    windShelterUniforms.uWindShelter.value = this.texture;
    windShelterUniforms.uWindArea.value = this.area;
    return true;
  }

  dispose() {
    if (windShelterUniforms.uWindShelter.value === this.texture) {
      windShelterUniforms.uWindShelter.value = null;
      windShelterUniforms.uWindArea.value = new Vector3();
    }
    this.texture.dispose();
  }
}

/** Match the linearly filtered vertex lookup for nearby rain, leaves and sound. */
export function localWind(out: Vector2, x: number, y: number, z: number, wx: number, wz: number) {
  out.set(wx,wz);
  const data = windShelterUniforms.uWindShelter.value?.image.data;
  if (!(data instanceof Uint8Array)) return out;
  const o = windShelterUniforms.uWindArea.value;
  const u = x-o.x-.5, v = z-o.y-.5;
  const edge = Math.max(Math.abs(u+.5-SIDE/2),Math.abs(v+.5-SIDE/2));
  if (edge >= 39 || y >= 13) return out;
  const scale = (1 - MathUtils.smoothstep(edge, 25, 39)) * (1 - MathUtils.smoothstep(y, 2, 13)) / 255;
  const i = Math.floor(u), j = Math.floor(v), base = 4 * (j * SIDE + i);
  const sx = u-i, sz = v-j, row = 4 * SIDE;
  const sample = (k: number) => (data[k]*(1-sx) + data[k+4]*sx)*(1-sz)
    + (data[k+row]*(1-sx) + data[k+row+4]*sx)*sz;
  out.x *= 1 - scale * sample(base + (wx < 0 ? 1 : 0));
  out.y *= 1 - scale * sample(base + (wz < 0 ? 3 : 2));
  return out;
}
