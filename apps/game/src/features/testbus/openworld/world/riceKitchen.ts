import { sampleRiceTrading, smooth } from '../simulation/riceTrading';
import { riceClosingCue,ricePushAnchor,type RiceClosingCue } from '../simulation/riceClosing';
import { grillGrip, grillPivot, mountRiceGrillLife } from './riceGrillLife';
import { mountRiceCanopy,riceCanopyOrigin } from './riceCanopy';
import type { Vector3 } from 'three';
import { Box3, BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { OpenWorldEngine } from './OpenWorldEngine';
import { disposeScene } from '../simulation/scene-kit';
import { fitsApprovedSidewalk, routePropFootprint } from './saigonNeighborhoodProps';
import type { Solid } from '../simulation/boarding';

// Offset from the surveyed table. +X goes to the street, +Z along the frontage.
// The cook works between the shutters and the cart, and serves from the +Z end.
export const dirtyTrayDock = {x:.11,y:.857,z:-.385} as const;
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
  return { root, source, paddle, tongs, park, slideGlass };
}
type Kitchen = NonNullable<ReturnType<typeof assembleKitchen>>;
interface KitchenBinding {
  rig?: Kitchen;
  speech?: (line?: string, time?: number, lang?: 'vi'|'en') => void;
  ambient?: (grip:Vector3|undefined,focus:Vector3|undefined,seconds:number,dt:number,hands?:'left'|'right'|'push'|'tarp', atGrill?:boolean, closing?:RiceClosingCue) => Vector3|undefined;
}
const OPEN_RESTOCK=406.2;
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
  const umbrellaSlot={x:slot.x+riceCanopyOrigin.z,z:surface.position.z+kitchenOffset.z-riceCanopyOrigin.x,maxWidth:.31,maxDepth:.31};
  const pole=routePropFootprint(umbrellaSlot);
  let releasePole:(()=>void)|undefined;
  const binding: KitchenBinding = {};
  const grill = localGrill();
  // A background tab can stop requestAnimationFrame before the next speech tick.
  const onHide = () => { if (document.hidden) grill.set(0); };
  document.addEventListener('visibilitychange',onHide);
  let alive = true, loading = false, failed = false, release: (() => void) | undefined;
  const mountPushRail=(source:Group)=>{
    const material=new MeshStandardMaterial({color:0x777c7c,roughness:.62,metalness:.65});
    const {x,y,z,spread}=ricePushAnchor;
    const bar=new Mesh(new CylinderGeometry(.013,.013,2*spread+.115,12),material);
    bar.name='Hanh cart push rail';
    bar.position.set(x,y,z);bar.rotation.z=Math.PI/2;bar.castShadow=true;
    source.add(bar);
    // A dedicated return shelf along the operator side, not the food pans.
    const trayShelf=new Group();trayShelf.name='Hanh used-tray return dock';
    trayShelf.position.set(dirtyTrayDock.x,dirtyTrayDock.y,dirtyTrayDock.z);
    const shelfMaterial=new MeshStandardMaterial({color:0x677475,roughness:.55,metalness:.63});
    for(const [w,h,d,x,y,z] of [
      [.365,.016,.268,0,-.008,0], [.365,.022,.009,0,.006,.129],
      [.010,.022,.268,.178,.006,0],[.010,.022,.268,-.178,.006,0],
      [.046,.056,.119,-.131,-.041,.052],[.046,.056,.119,.131,-.041,.052],
    ]){
      const part=new Mesh(new BoxGeometry(w,h,d),shelfMaterial);
      part.position.set(x,y,z);part.castShadow=part.receiveShadow=true;trayShelf.add(part);
    }
    source.add(trayShelf);
    for(const sign of [-1,1]){
      const bracket=new Mesh(new CylinderGeometry(.012,.012,.074,10),material);
      bracket.rotation.x=Math.PI/2;
      bracket.position.set(x+sign*(spread+.035),y,z-.038);source.add(bracket);
    }
  };
  let living=false, lifeGrill:ReturnType<typeof mountRiceGrillLife>|undefined, canopy:ReturnType<typeof mountRiceCanopy>|undefined;
  let chorePaddle=false, tapping=false, pendingTap=false, handlingFood=false;
  let contactSound:HTMLAudioElement|undefined;
  let visualHour=17, lastFrame=0, timeShown=0, backBy=0, priorPark=0, lastState:ReturnType<typeof sampleRiceTrading>|undefined;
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
      if(living){
        // The physical base is outside the cart and must fit the same apron.
        const poleSafe=fitsApprovedSidewalk(umbrellaSlot)&&
          hasKitchenClearance(pole,world.street.solids)&&hasKitchenClearance(pole,world.districts?.solids??[]);
        if(poleSafe)releasePole=world.addStreetFixtureCollider(pole);
        lifeGrill=mountRiceGrillLife(rig.root,rig.source,rig.tongs);
        mountPushRail(rig.source);
        canopy=mountRiceCanopy(rig.root);
      }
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
    enableLiving(){living=true;},
    merchantBusy(){return handlingFood || timeShown<backBy;},
    work(weekday:number, reserved:boolean, serving:boolean, paused:boolean){
      const rig=binding.rig;
      if(!rig||!lifeGrill||!canopy||!world.feet)return;
      const now=performance.now()*.001;
      const distance=Math.hypot(world.feet.x-rig.root.position.x,world.feet.z-rig.root.position.z);
      if(!paused&&lastFrame&&now-lastFrame<(distance>14?.16:1/30))return;
      const dt=paused||!lastFrame?0:Math.min(.24,now-lastFrame);
      lastFrame=now;
      timeShown+=dt;
      const weather=world.atmosphere?.state;
      const hour=weather?.timeOfDay??17;
      const staff=!!binding.ambient&&distance<14;
      const sample=sampleRiceTrading(hour,weekday);
      const live=!paused&&!reserved&&staff;
      handlingFood=live&&!!sample.work;
      if(live&&(sample.work||sample.chore?.kind==='check'))backBy=timeShown+1.30;
      if(!paused){
        // While serving, keep the last visible food configuration. Cut
        // movement never runs over the same frame as the approved meal rig.
        if(!reserved||!lastState||distance>=14) {
          visualHour=hour;
          lastState=sample;
        }
      }
      const state=lastState??sampleRiceTrading(visualHour,weekday);
      const closed=state.phase==='closed';
      const finishing=state.phase==='packing';
      // Keep the late story visit runnable without sending a second vendor
      // actor through idle motion over the scripted service.
      const standby=reserved||serving;
      const shift=standby?0:state.park;
      rig.source.position.z=-.56*shift;
      if(shift!==priorPark&&!serving){
        rig.paddle.position.z=-.265-.56*shift;
        rig.tongs.position.z=-.219-.56*shift;
      }
      priorPark=shift;
      const minute=hour*60;
      const stove=standby?0:closed?1:smooth((minute-1235)/.25);
      const trays=standby?0:closed?1:state.phase==='preparing'?1-smooth((minute-OPEN_RESTOCK)/.29):Math.max(state.park,smooth((minute-1233)/.31));
      rect.x0=slot.x-slot.maxWidth/2-.56*Math.max(shift,stove);
      lifeGrill.pack(stove,trays);
      const cover=canopy.update(standby?1:state.cover,standby?0:state.tarp,timeShown,weather?.windStrength??.2,shift);
      world.atmosphere?.setRiceRainCover?.(cover.radius?cover:undefined);
      let held:Vector3|undefined;
      let paddleWork=false;
      let wiping:Vector3|undefined;
      if(staff&&!serving){
        const goal=state.work&&live?grillGrip(state.work):undefined;
        let focus=goal?rig.root.localToWorld(goal.grip.clone().lerp(goal.contact,goal.lift)):rig.root.localToWorld(grillPivot.clone().set(-.34,.90,-.14));
        let grip=goal?rig.root.localToWorld(goal.grip.clone()):undefined;
        let hand:'left'|'right'|'push'|'tarp'|undefined;
        const closing=!standby&&(finishing||closed&&minute>=1248)?riceClosingCue(minute,shift):undefined;
        let atGrill=false;
        if(reserved)focus=world.feet.clone().add(grillPivot.clone().set(0,1.5,0));
        if(live&&!goal&&!closed){
          const min=hour*60;
          if(closing?.action==='fold'||min>403.95&&min<404.36){
            focus=rig.root.localToWorld(grillPivot.clone().set(riceCanopyOrigin.x+.04,1.40+.27*smooth(state.cover),riceCanopyOrigin.z-.034));
            grip=focus;
            hand='left';
          }else if(closing?.action==='push'){
            const {x,y,z}=ricePushAnchor;
            focus=rig.root.localToWorld(grillPivot.clone().set(x,y,z-.56*shift));
            grip=focus;
            hand='push';
          }else if(closing?.action==='tarp'){
            focus=rig.root.localToWorld(canopy.tarpGrip(state.tarp,shift));
            grip=focus;
            hand='tarp';
          }else if(closing?.action==='wipe'){
            const t=smooth((minute-1237)/.33);
            focus=rig.root.localToWorld(grillPivot.clone().set(.01+.58*t,.851,-.235));
            grip=focus.clone().add(grillPivot.clone().set(-.016,.036,0));
            hand='left';
            wiping=focus.clone();
          }else if(state.chore){
            const fraction=state.chore.progress;
            const reach=smooth(fraction*4)*(1-smooth((fraction-.76)/.24));
            if(state.chore.kind==='check'){
              atGrill=true;
              focus=rig.root.localToWorld(grillPivot.clone());
            }else if(state.chore.kind==='prepare'){
              const blade=grillPivot.clone().set(-.497+.222*smooth((fraction-.48)/.33),1.003+.096*reach,-.045);
              grip=rig.root.localToWorld(blade.clone().add(grillPivot.clone().set(0,.043,-.135)));
              focus=rig.root.localToWorld(blade);
              hand='right';
              paddleWork=true;
            }else{
              focus=rig.root.localToWorld(grillPivot.clone().set(-.10+.41*fraction,.858,-.18));
              grip=focus.clone().add(grillPivot.clone().set(-.016,.036,0));
              hand='left';
              wiping=focus.clone();
            }
          }
        }
        const palm=binding.ambient?.(grip,focus,timeShown,dt,hand,atGrill,closing);
        if(palm&&goal)held=rig.root.worldToLocal(palm);
        if(palm&&paddleWork){
          rig.paddle.position.copy(rig.root.worldToLocal(palm));
          rig.paddle.rotation.set(.34-.61*(state.chore?.progress??0),0,.10);
        }
      }
      canopy.wipe(wiping?rig.root.worldToLocal(wiping):undefined);
      if(chorePaddle&&!paddleWork&&!serving)rig.park();
      chorePaddle=paddleWork;
      const contact=!!held&&!!state.work&&state.work.progress>=.78;
      if(contact&&!tapping)pendingTap=true;
      tapping=contact;
      lifeGrill.update(state,timeShown,distance,weather?.windStrength??.2,weather?.nightFactor??0,live,held);
    },
    setSpeech(line?: string, time?: number, lang?: 'vi'|'en', sfx=0) {
      if (!alive) return;
      binding.speech?.(line,time,lang);
      const cart=binding.rig?.root.position;
      if (!cart || !world.feet || sfx<=0 || document.hidden || !world.outdoorRoot.visible) return grill.set(0);
      const d = Math.hypot(world.feet.x-cart.x-.012,world.feet.z-cart.z-1.067,world.feet.y-ground);
      const gain=grillGain(d,world.atmosphere?.state.timeOfDay,sfx,!!line);
      if(pendingTap){
        pendingTap=false;
        if(gain>.014&&typeof Audio!=='undefined'){
          contactSound??=new Audio(import.meta.env.BASE_URL+'audio/chapter1/rice/grill-contact.mp3');
          contactSound.volume=Math.min(1,gain*.72);
          contactSound.currentTime=0;
          void contactSound.play().catch(()=>{});
        }
      }
      grill.set(living ? gain*(lastState?.heat??0)*(.24+(lastState?.activity??0)*.24) : gain);
    },
    dispose() {
      if (!alive) return;
      alive = false;
      window.clearInterval(poll);
      kitchens.delete(surface);
      document.removeEventListener('visibilitychange',onHide);
      grill.dispose();
      contactSound?.pause();
      contactSound?.removeAttribute('src');
      if(living)world.atmosphere?.setRiceRainCover?.(undefined);
      release?.();
      releasePole?.();
      if (binding.rig) {
        binding.rig.root.removeFromParent();
        disposeScene(binding.rig.root);
      }
    }
  };
}
