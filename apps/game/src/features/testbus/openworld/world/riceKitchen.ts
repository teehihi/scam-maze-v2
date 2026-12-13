import { Box3, Group, Mesh, Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { OpenWorldEngine } from './OpenWorldEngine';
import { disposeScene } from '../simulation/scene-kit';
import { fitsApprovedSidewalk, routePropFootprint } from './saigonNeighborhoodProps';
import type { Solid } from '../simulation/boarding';

// Offset from the surveyed table. +X goes to the street, +Z along the frontage.
// The cook works between the shutters and the cart, and serves from the +Z end.
export const kitchenOffset = { x: .615, z: 2.05, top: .8405 } as const;
export function kitchenSlot(x: number, z: number) {
  return { x: x + kitchenOffset.x, z: z + kitchenOffset.z + .255, maxWidth: .68, maxDepth: 2.11 };
}
export function hasKitchenClearance(rect: Solid, solids: readonly Solid[]) {
  return !solids.some(s => s.x1 > rect.x0 - .08 && s.x0 < rect.x1 + .08 &&
    s.z1 > rect.z0 - .08 && s.z0 < rect.z1 + .08);
}

// Tool/socket origins must survive glTF quantisation (mesh-local scale is not a grip).
export function assembleKitchen(source: Group) {
  const root = new Group(), paddle = new Group(), tongs = new Group();
  const scoop = source.getObjectByName('RicePaddle');
  const left = source.getObjectByName('RiceTongsL'), right = source.getObjectByName('RiceTongsR');
  if (!scoop || !left || !right || !source.getObjectByName('RiceKitchen')) return;
  paddle.name = 'paddle-grip';
  tongs.name = 'tongs-grip';
  paddle.add(scoop);
  tongs.add(left, right);
  root.add(source, paddle, tongs);
  root.name = 'rice-kitchen';
  root.traverse(node => {
    if (node instanceof Mesh) {
      node.castShadow = !node.material.transparent;
      node.receiveShadow = true;
    }
  });
  // The upper bay is independent of the serving tools below. Translate the
  // decoded node (not its quantised mesh); both rails overlap in separate tracks.
  const panes = ['RiceGlassLeft','RiceGlassRight'].map(name => {
    const node = source.getObjectByName(name);
    return node && {node, closed:node.position.x};
  });
  function slideGlass(side:'left'|'right', open:number) {
    const pane = panes[side==='left' ? 0 : 1];
    if (!pane || !Number.isFinite(open)) return;
    pane.node.position.x = pane.closed + (side==='left' ? 1 : -1) * .434 * Math.max(0,Math.min(open,1));
  }
  function park() {
    slideGlass('left',0);
    slideGlass('right',0);
    paddle.position.set(-.497, 1.085, -.265);
    paddle.rotation.set(.28, 0, .04);
    tongs.position.set(.351, .944, -.219);
    tongs.rotation.set(.08, -.25, 0);
  }
  park();
  return { root, paddle, tongs, park, slideGlass };
}
type Kitchen = NonNullable<ReturnType<typeof assembleKitchen>>;
interface KitchenBinding {
  rig?: Kitchen;
  speech?: (line?: string, time?: number, lang?: 'vi'|'en') => void;
}
const kitchens = new WeakMap<Object3D,KitchenBinding>();
export const kitchenAt = (surface: Object3D) => kitchens.get(surface);

async function loadKitchen() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return (await loader.loadAsync(import.meta.env.BASE_URL + 'assets/chapter1/rice/kitchen.glb')).scene;
}

/** Distance falloff for the local grill, not a global ambience bed. No audio
 * allocation outside trading hours, when the world hides, or on mute. */
export function grillGain(distance:number, hour:number, sfx:number, speech:boolean) {
  if (![distance,hour,sfx].every(Number.isFinite) || hour<6 || hour>=21 || sfx<=0) return 0;
  const falloff = Math.max(0, Math.min(1, (6-distance)/5));
  return Math.min(sfx,1) * falloff * falloff * (speech ? .14 : .32);
}

