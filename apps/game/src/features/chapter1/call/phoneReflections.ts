/**
 * Studio reflections for the call phone only.
 *
 * Metal and glass look flat black without something to reflect, and the chapter street has no
 * environment map. This builds a small studio reflection map from three's procedural
 * `RoomEnvironment` (no file, no network) and assigns it to the phone's own materials. It never
 * sets `scene.environment`, adds no light and does not change how the street is lit.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Blur of the prefiltered map; a little softness hides the low-poly studio boxes. */
const REFLECTION_SIGMA = 0.04;

interface ReflectionAtlas {
  target: THREE.WebGLRenderTarget;
  users: number;
}

// The handset and hand use the same neutral studio. Keep one bake per renderer:
// a texture from a different WebGL context cannot be substituted here.
const atlases = new WeakMap<THREE.WebGLRenderer, ReflectionAtlas>();

function bakeAtlas(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  try {
    return generator.fromScene(room, REFLECTION_SIGMA);
  } finally {
    room.dispose();
    generator.dispose();
  }
}

/** Hand mounts come and go during calls; only the last owner releases the framebuffer and depth buffer. */
export function acquirePhoneReflections(renderer: THREE.WebGLRenderer) {
  let atlas = atlases.get(renderer);
  if (!atlas) {
    atlas = { target: bakeAtlas(renderer), users: 0 };
    atlases.set(renderer, atlas);
  }
  const owner = atlas;
  owner.users++;
  let released = false;
  return {
    texture: owner.target.texture,
    release() {
      if (released) return;
      released = true;
      if (--owner.users === 0) {
        atlases.delete(renderer);
        owner.target.dispose();
      }
    },
  };
}

/** How strongly each phone material reflects the studio map, by material name. */
function reflectionIntensity(name: string): number {
  if (/glass|sapphire|mirror|lens/i.test(name)) return 1.6;
  if (/alumin|metal|screw|frame/i.test(name)) return 1.25;
  return 0.8;
}

/**
 * Clones every material of the phone (so the cached model is never changed) and gives it the
 * reflection map. Returns the cloned materials so the caller can dispose them.
 */
export function applyPhoneReflections(root: THREE.Object3D, envMap: THREE.Texture): THREE.Material[] {
  const cloned: THREE.Material[] = [];
  const cloneOne = (material: THREE.Material): THREE.Material => {
    const copy = material.clone();
    if (copy instanceof THREE.MeshStandardMaterial) {
      copy.envMap = envMap;
      copy.envMapIntensity = reflectionIntensity(copy.name);
    }
    cloned.push(copy);
    return copy;
  };
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(cloneOne) : cloneOne(mesh.material);
  });
  return cloned;
}