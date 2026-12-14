import type { Object3D } from 'three';
import type { ChapterStore } from '../../../../game/narrative/store';
import { sauceCapacity, mouthfuls, riceTeaCapacity, type RiceOrder } from '../../../../game/narrative/chapter1/riceMeal';
import type { OpenWorldEngine } from '../world/OpenWorldEngine';
import { disposeScene } from './scene-kit';
import { makeRiceDish } from './riceDish';
import { createRiceFoley } from './riceFoley';
import { loadRiceHand } from './riceHand';
import { createRiceRestaurant, type EatingPhase } from './riceRestaurant';
import { makeRiceSpoon } from './riceSpoon';
import { dockTea, teaLean, teaMotion, sipAt, sipSeconds, putDownAt } from './riceTea';
import { sauceMotion, pourStart, pourTick } from './riceSauce';
import { riceSeat } from './riceTable';
import { prepareRiceMerchant, createRiceVendor } from './riceVendor';

export type RiceStatus = 'waiting' | 'delivery' | 'ready' | 'loading' | 'away' | 'unavailable' | 'sip' | 'pour' | 'redock' | EatingPhase;
export type RiceVoice = { line?: string; time?: number; lang: 'vi' | 'en' };
interface ServiceInput {
  store: ChapterStore;
  world: Pick<OpenWorldEngine, 'attachTableView'>;
  surface: Object3D;
  order: RiceOrder;
  inReach: () => boolean;
  blocked: () => boolean;
  paused: () => boolean;
  speaker: () => RiceVoice;
  sfx: () => number;
  onPlace: () => void;
  canClear?: () => boolean;
  onClearing?: (active:boolean) => void;
  onStatus: (status: RiceStatus) => void;
}
const movement = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];