function localGrill() {
  let clip: HTMLAudioElement | undefined;
  let active = false, retryAfter = 0;
  function stop() {
    if (active) clip?.pause();
    active = false;
  }
  return {
    set(level:number) {
      if (!(level>.001) || typeof Audio==='undefined') return stop();
      if (!clip) {
        clip = new Audio(import.meta.env.BASE_URL+'audio/chapter1/rice/grill.mp3');
        clip.loop = true;
        clip.addEventListener('error',()=>{ active=false; retryAfter=Infinity; });
      }
      if (Math.abs(level-clip.volume)>.001) clip.volume=level;
      if (active || performance.now()<retryAfter) return;
      active=true;
      void clip.play().catch(()=>{
        // A blocked autoplay must never interfere with dialogue or spam play().
        if (active) {
          active=false;
          retryAfter=performance.now()+4000;
        }
      });
    },
    dispose() {
      stop();
      clip?.removeAttribute('src');
      clip=undefined;
    },
  };
}

/** Proximity-loaded, never part of New Game's critical request chain. The hot
 * station is physical only when loaded, never an invisible collider on failure.
 * A late decoder result cannot resurrect the fixture after a world transition. */
export function mountRiceKitchen(world: OpenWorldEngine, surface: Object3D, ground: number, load = loadKitchen) {
  const slot = kitchenSlot(surface.position.x, surface.position.z);
  const rect = routePropFootprint(slot);
  const binding: KitchenBinding = {};
  const grill = localGrill();
  // A background tab can stop requestAnimationFrame before the next speech tick.
  const onHide = () => { if (document.hidden) grill.set(0); };
  document.addEventListener('visibilitychange',onHide);
  let alive = true, loading = false, failed = false, release: (() => void) | undefined;
  kitchens.set(surface, binding);
  const clear = () => hasKitchenClearance(rect, world.street.solids) &&
    hasKitchenClearance(rect, world.districts?.solids ?? []);
  const inside = () => world.feet.x >= rect.x0 - .27 && world.feet.x <= rect.x1 + .27 &&
    world.feet.z >= rect.z0 - .27 && world.feet.z <= rect.z1 + .27;
  async function refresh() {
    if (!alive || failed || loading || binding.rig || !world.feet || inside() ||
        Math.hypot(world.feet.x-slot.x, world.feet.z-slot.z) > 26) return;
    if (!fitsApprovedSidewalk(slot) || !clear()) { failed = true; return; }
    loading = true;
    let pending: Group | undefined;
    try {
      pending = await load();
      if (!alive || !clear() || inside()) return;
      const rig = assembleKitchen(pending);
      if (!rig) throw Error('missing kitchen nodes');
      pending = rig.root;
      rig.root.position.set(slot.x, ground, surface.position.z+kitchenOffset.z);
      rig.root.rotation.y = Math.PI / 2;
      const b = new Box3().setFromObject(rig.root, true);
      if (b.isEmpty() || b.min.x < rect.x0 || b.max.x > rect.x1 || b.min.z < rect.z0 || b.max.z > rect.z1 ||
          Math.abs(b.min.y-ground) > .003) throw Error('kitchen is outside its surveyed footprint');
      release = world.addStreetFixtureCollider(rect);
      world.outdoorRoot.add(rig.root);
      binding.rig = rig;
      pending = undefined;
    } catch (error) {
      failed = true;
      if (alive) console.warn('Rice prep counter unavailable', error);
    } finally {
      if (pending) disposeScene(pending);
      loading = false;
    }
  }
  void refresh();
  const poll = window.setInterval(refresh, 650);
  return {
    setSpeech(line?: string, time?: number, lang?: 'vi'|'en', sfx=0) {
      if (!alive) return;
      binding.speech?.(line,time,lang);
      const cart=binding.rig?.root.position;
      if (!cart || !world.feet || sfx<=0 || document.hidden || !world.outdoorRoot.visible) return grill.set(0);
      const d = Math.hypot(world.feet.x-cart.x-.012,world.feet.z-cart.z-1.067,world.feet.y-ground);
      grill.set(grillGain(d,world.atmosphere?.state.timeOfDay,sfx,!!line));
    },
    dispose() {
      if (!alive) return;
      alive = false;
      window.clearInterval(poll);
      kitchens.delete(surface);
      document.removeEventListener('visibilitychange',onHide);
      grill.dispose();
      release?.();
      if (binding.rig) {
        binding.rig.root.removeFromParent();
        disposeScene(binding.rig.root);
      }
    }
  };
}
