import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { canvasTexture, contact, material, random } from "../simulation/scene-kit";
import { makeMarketMeshBuilder } from "./binhTayMerchandise";
import { BINH_TAY_ANNEX_DATUM } from "./binhTayExpansionPlan";
import { BINH_TAY_FRESH_BAYS, BINH_TAY_FRESH_BENCH_X, fishShiftOpen } from "./binhTayVendorLayout";

const bay = BINH_TAY_FRESH_BAYS[1];
export const FISH_COUNTER = { x: BINH_TAY_FRESH_BENCH_X, z: bay.z + .53, w: .92, d: 2.38 };
const trays = [-.71, .34, .85] as const;

// An authored game shift, not claimed opening hours. Apply directly from the
// clock so Continue, time skips and a later stream-in all produce the same bay.
export function fishTrayCount(hour: number) {
  if (!fishShiftOpen(hour)) return 0;
  if (hour < 7 + 3 / 60 || hour >= 16 + 24 / 60) return 1;
  if (hour < 7 + 7 / 60 || hour >= 16.25) return 2;
  return 3;
}

// Silvery flank pointing up, dark back along one edge. The thin forked tail,
// gill and eye remain part of one indexed mesh; no per-fish materials.
export function icedFish() {
  const pieces: T.BufferGeometry[] = [];
  const tint = (g: T.BufferGeometry, color: number) => {
    const a = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
    const c = new T.Color(color);
    for (let i = 0; i < a.count; ++i) a.setXYZ(i, c.r, c.g, c.b);
    g.setAttribute("color", a);
    pieces.push(g);
    return a;
  };
  const body = new T.SphereGeometry(1, 12, 10).rotateZ(Math.PI / 2);
  const pos = body.attributes.position;
  const colors = tint(body, 0x9aaba5);
  const back = new T.Color(0x273f49), mid = new T.Color(0x96a7a2), belly = new T.Color(0xe7dac3);
  const c = new T.Color();
  for (let i = 0; i < pos.count; ++i) {
    const u = pos.getX(i), z = pos.getZ(i);
    const taper = 1 - .42 * u;
    pos.setXYZ(i, u * .155 - .034, pos.getY(i) * .029 * taper, z * .054 * taper + u * u * .011);
    if (z < 0) c.copy(mid).lerp(back, Math.min(1, -z * 1.55));
    else c.copy(mid).lerp(belly, Math.min(1, z * 1.38));
    c.multiplyScalar(.94 + .08 * Math.sin(u * 37 + z * 5));
    colors.setXYZ(i, c.r, c.g, c.b);
  }
  body.computeVertexNormals();
  for (const side of [-1, 1]) {
    tint(new T.SphereGeometry(1, 6, 4).scale(.057, .005, .014)
      .rotateY(-side * .56).translate(.148, 0, .011 + side * .024), 0x695848);
  }
  tint(new T.SphereGeometry(1, 7, 5).scale(.043, .005, .011)
    .rotateY(-.35).translate(-.031, .031, -.003), 0x776959);
  tint(new T.SphereGeometry(1, 8, 5).scale(.011, .006, .011).translate(-.148, .026, .002), 0xe4c89d);
  tint(new T.SphereGeometry(1, 8, 5).scale(.007, .005, .007).translate(-.149, .029, .002), 0x151c20);
  const geometry = mergeGeometries(pieces);
  pieces.forEach(g => g.dispose());
  return geometry;
}

