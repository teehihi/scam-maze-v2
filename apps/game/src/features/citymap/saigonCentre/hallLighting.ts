import * as T from 'three';
import { axis, type Studio } from './atelier';
import { bodyCare, floorPlan, hallFixtures } from './fit';
import type { Bay } from './geometry';
import { GROUND, ORIGIN_X, ORIGIN_Z, type Deck } from './plan';
import type { Mill } from './studio';

export function hasShowroomLighting(deck: Deck) {
  return deck.label === 'B1' || deck.label === 'L2';
}

export function usesHallLightField(deck: Deck) {
  return hasShowroomLighting(deck) || deck.label === 'L3' || deck.label === 'L4' || deck.label === 'L5';
}

/** Stamp contact, lamp spill and colour temperature from this floor's actual
 * leases. The lower podium runs farther east. Four samples per metre keep
 * the extra field below 0.8 MiB, released when the floor is retired. */
export function hallLightField(deck: Deck = GROUND) {
  const scale = deck === GROUND ? 6 : 4;
  const width = (deck === GROUND ? 128 : 132) * scale,
    height = 96 * scale;
  const pixels = new Uint8Array(width * height * 4);
  const floor = floorPlan(deck);
  function stamp(b: Bay, depth: number, brightness: number, cool: boolean, tall: boolean, contact = 1) {
    const hw = b.width / 2,
      hd = depth / 2;
    const sx = Math.abs(b.dx) * hw + Math.abs(b.dz) * hd + 2.3;
    const sz = Math.abs(b.dz) * hw + Math.abs(b.dx) * hd + 2.3;
    const x0 = Math.max(0, Math.floor((96 + b.x - sx) * scale));
    const z0 = Math.max(0, Math.floor((48 + b.z - sz) * scale));
    const x1 = Math.min(width, Math.ceil((96 + b.x + sx) * scale));
    const z1 = Math.min(height, Math.ceil((48 + b.z + sz) * scale));
    for (let z = z0; z < z1; z++) {
      const dz = (z + 0.5) / scale - 48 - b.z;
      for (let x = x0; x < x1; x++) {
        const dx = (x + 0.5) / scale - 96 - b.x;
        const du = Math.max(0, Math.abs(dx * b.dx + dz * b.dz) - hw);
        const dv = Math.max(0, Math.abs(dx * b.dz - dz * b.dx) - hd);
        const r2 = du * du + dv * dv;
        if (r2 > 5.29) continue;
        const i = (z * width + x) * 4;
        const spill = Math.max(0, 1 - r2 / 5.29);
        pixels[i] = Math.max(pixels[i], (255 * contact) / (1 + r2 * 7));
        pixels[i + 1] = Math.max(pixels[i + 1], 255 * brightness * spill * spill);
        if (cool) pixels[i + 2] = Math.max(pixels[i + 2], 255 * brightness * spill);
        if (tall) pixels[i + 3] = Math.max(pixels[i + 3], 255 / (1 + r2 * 1.6));
      }
    }
  }
  for (const room of floor.rooms) {
    const { s, walls } = room;
    const cool = (deck.label === 'L5' && (s.use === 'sushi' || s.use === 'dessert')) || s.id === 'L3-28' || s.use === 'cosmetics' || s.use === 'watch' || (deck !== GROUND && s.use === 'optics');
    for (const wall of walls) stamp(wall.b, wall.depth, wall.kind === 'window' ? 0.78 : 0, cool, true);
    for (const i of hallFixtures(room)) {
      const power = i.kind === 'wall' || i.kind === 'mannequin' ? 0.86 : bodyCare(i.use) ? 1 : 0.45;
      const local = deck.label !== 'L5' ? power
        : i.kind === 'kitchen' ? .87
        : i.kind === 'counter' || i.kind === 'host' ? .84
        : i.kind === 'table' || i.kind === 'booth' || i.kind === 'pod' ? .61
        : power;
      // The collision outline of open furniture includes air between the legs.
      // Leave room for the individual foot shadows drawn by the joinery.
      let contact = 1;
      if (s.id === 'L5-14') {
        if (i.kind === 'cabinet') contact = 0.18;
        if (i.kind === 'pod' || i.kind === 'seat') contact = 0.49;
      }
      if ((s.id === 'L4-15' || s.id === 'L4-16') && (i.kind === 'booth' || i.kind === 'table'))
        contact = 0.42;
      stamp(i.b, i.depth, local, cool, false, contact);
    }
  }
  for (const [x, z] of floor.columns) stamp(axis(x, z, 0, 0.79), 0.79, 0, false, true);
  const map = new T.DataTexture(pixels, width, height, T.RGBAFormat);
  map.name = 'Saigon Centre • ' + deck.label + ' light field';
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** Reflect the existing concourse geometry in polished flooring. The low detail
 * batches share their buffers and shader with the live floor. Leave stock,
 * glass and floors out of this pass. Keep the original projection between
 * updates so highlights stay fixed to the architecture as the player moves. */
export function makeHallLighting(
  detail: T.Group,
  studio: Studio,
  mill: Mill,
  compact: boolean,
  deck: Deck = GROUND,
) {
  // A neighbouring storey may be visible through the atrium. Never share
  // its floor datum, reflection projection or light field with this one.
  const { uHall, uMirror, uMirrorMatrix, uReflect } = deck === GROUND ? mill.common : studio.solid.uniforms;
  const light = hallLightField(deck);
  uHall.value = light;
  const model = new T.Group();
  model.position.set(ORIGIN_X, 0, ORIGIN_Z);
  detail.traverse((m) => {
    if (m instanceof T.Mesh && !(m instanceof T.InstancedMesh) && m.material === studio.solid)
      model.add(new T.Mesh(m.geometry, studio.solid));
  });
  const eye = new T.PerspectiveCamera();
  const forward = new T.Vector3(),
    lastView = new T.Vector3(),
    previous = new T.Vector3();
  const clear = new T.Color();
  let target: T.WebGLRenderTarget | undefined;
  let lastNight = -1;
  function draw(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
    camera.getWorldDirection(forward);
    if (forward.y > 0.65 || renderer.xr.isPresenting || camera.position.y <= deck.y) return;
    if (!target) {
      target = new T.WebGLRenderTarget(compact ? 320 : 512, compact ? 180 : 288, {
        minFilter: T.LinearMipmapLinearFilter,
        generateMipmaps: true,
      });
      target.texture.name = 'Saigon Centre • ' + deck.label + ' stone reflection';
    } else if (
      uMirror.value === target.texture &&
      previous.distanceToSquared(camera.position) < (compact ? 0.36 : 0.06) &&
      lastView.dot(forward) > 0.991 &&
      Math.abs(mill.common.uNight.value - lastNight) < 0.075
    ) {
      uReflect.value = 1;
      return;
    }
    previous.copy(camera.position);
    lastView.copy(forward);
    lastNight = mill.common.uNight.value;
    eye.position.copy(camera.position);
    eye.position.y = 2 * deck.y - eye.position.y;
    eye.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    eye.up.y *= -1;
    forward.y *= -1;
    eye.lookAt(forward.add(eye.position));
    eye.projectionMatrix.copy(camera.projectionMatrix);
    // Overscan leaves room for a turn before the next refresh.
    eye.projectionMatrix.elements[0] *= 0.81;
    eye.projectionMatrix.elements[5] *= 0.81;
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    eye.updateMatrixWorld();
    const prev = renderer.getRenderTarget(),
      face = renderer.getActiveCubeFace();
    const mip = renderer.getActiveMipmapLevel(),
      alpha = renderer.getClearAlpha();
    const shadow = renderer.shadowMap.needsUpdate;
    renderer.getClearColor(clear);
    uMirror.value = null;
    uReflect.value = 0;
    try {
      renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 0);
      if (!renderer.autoClear) renderer.clear();
      renderer.render(model, eye);
      uMirrorMatrix.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
      uMirror.value = target.texture;
      uReflect.value = 1;
    } finally {
      renderer.setClearColor(clear, alpha);
      renderer.setRenderTarget(prev, face, mip);
      renderer.shadowMap.needsUpdate = shadow;
    }
  }
  function dispose() {
    uReflect.value = 0;
    uMirror.value = null;
    uHall.value = null;
    target?.dispose();
    light.dispose();
    model.clear();
  }
  return {
    draw,
    dispose,
    suspend() {
      uReflect.value = 0;
    },
  };
}