// One transaction spans the order, delivery and all individual bites. Never
// reconstruct the view or the skinned hand when the chapter commits a swallow.
export function mountRiceService(input: ServiceInput) {
  const { surface, order, world, store, inReach, blocked } = input;
  const { side, table, handoff, mouth, view, track } = riceSeat(surface, order.seat!);
  const dish = makeRiceDish(order.dish);
  const { plate, portions } = dish;
  const utensil = makeRiceSpoon(portions);
  plate.add(utensil.spoon);
  const effects = createRiceFoley();
  effects.setGain(input.sfx());
  let disposed = false, seated = inReach(), served = order.served;
  let actor = false, initialized = false, failed = false;
  let hand: Awaited<ReturnType<typeof loadRiceHand>> | undefined;
  let status: RiceStatus | undefined, motion: EatingPhase | undefined;
  let glass: Object3D | undefined, tea: ReturnType<typeof teaMotion> | undefined;
  let sauce: ReturnType<typeof sauceMotion>;
  let pouring: {time:number; flow:number; held:boolean; sounding:boolean} | undefined;
  let drinking: number | undefined;
  let elapsed = 0, offerPending = false;
  let isClearing=false, pickupVendor:ReturnType<typeof createRiceVendor>|undefined;
  // Prevent a late drink from competing with the handoff. A real server
  // starts lifting the tray after 5.28 s; the art-free fallback slides it
  // onto the table from 2.4 s. Do not start the delivery beat mid-sip.
  const takingOrder = () => elapsed < (actor ? 3.2 : 2.4);
  const canDrink = () => served ? !offerPending : takingOrder();
  function notify() {
    const next = !seated ? 'away' : failed ? 'unavailable' : !initialized ? 'loading'
      : pouring ? (pouring.held ? 'pour' : 'redock') : drinking !== undefined ? 'sip' : !hand ? 'loading'
      : !canDrink() ? 'delivery' : !served ? 'waiting' : motion ?? 'ready';
    if (status !== next) {
      status = next;
      input.onStatus(next);
    }
  }
  const service = createRiceRestaurant(store, {
    table, handoff, plate, portions,
    canEat: () => !pouring && !offerPending && drinking === undefined && seated && !!hand && initialized && !failed && !blocked() && inReach(),
    animateUtensil(frame) {
      motion = frame?.phase;
      utensil.animate(frame, mouth);
      hand?.animate(frame, utensil.spoon);
      notify();
    },
    playCue: cue => { if (seated && !blocked()) effects.playCue(cue); },
  });
  function releaseSauce() {
    if (!pouring || !pouring.held) return;
    pouring.held = false;
    effects.stop();
    sauce?.stop();
    notify();
  }
  function finishSauce() {
    if (!pouring) return;
    releaseSauce();
    sauce?.dock(store.getState().riceMeal?.order ?? order);
    hand?.animate(null,utensil.spoon);
    pouring=undefined;
    notify();
  }
  function updateSauce(dt:number, interrupted:boolean) {
    if (!sauce || !pouring || !hand) return;
    const action = pouring;
    let current = store.getState().riceMeal?.order;
    if (interrupted || !current || current.id!==order.id || current.paid || current.bites>=mouthfuls.length)
      return finishSauce();
    if (action.held) {
      const next=action.time+dt;
      action.time=Math.min(pourStart,next);
      if (next>=pourStart) {
        if (!action.sounding) {
          effects.playCue('pour');
          action.sounding=true;
        }
        action.flow+=next-pourStart;
        if (action.flow>=pourTick) {
          action.flow-=pourTick;
          const ml=(current.sauceMl??0)+1;
          if (!store.dispatch({type:'RICE_MEAL',step:'sauce',id:order.id,ml,bites:current.bites}).accepted)
            return finishSauce();
          current=store.getState().riceMeal!.order!;
          if (ml>=sauceCapacity) releaseSauce();
        }
      }
    } else {
      if (action.time>.54 && action.time-dt<=.54) effects.playCue('set-down');
      action.time-=dt;
      if (action.time<=0) return finishSauce();
    }
    hand.pour(sauce.bowl, sauce.sample(action.time,current,action.held && action.time===pourStart,action.flow/pourTick));
  }
  function finishTea() {
    if (drinking === undefined) return;
    tea?.(0, mouth, store.getState().riceMeal?.order?.teaSips??0);
    hand?.animate(null, utensil.spoon);
    drinking = undefined;
    notify();
  }
  function updateTea(dt: number, interrupted: boolean) {
    if (drinking === undefined || !glass || !tea || !hand) return;
    const current = store.getState().riceMeal?.order;
    if (interrupted || !current || current.id !== order.id || current.paid) return finishTea();
    const last = drinking;
    drinking += dt;
    if (last < sipAt && drinking >= sipAt) {
      if(!store.dispatch({type:'RICE_MEAL',step:'tea',id:order.id,sip:(current.teaSips??0)+1}).accepted)return finishTea();
      effects.playCue('tea');
    }
    if (last < putDownAt && drinking >= putDownAt) effects.playCue('set-down');
    if (drinking >= sipSeconds) return finishTea();
    hand.drink(glass, tea(drinking, mouth, store.getState().riceMeal?.order?.teaSips??0));
  }
  plate.visible = false;
  const station = { surface, table, handoff, plate, side, portions, dish: order.dish };
  const subject = new AbortController();
  let vendor: ReturnType<typeof createRiceVendor> | undefined;
  let staff: {dispose():void} | null = null;
  const prepareVendor = async () => {
    if (!served && !prepareRiceMerchant(station)) {
      // The ambient actor normally preloads while Alex walks up. Let
      // that GLB finish in preference to creating a second actor.
      for(let i=0;i<10&&!disposed&&!prepareRiceMerchant(station);i++)await new Promise(resolve=>setTimeout(resolve,100));
      if(!disposed&&!prepareRiceMerchant(station))try {
        const {loadHanhVendor} = await import('./hanhVendor');
        if (!disposed) {
          const loaded = await loadHanhVendor(station,subject.signal);
          if (disposed) loaded?.dispose();
          else staff = loaded;
        }
      } catch (error) {
        if (!disposed) console.warn('Could not prepare the S06 rice vendor',error);
      }
    }
    if (disposed) return false;
    vendor = createRiceVendor(station);
    return vendor.ready;
  };
  void Promise.all([dish.ready, prepareVendor()]).then(([loaded, hasVendor]) => {
    if (disposed) return;
    actor = hasVendor;
    initialized = loaded;
    if (loaded) sauce=sauceMotion(plate,portions,order);
    glass = plate.getObjectByName('traDa');
    if (glass) {
      dockTea(table,glass);
      tea = teaMotion(glass);
      tea(0,mouth,store.getState().riceMeal?.order?.teaSips??0);
    }
    failed ||= !loaded;
    plate.visible = loaded && served;
    notify();
  }, error => {
    if (disposed) return;
    console.warn('Could not prepare rice service:', error);
    failed = true;
    notify();
  });
  void loadRiceHand().then(rig => {
    if (disposed) return rig.dispose();
    hand = rig;
    table.add(rig.arm);
    notify();
  }, error => {
    if (disposed) return;
    console.warn('Could not seat Alex at the counter:', error);
    failed = true;
    notify();
  });
  const detach = world.attachTableView(keys => {
    if (seated && (!inReach() || movement.some(key => keys.has(key)))) {
      seated = false;
      if (motion) service.reset();
      finishTea();
      finishSauce();
      effects.stop();
      notify();
    }
    return seated ? view : null;
  });
  let raf = 0, prior = performance.now();
  function tick(now: number) {
    const dt = Math.min(.08, Math.max(0, now - prior) / 1000);
    prior = now;
    if (input.paused() || document.hidden) {
      releaseSauce();
      effects.stop();
    } else {
      const current=store.getState().riceMeal?.order;
      const { line, time, lang } = input.speaker();
      if(initialized && current?.id===order.id && current.clearing){
        seated=false;
        if(!isClearing&&vendor&&!vendor.returned())vendor.update(dt,'served',line,time,lang);
        else if(!isClearing&&!blocked()&&!line&&input.canClear?.()!==false&&prepareRiceMerchant(station)){
          isClearing=true;
          input.onClearing?.(true);
          pickupVendor=createRiceVendor(station);
        }
        if(isClearing&&pickupVendor?.clear(dt,glass)){
          plate.visible=false;
          if(glass)glass.visible=false;
          input.onClearing?.(false);
          store.dispatch({type:'RICE_MEAL',step:'clear',id:order.id});
        }
        if(!disposed)raf=requestAnimationFrame(tick);
        return;
      }
      const interrupted = !inReach() || blocked() || !seated;
      effects.setGain(input.sfx());
      if (interrupted) effects.stop();
      if (pouring) updateSauce(dt, interrupted);
      if (drinking !== undefined) updateTea(dt,interrupted);
      if (initialized && !served) {
        // Let preparation continue while Alex drinks, but finish it no
        // earlier than he puts the glass down. Never freeze an actor mid-lift.
        const remaining = drinking === undefined ? 0 : sipSeconds-drinking;
        const pace = remaining > 0 ? Math.min(1, Math.max(0, ((actor ? 5.25 : 2.4)-elapsed)/remaining)) : 1;
        const prep = dt * pace;
        elapsed += prep;
        let aligned = false;
        if (actor) {
          aligned = vendor?.update(prep, 'serving', line, time, lang) ?? false;
        } else {
          // Missing server art cannot block a paid order. Keep a single tray;
          // no stand-in NPC and no second dish when loading a saved order.
          const progress = Math.min(1, Math.max(0, (elapsed - 2.4) / 1.2));
          plate.visible = progress > 0;
          // Slide from Alex’s left on either seat. The full depth of the
          // tray clears the tea on the far side, and misses the caddy at right.
          handoff.position.z = side * .24 * (1-progress*progress*(3-2*progress));
          aligned = progress === 1;
        }
        if (aligned) {
          served = service.place();
          offerPending = served;
        }
        notify();
      } else if (initialized) {
        if (actor) vendor?.update(dt, 'served', line, time, lang);
        service.update(dt, interrupted);
      }
      if (offerPending && !interrupted && !line && drinking === undefined) {
        offerPending = false;
        input.onPlace();
        notify();
      }
      track(dt, actor && !served && drinking === undefined, elapsed, teaLean(drinking));
    }
    if (!disposed) raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
  return {
    pressEat() {
      if (!seated) {
        seated = true;
        notify();
        return;
      }
      service.pressEat();
    },
    holdSauce() {
      const current=store.getState().riceMeal?.order;
      if (!sauce || status!=='ready' || !current?.served || current.id!==order.id || current.paid ||
          current.cue || current.bites>=mouthfuls.length || (current.sauceMl??0)>=sauceCapacity ||
          input.paused() || blocked() || !inReach()) return false;
      pouring={time:0,flow:0,held:true,sounding:false};
      notify();
      return true;
    },
    releaseSauce,
    pressTea() {
      if ((status !== 'ready' && status !== 'waiting') || !canDrink() || !glass || !tea || input.paused() || blocked() || !inReach()) return false;
      const current = store.getState().riceMeal?.order;
      if (!current || current.id !== order.id || current.paid || (current.teaSips??0)>=riceTeaCapacity) return false;
      drinking = 0;
      notify();
      return true;
    },
    finish() {
      if(pouring||offerPending||drinking!==undefined||!inReach()||blocked()||!service.finish())return false;
      seated=false;
      finishTea();
      effects.stop();
      notify();
      return true;
    },
    pay: () => !pouring && !offerPending && drinking === undefined && service.pay(),
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      detach();
      effects.dispose();
      subject.abort();
      vendor?.dispose();
      pickupVendor?.dispose();
      input.onClearing?.(false);
      staff?.dispose();
      hand?.dispose();
      utensil.dispose();
      dish.dispose();
      table.removeFromParent();
      handoff.removeFromParent();
      disposeScene(table);
      disposeScene(handoff);
    },
  };
}