function stockOnIce() {
  const { x, z } = FISH_COUNTER;
  const surface = new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .09 });
  const fish = new T.InstancedMesh(icedFish(), surface, trays.length * 3);
  fish.name = "BinhTay-iced-catch";
  fish.receiveShadow = true;
  const pose = new T.Object3D();
  const ice = new T.InstancedMesh(new T.OctahedronGeometry(1), material(0xc6d9d7, .38), trays.length * 64);
  ice.name = "BinhTay-crushed-ice";
  ice.receiveShadow = true;
  const rand = random(2304);
  for (const [i, dz] of trays.entries()) {
    for (let j = 0; j < 3; j++) {
      const size = .86 + rand() * .26;
      pose.position.set(x + (rand() - .5) * .13, bay.top + .079, z + dz + (j - 1) * .131);
      pose.rotation.set(.12 * rand(), (i === 1 ? Math.PI : 0) + (rand() - .5) * .20, 0);
      pose.scale.set(size, 1, i === 1 ? .8 : 1);
      pose.updateMatrix();
      fish.setMatrixAt(i * 3 + j, pose.matrix);
      fish.setColorAt(i * 3 + j, new T.Color([0xedfaff, 0xffded4, 0xdbe3db][i]));
    }
    for (let k = 0; k < 64; k++) {
      pose.position.set(x + ((k % 8) - 3.5) * .076 + (rand() - .5) * .029, bay.top + .041,
        z + dz + (Math.floor(k / 8) - 3.5) * .051 + (rand() - .5) * .023);
      pose.rotation.set(.3 * rand(), rand() * 3, rand() * .28);
      pose.scale.set(.034 + rand() * .022, .012 + rand() * .016, .028 + rand() * .012);
      pose.updateMatrix();
      ice.setMatrixAt(i * 64 + k, pose.matrix);
      ice.setColorAt(i * 64 + k, new T.Color().setScalar(.48 + rand() * .50));
    }
  }
  // Compute against the full catch before hiding any instances for the first visit.
  fish.computeBoundingSphere();
  ice.computeBoundingSphere();
  return { fish, ice };
}

// A separate stainless basin of unsorted grey prawns by the scale. Dark bands
// across the raw shells are picked up by the aisle light, not emissive paint.
function prawnPan() {
  const bowl = makeMarketMeshBuilder();
  const profile = [[0, 0], [.16, 0], [.215, .075], [.21, .085], [.205, .065], [.15, .012], [0, .012]];
  bowl.add(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 28), 0x9cacae);
  const shells = makeMarketMeshBuilder();
  shells.add(new T.CylinderGeometry(.185, .154, .039, 20).translate(0,.034,0), 0x6b6358);
  const rand = random(945);
  const arc = new T.TorusGeometry(.028, .009, 4, 6, 2.52);
  const p = arc.attributes.position;
  for (let j = 0; j < p.count; ++j) {
    const t = arc.attributes.uv.getX(j), k = 1 - t * .67;
    p.setXYZ(j, T.MathUtils.lerp(.028 * Math.cos(t * 2.52), p.getX(j), k),
      T.MathUtils.lerp(.028 * Math.sin(t * 2.52), p.getY(j), k), p.getZ(j) * k);
  }
  arc.computeVertexNormals();
  // Reuse one tapered shell, stagger the orientations and settle the rim row.
  for (let i = 0; i < 67; ++i) {
    const r = .16 * Math.sqrt(i / 67), a = i * 2.4;
    shells.add(arc.clone().rotateX(-1.35).rotateY(rand() * 6)
      .translate(r * Math.cos(a), .074 - r * .09 + .009 * rand(), r * Math.sin(a)),
      [0x967d69, 0xc7a995, 0x706e5a, 0x8f8981][i % 4], .32);
  }
  arc.dispose();
  const pan = bowl.mesh(new T.MeshStandardMaterial({ vertexColors: true, metalness: .37, roughness: .42 }));
  pan.position.set(FISH_COUNTER.x, bay.top, FISH_COUNTER.z - .19);
  const prawns = shells.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .35 }));
  prawns.name = "BinhTay-counter-prawns";
  pan.add(prawns);
  return { pan, prawns };
}

