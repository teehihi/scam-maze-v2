import * as T from 'three';
import { mouthfuls } from '../../../../game/narrative/chapter1/riceMeal';
import type { BiteFrame } from './riceRestaurant';

// Local +Z points towards the diner. Dimensions (metres) include the 1.4 mm
// base of the tray. The bowl is centred at the origin; the tang runs along +Z.
// Lay the bowl behind the ceramic rim, angling the tang into the narrow
// gap before the tray wall. Dock, pickup and return share this same frame.
const dockYaw = .057, dockPitch = .06;
const dock = new T.Vector3(.128, .0016, -.08);
const ready = new T.Vector3(.108, .091, .029);
const hover = new T.Vector3(.104, .136, .134);
const linear = T.MathUtils.lerp;
const smooth = T.MathUtils.smoothstep;

// Small local reflection probe for the stainless cutlery. Outdoor and lab
// lighting can have no environment map; then a bare metallic BRDF goes flat
// and dark on the tray. Broad shade/sky bands keep the same steel legible
// from the seated camera without painting a white streak onto the model.
function cutleryReflections() {
  const width = 64, height = 32;
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const up = -Math.cos(Math.PI * (y + .5) / height);
    for (let x = 0; x < width; x++) {
      const angle = Math.PI * 2 * (x + .5) / width;
      const sky = smooth(up, -.12, .64);
      const opening = smooth(Math.cos(angle - 1.8), .10, .91);
      const shade = smooth(Math.cos(angle + .8), -.18, .84);
      const softSpecular = opening * smooth(up, -.24, .16) * (1 - smooth(up, .45, .90));
      const light = .095 + .18 * sky + .12 * sky * shade + .53 * softSpecular;
      const i = (y * width + x) * 4;
      pixels[i] = Math.round(light * 251);
      pixels[i + 1] = Math.round(light * 253);
      pixels[i + 2] = Math.round(light * 255);
      pixels[i + 3] = 255;
    }
  }
  const map = new T.DataTexture(pixels, width, height);
  map.mapping = T.EquirectangularReflectionMapping;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.colorSpace = T.LinearSRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

function steelSpoon() {
  const spoon = new T.Group();
  spoon.name = 'alex-stainless-spoon';
  const steel = new T.MeshStandardMaterial({
    name: 'inox-cutlery', color: 0xe0e3e5, metalness: .88, roughness: .22, side: T.DoubleSide,
    envMap: cutleryReflections(), envMapIntensity: .92,
  });
  // A pressed oval basin with a rolled lip and thin outer wall. The neck is raised
  // off the table; its curled wide end forms the second resting contact.
  const bowl = new T.LatheGeometry([
    [0, .001], [.0055, .00142], [.0105, .0027], [.0145, .0049], [.017, .0079],
    [.0177, .0093], [.0181, .0094], [.0185, .0091], [.018, .00745],
    [.0151, .0039], [.011, .0016], [.005, .00032], [0, 0],
  ].map(([x, y]) => new T.Vector2(x, y)), 56);
  bowl.scale(1, 1, 1.43);
  const handle = new T.Shape();
  handle.moveTo(-.004, 0);
  handle.bezierCurveTo(-.0024, .035, -.0062, .085, -.0092, .119);
  handle.bezierCurveTo(-.010, .135, .010, .135, .0092, .119);
  handle.bezierCurveTo(.0062, .085, .0024, .035, .004, 0);
  const stem = new T.ExtrudeGeometry(handle, { depth: .0011, bevelThickness: .00036, bevelSize: .00048, bevelSegments: 3 });
  stem.rotateX(Math.PI / 2);
  const p = stem.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const d = p.getZ(i);
    p.setY(i, p.getY(i) + neckY(d + .023) - p.getX(i) ** 2 * 11);
  }
  stem.translate(0, 0, .023);
  stem.computeVertexNormals();
  const cup = new T.Mesh(bowl, steel), tang = new T.Mesh(stem, steel);
  cup.receiveShadow = tang.receiveShadow = true;
  spoon.add(cup, tang);
  return spoon;
}
function neckY(z: number) {
  const t = (z - .023) / .131;
  return .0096 + t * (.051 - .050 * t);
}
export const pinch = new T.Vector3(0, neckY(.087) - .00055, .087);

