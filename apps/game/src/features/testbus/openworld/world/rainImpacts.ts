import { DynamicDrawUsage, InstancedBufferAttribute } from "three";

/** Water bodies supply their own ripples. On solid ground use the walker's floor. */
export type ImpactFloor = (x: number, z: number) => number | null;
export const IMPACT_SPAN = 26;
const HALF = IMPACT_SPAN / 2;
const wrap = (x: number, eye: number) => x - IMPACT_SPAN * Math.floor((x - eye + HALF) / IMPACT_SPAN);

function scatter(cycle: number, index: number) {
  let bits = Math.imul(cycle, 0x27d4eb2d) ^ Math.imul(index + 1, 0x85ebca77);
  bits = Math.imul(bits ^ (bits >>> 13), 0x9e3779b1);
  return ((bits ^ (bits >>> 16)) >>> 0) * IMPACT_SPAN / 4294967296;
}

/** Keep a splash in place for its whole lifetime. Query terrain only at birth
 * or when a drop wraps through a fully faded edge. Both eyes see the same hit. */
export class RainImpacts {
  readonly point: InstancedBufferAttribute;
  readonly seed: InstancedBufferAttribute;
  private readonly cycles: Int32Array;
  floor: ImpactFloor = () => 0;

  constructor(count: number, random: () => number) {
    this.cycles = new Int32Array(count).fill(-1);
    this.point = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
    this.point.setUsage(DynamicDrawUsage);
    this.seed = new InstancedBufferAttribute(new Float32Array(count * 2), 2);
    for (let i = 0; i < count; i++) {
      this.point.setZ(i, 2.6 + random() * 2.4);
      this.seed.setXY(i, random(), (i + random()) / count);
    }
  }

  move(time: number, eyeX: number, eyeZ: number, rain: number) {
    const count = Math.ceil(this.cycles.length * Math.min(1, rain * 1.05));
    const p = this.point;
    let changed = false;
    for (let i = 0; i < count; i++) {
      const cycle = Math.floor(time * p.getZ(i) + this.seed.getX(i) * 19.3);
      const born = cycle !== this.cycles[i];
      const x = wrap(born ? scatter(cycle, i * 2) : p.getX(i), eyeX);
      const z = wrap(born ? scatter(cycle, i * 2 + 1) : p.getY(i), eyeZ);
      if (!born && x === p.getX(i) && z === p.getY(i)) continue;
      this.cycles[i] = cycle;
      p.setXYZW(i, x, z, p.getZ(i), this.floor(x, z) ?? -1000);
      changed = true;
    }
    if (changed) p.needsUpdate = true;
    return count;
  }
}
