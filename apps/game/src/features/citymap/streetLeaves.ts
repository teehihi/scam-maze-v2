import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  InstancedMesh, MathUtils, MeshStandardMaterial, Object3D, Vector2,
} from "three";
import { localWind } from "../testbus/openworld/world/windShelter";
import type { WaterWeather } from "../testbus/openworld/world/waterWeather";
import { CURB_HEIGHT } from "../testbus/openworld/simulation/boarding";

type Crown = { x: number; z: number; rx: number; rz: number };
type Leaf = {
  x: number; z: number; bearing: number; size: number; friction: number;
  checkedX: number; checkedZ: number; speed: number; tint: number;
};
const LIMIT = 64;
const tones = [0x857533, 0x916236, 0x696727, 0x885131, 0xb48d44];

function leafShape() {
  const g = new BufferGeometry();
  // A folded 13 cm lanceolate blade. The tips and vein touch the pavement.
  g.setAttribute("position", new Float32BufferAttribute([
    0,0,-.071, -.021,.006,-.015, -.019,.004,.026,
    0,0,.059, .021,.008,.026, .018,.003,-.018, 0,0,0,
  ],3));
  g.setIndex([0,1,6, 1,2,6, 2,3,6, 3,4,6, 4,5,6, 5,0,6]);
  g.computeVertexNormals();
  return g;
}

/** Local, deterministic street litter. A gust can break static friction,
 * while wet leaves stick. Only approved flat sidewalk faces can carry them. */
export class StreetLeaves {
  readonly mesh = new InstancedMesh(leafShape(), new MeshStandardMaterial({
    side: DoubleSide, roughness: .81,
  }), LIMIT);
  private readonly patches = new Map<Crown, Leaf[]>();
  private readonly velocity = new Vector2();
  private readonly transform = new Object3D();
  private readonly color = new Color();
  private oldX = Infinity;
  private oldZ = Infinity;
  private lastTime = 0;

  private readonly crowns: readonly Crown[];
  private readonly paved: (x: number, z: number) => boolean;

  constructor(crowns: readonly Crown[], paved: (x: number, z: number) => boolean) {
    this.crowns = crowns;
    this.paved = paved;
    this.mesh.name = "saigon-fallen-leaves";
    this.mesh.count = 0;
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false; // The local pool follows the nearest visible tree bases.
    this.mesh.visible = false;
  }

  private collect(x: number, z: number) {
    this.oldX = x;
    this.oldZ = z;
    for (const c of this.patches.keys()) {
      if ((c.x-x)**2 + (c.z-z)**2 > 25**2) this.patches.delete(c);
    }
    for (const c of this.crowns) {
      if ((c.x-x)**2 + (c.z-z)**2 > 23**2 || this.patches.has(c)) continue;
      let seed = Math.imul(Math.round(c.x*100), 7919) ^ Math.imul(Math.round(c.z*100), 13417);
      const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
      const patch: Leaf[] = [];
      for (let i=0; i<6; i++) {
        const angle = random() * Math.PI * 2, reach = .49 + random() * Math.min(1.75,c.rx,c.rz);
        const px = c.x + Math.cos(angle)*reach, pz = c.z + Math.sin(angle)*reach;
        if (!this.paved(px,pz)) continue;
        patch.push({
          x:px, z:pz, checkedX:px, checkedZ:pz, speed:0,
          bearing:random()*Math.PI*2, friction:.18+random()*.22,
          size:.61+random()*.55, tint:tones[Math.floor(random()*tones.length)],
        });
      }
      this.patches.set(c,patch);
    }
  }

  update(x: number, z: number, time: number, wet: number, air: WaterWeather) {
    if ((x-this.oldX)**2 + (z-this.oldZ)**2 >= 16) this.collect(x,z);
    const dt = MathUtils.clamp(time-this.lastTime,0,.075);
    this.lastTime = time;
    let count = 0;
    const m = this.transform;
    for (const patch of this.patches.values()) for (const leaf of patch) {
      if (count >= LIMIT) break;
      const d2 = (leaf.x-x)**2 + (leaf.z-z)**2;
      if (d2 > 17**2) continue;
      const dir = localWind(this.velocity, leaf.x,CURB_HEIGHT,leaf.z,air.windX,air.windZ);
      const crest = Math.sin((leaf.x * air.windX + leaf.z * air.windZ)*.24 - time*1.26);
      const pressure = air.windStrength * dir.length() * (.71 + .42*crest);
      const slip = Math.max(0, pressure - leaf.friction - wet*.87);
      leaf.speed = MathUtils.damp(leaf.speed, slip*1.8, 5 + wet*12, dt);
      if (leaf.speed > .006) {
        const px = leaf.x + dir.x*dt*leaf.speed, pz = leaf.z + dir.y*dt*leaf.speed;
        if ((px-leaf.checkedX)**2 + (pz-leaf.checkedZ)**2 > .0036) {
          if (this.paved(px,pz)) { leaf.checkedX=px; leaf.checkedZ=pz; }
          else leaf.speed = 0;
        }
        if (leaf.speed) {
          leaf.x = px; leaf.z = pz;
          leaf.bearing += leaf.speed * dt * (1.6 + 4 * leaf.friction);
        }
      }
      const size = leaf.size * (1 - MathUtils.smoothstep(d2,12**2,17**2));
      const lift = Math.min(.09, leaf.speed*.16) * Math.abs(Math.sin(time*9 + leaf.bearing));
      m.position.set(leaf.x, CURB_HEIGHT+.008+lift, leaf.z);
      m.rotation.set(lift*5,leaf.bearing,lift*4);
      m.scale.setScalar(size);
      m.updateMatrix();
      this.mesh.setMatrixAt(count,m.matrix);
      this.mesh.setColorAt(count++,this.color.setHex(leaf.tint).multiplyScalar(1 - .35*wet));
    }
    this.mesh.count = count;
    this.mesh.visible = count>0;
    if (count) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }
  }
}
