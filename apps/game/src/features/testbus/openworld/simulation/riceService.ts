import type { Object3D } from 'three';
import type { ChapterStore } from '../../../../game/narrative/store';
import type { RiceOrder } from '../../../../game/narrative/chapter1/riceMeal';
import type { OpenWorldEngine } from '../world/OpenWorldEngine';
import { disposeScene } from './scene-kit';
import { makeRiceDish } from './riceDish';
import { createRiceFoley } from './riceFoley';
import { loadRiceHand } from './riceHand';
import { createRiceRestaurant, type EatingPhase } from './riceRestaurant';
import { makeRiceSpoon } from './riceSpoon';
import { teaMotion, sipAt, sipSeconds, putDownAt } from './riceTea';
import { riceSeat } from './riceTable';
import { createRiceVendor } from './riceVendor';

export type RiceStatus = 'waiting' | 'ready' | 'loading' | 'away' | 'unavailable' | 'sip' | EatingPhase;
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
  let drinking: number | undefined;
  function notify() {
    const next = !seated ? 'away' : failed ? 'unavailable' : !initialized ? 'loading'
      : !served ? 'waiting' : !hand ? 'loading' : drinking !== undefined ? 'sip' : motion ?? 'ready';
    if (status !== next) {
      status = next;
      input.onStatus(next);
    }
  }
  const service = createRiceRestaurant(store, {
    table, handoff, plate, portions,
    canEat: () => drinking === undefined && seated && !!hand && initialized && !failed && !blocked() && inReach(),
    animateUtensil(frame) {
      motion = frame?.phase;
      utensil.animate(frame, mouth);
      hand?.animate(frame, utensil.spoon);
      notify();
    },
    playCue: cue => { if (seated && !blocked()) effects.playCue(cue); },
  });
  function finishTea() {
    if (drinking === undefined) return;
    tea?.(0, mouth);
    hand?.animate(null, utensil.spoon);
    drinking = undefined;
    notify();
  }
  function updateTea(dt: number, interrupted: boolean) {
    if (drinking === undefined || !glass || !tea || !hand) return;
    const current = store.getState().riceMeal?.order;
    if (interrupted || !current || current.id !== order.id || current.paid || !current.served) return finishTea();
    const last = drinking;
    drinking += dt;
    if (last < sipAt && drinking >= sipAt) effects.playCue('tea');
    if (last < putDownAt && drinking >= putDownAt) effects.playCue('set-down');
    if (drinking >= sipSeconds) return finishTea();
    hand.drink(glass, tea(drinking, mouth));
  }
  plate.visible = false;
  const vendor = createRiceVendor({ surface, table, handoff, plate, side, portions, dish: order.dish });
  void Promise.all([dish.ready, vendor.ready]).then(([loaded, hasVendor]) => {
    if (disposed) return;
    actor = hasVendor;
    initialized = loaded;
    glass = plate.getObjectByName('traDa');
    if (glass) tea = teaMotion(glass);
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
      effects.stop();
      notify();
    }
    return seated ? view : null;
  });
  let elapsed = 0, raf = 0, prior = performance.now();
  function tick(now: number) {
    const dt = Math.min(.08, Math.max(0, now - prior) / 1000);
    prior = now;
    if (input.paused() || document.hidden) {
      effects.stop();
    } else {
      const interrupted = !inReach() || blocked() || !seated;
      const { line, time, lang } = input.speaker();
      effects.setGain(input.sfx());
      if (interrupted) effects.stop();
      if (initialized && !served) {
        elapsed += dt;
        let aligned = false;
        if (actor) {
          aligned = vendor.update(dt, 'serving', line, time, lang);
        } else {
          // Missing server art cannot block a paid order. Keep a single tray;
          // no stand-in NPC and no second dish when loading a saved order.
          const progress = Math.min(1, Math.max(0, (elapsed - 2.4) / 1.2));
          plate.visible = progress > 0;
          handoff.position.z = .25 * (1 - progress * progress * (3 - 2 * progress));
          aligned = progress === 1;
        }
        if (aligned) {
          served = service.place();
          if (served && !interrupted) input.onPlace();
          notify();
        }
      } else if (initialized) {
        if (actor) vendor.update(dt, 'served', line, time, lang);
        if (drinking !== undefined) updateTea(dt, interrupted);
        else service.update(dt, interrupted);
      }
      track(dt, actor && !served, elapsed);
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
    pressTea() {
      if (status !== 'ready' || !glass || !tea || input.paused() || blocked() || !inReach()) return false;
      const current = store.getState().riceMeal?.order;
      if (!current || current.id !== order.id || !current.served || current.paid) return false;
      drinking = 0;
      notify();
      return true;
    },
    pay: () => drinking === undefined && service.pay(),
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      detach();
      effects.dispose();
      vendor.dispose();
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