function serving(portion: T.Object3D, width: number, height: number, depth: number) {
  const node = portion.clone(true);
  node.position.set(0, 0, 0);
  node.visible = true;
  const size = new T.Box3().setFromObject(node).getSize(new T.Vector3());
  node.scale.multiplyScalar(Math.min(width / size.x, height / size.y, depth / size.z));
  return node;
}

export function makeRiceSpoon(portions: ReadonlyMap<string, T.Object3D>) {
  const spoon = steelSpoon(), load = new T.Group();
  load.name = 'alex-lifted-mouthful';
  spoon.add(load);
  let loaded = -1;
  const pick = new T.Vector3(), approach = new T.Vector3(), towardLips = new T.Vector3();
  const turn = (yaw: number, pitch: number, roll = 0) => spoon.rotation.set(pitch, yaw, roll, 'YXZ');
  function animate(frame: BiteFrame | null, mouth: T.Vector3) {
    load.visible = false;
    if (!frame) {
      spoon.position.copy(dock);
      turn(dockYaw, dockPitch);
      return;
    }
    const { phase, index, progress: t } = frame;
    const k = smooth(t, 0, 1);
    const [rice, side] = mouthfuls[index];
    const ricePart = portions.get(rice)!;
    pick.copy(ricePart.position);
    // The outer row of rice is on the sloped porcelain. Clear it with the
    // leading edge of the tilted bowl, not just its centre.
    pick.y = Math.max(pick.x < -.04 ? .023 : .017, pick.y + .005);
    approach.copy(pick).add(new T.Vector3(.041, .052, .024));
    towardLips.copy(mouth).add(new T.Vector3(.018, -.017, -.067));
    load.visible = phase === 'lift' || (phase === 'eat' && t < .62);
    if (load.visible && loaded !== index) {
      // Share the ordered food meshes, including its texture and selected main.
      // Never resize an original portion or touch the plate's scale.
      load.clear();
      const grains = serving(ricePart, .030, .021, .041);
      grains.position.y = .003;
      const garnish = serving(portions.get(side)!, .025, .012, .028);
      garnish.position.set(0, new T.Box3().setFromObject(grains).max.y - .002, -.002);
      load.add(grains, garnish);
      loaded = index;
    }
    const angle = .82 + index * .037;
    const p = spoon.position;
    switch (phase) {
      case 'grasp': {
        const lift = smooth(t, .48, 1);
        p.lerpVectors(dock, ready, lift);
        turn(linear(dockYaw, .52, lift), linear(dockPitch, -.21, lift));
        break;
      }
      case 'lower':
        p.lerpVectors(ready, approach, k);
        p.y += .029 * 4 * k * (1 - k);
        turn(linear(.52, angle, k), linear(-.21, -.40, k));
        break;
      case 'scoop':
        p.lerpVectors(approach, pick, k);
        p.y = linear(approach.y, pick.y, smooth(t, 0, .76));
        turn(angle, -.40 - .23 * k, -.055 * k);
        break;
      case 'lift':
        // Approach from the side of the mouth rather than cocking the wrist back
        // toward the shoulder. Finger contact stays in the spoon-local frame.
        p.lerpVectors(pick, towardLips, k);
        p.y += .072 * 4 * k * (1 - k);
        p.x += .022 * 4 * k * (1 - k);
        turn(linear(angle, 1.56, k), linear(-.630, .12, smooth(t, 0, .92)), -.055 * (1 - k));
        break;
      case 'eat':
        p.lerpVectors(towardLips, mouth, k);
        turn(linear(1.56, 1.67, k), linear(.12, .20, k));
        break;
      case 'chew': {
        const lower = smooth(t, 0, .76);
        p.lerpVectors(mouth, hover, lower);
        p.z -= .046 * 4 * lower * (1 - lower);
        turn(linear(1.67, .88, lower), linear(.20, -.1, lower));
        break;
      }
      case 'swallow':
        p.copy(hover);
        turn(.88, -.1);
        break;
      case 'return': {
        const settle = smooth(t, 0, .71);
        p.lerpVectors(hover, dock, settle);
        p.y += .018 * 4 * settle * (1 - settle);
        turn(linear(.88, dockYaw, settle), linear(-.1, dockPitch, settle));
      }
    }
  }
  animate(null, hover);
  return { spoon, animate, dispose() { load.clear(); } };
}