// Transparent pigment and specular highlights retain the actual terrazzo under
// the splash. No additional floor slab, scene capture, light or collision.
function washMark(workspace: T.Group) {
  const map = canvasTexture(192, 384, ctx => {
    const rand = random(1117);
    // Long irregular rinse trails coalesce at the tub; leave most of the
    // customer's aisle dry. All contours are deterministic over reloads.
    const pool = (x: number, y: number, w: number, h: number, alpha: number) => {
      ctx.fillStyle = `rgba(41,50,46,${alpha})`;
      ctx.beginPath();
      const phase = rand() * 6;
      const count = w > 8 ? 128 : 12;
      for (let i = 0; i < count; ++i) {
        const a = 2 * Math.PI * i / count;
        const r = .85 + .12 * Math.sin(a * 5 + phase) + .08 * Math.sin(a * 11) + rand() * .11;
        const px = x + r * w * Math.cos(a), py = y + r * h * Math.sin(a);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };
    pool(105, 156, 43, 97, .39);
    pool(70, 247, 51, 58, .34);
    pool(112, 286, 31, 49, .32);
    pool(61, 242, 45, 34, .58);
    pool(79, 186, 14, 66, .34);
    for (let i = 0; i < 95; ++i) {
      const y = 51 + rand() * 276;
      const x = (y > 214 ? 76 : 95) + (rand() - .5) * 115;
      const r = rand() * (i < 13 ? 5 : 1.8);
      pool(x, y, r + .4, r * 1.35 + .4, .42);
    }
  });
  const wet = new T.MeshStandardMaterial({ map, transparent: true, roughness: .19, depthWrite: false });
  const floor = contact(workspace, FISH_COUNTER.x - .16, BINH_TAY_ANNEX_DATUM + .014, FISH_COUNTER.z + .58, 3.2, 6.4, wet);
  floor.name = "BinhTay-fish-wash";
  return { wet, floor };
}

export function dressFishCounter(workspace: T.Group) {
  const { x, z } = FISH_COUNTER;
  const shells = makeMarketMeshBuilder();
  for (const dz of trays) {
    shells.block(x, bay.top + .015, z + dz, .66, .03, .45, 0x788785);
    for (const side of [-1, 1]) {
      shells.block(x + side * .323, bay.top + .05, z + dz, .012, .056, .45, 0x879a9e);
      shells.block(x, bay.top + .05, z + dz + side * .218, .65, .056, .012, 0x91a4a8);
    }
  }
  const buckets = makeMarketMeshBuilder();
  // The working buckets nest below the bench, never in the customer's path.
  for (const [i, dz] of [-.67, -.31, .64].entries()) {
    const color = [0x922e28, 0x435f63, 0xa44735][i];
    const profile = [[0, 0], [.124, 0], [.16, .29], [.165, .29], [.165, .303], [.15, .303], [.116, .014], [0, .014]];
    const px = x - .15;
    const bottom = BINH_TAY_ANNEX_DATUM;
    buckets.add(new T.LatheGeometry(profile.map(([u, y]) => new T.Vector2(u, y)), 18)
      .translate(px, bottom, z + dz), color, .21);
    buckets.add(new T.TorusGeometry(.16, .005, 4, 16, Math.PI).rotateY(Math.PI / 2)
      .rotateZ(.55).translate(px, bottom + .25, z + dz), 0x676e6c);
  }
  const { pan, prawns } = prawnPan();
  const { fish, ice } = stockOnIce();
  workspace.add(pan, fish, ice,
    shells.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .49, metalness: .36 })),
    buckets.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .78 })));
  const { wet, floor } = washMark(workspace);
  let lastMinute = -1;
  return (hour: number) => {
    const minute = Number.isFinite(hour) ? Math.floor(hour * 60 + 1e-8) : 0;
    if (minute === lastMinute) return;
    lastMinute = minute;
    const clock = minute / 60;
    const count = fishTrayCount(clock);
    fish.count = count * 3;
    ice.count = count * 64;
    fish.visible = ice.visible = prawns.visible = count > 0;
    wet.opacity = .8 * T.MathUtils.clamp(Math.min((clock - 6.8) / .28, 17.5 - clock), 0, 1);
    floor.visible = wet.opacity > 0;
  };
}

// This basket is a child of the hydrated scale kit, not the counter: if its
// independent GLB load fails there must never be a basket floating in air.
export function buildWeighingBasket() {
  const basket = makeMarketMeshBuilder();
  const rim = 0x15715b;
  for (const [r, y] of [[.088,.005], [.11,.047], [.125,.079]]) {
    basket.add(new T.TorusGeometry(r, .005, 4, 22).rotateX(-Math.PI / 2).translate(0,y,0), rim);
  }
  for (let k = 0; k < 28; k++) {
    const a = k * 2 * Math.PI / 28;
    basket.add(new T.CylinderGeometry(.004, .003, .083, 4).rotateZ(-.45).translate(.106,.041,0).rotateY(a), rim);
  }
  basket.add(new T.CylinderGeometry(.115,.085,.060,18).translate(0,.035,0), 0x7b7464);
  const arc = new T.TorusGeometry(.024, .008, 3, 5, 2.28).rotateX(-1.43);
  for (let i = 0; i < 18; i++) {
    const r = .085 * Math.sqrt(i / 18), a = i * 2.4;
    basket.add(arc.clone().rotateY(i * 1.4).translate(r * Math.cos(a), .076 - .12 * r, r * Math.sin(a)),
      [0x9f947e, 0xbb997c, 0x85796c][i % 3]);
  }
  arc.dispose();
  return basket.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 }));
}
