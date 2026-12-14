import { mouthfuls, type RiceAction, type RiceOrder } from '../../../../game/narrative/chapter1/riceMeal';
import type { ChapterStore } from '../../../../game/narrative/store';
import type { Object3D } from 'three';

// Seconds on the unpaused gameplay clock. Only the swallow commits a bite to the chapter log.
const stages = [
  ['grasp', .52], ['lower', .54], ['scoop', .35], ['lift', .79],
  ['eat', .24], ['chew', 1.31], ['swallow', .35], ['return', .81],
] as const;
export type EatingPhase = typeof stages[number][0];
export const biteSeconds = stages.reduce((duration, [, seconds]) => duration + seconds, 0);
const swallowSeconds = biteSeconds - stages[7][1];
export interface BiteFrame {
  phase: EatingPhase;
  progress: number;
  index: number;
}

function sample(seconds: number, index: number): BiteFrame {
  for (const [phase, duration] of stages) {
    if (seconds < duration) return { phase, progress: seconds / duration, index };
    seconds -= duration;
  }
  return { phase: 'return', progress: 1, index };
}

// The actor rig supplies the plate-origin socket between the vendor's hands. It must
// actually reach the tabletop; a timer cannot teleport food from the kitchen.
export interface RiceRig {
  handoff: Object3D;
  table: Object3D;
  plate: Object3D;
  // A group for each authored portion, not the plate, bowl or garnish.
  portions: ReadonlyMap<string, Object3D>;
  animateUtensil: (frame: BiteFrame | null) => void;
  playCue?: (cue: 'set-down' | 'scoop' | 'chew' | 'swallow') => void;
  canEat?: () => boolean;
}

export function createRiceRestaurant(store: ChapterStore, rig: RiceRig) {
  const { plate, handoff, table, portions } = rig;
  for (const name of mouthfuls.flat()) {
    if (!portions.get(name)) throw new Error('Missing dish portion: ' + name);
  }
  let active: { id: number; index: number; elapsed: number; swallowed: boolean } | null = null;
  const order = () => store.getState().riceMeal?.order;
  const dispatch = (action: RiceAction) => store.dispatch(action).accepted;

  function anchor(parent: Object3D) {
    if (plate.parent === parent) return;
    parent.add(plate);
    plate.position.set(0, 0, 0);
    plate.quaternion.identity();
    plate.updateMatrix();
  }
  function draw(current: RiceOrder | undefined, frame: BiteFrame | null) {
    plate.visible = !!current && (!current.paid || !!current.clearing) && current.seat !== null;
    if (current && plate.visible) {
      anchor(current.served ? table : handoff);
      for (const [index, parts] of mouthfuls.entries()) {
        const lifted = frame?.index === index && ['lift', 'eat', 'chew', 'swallow'].includes(frame.phase);
        for (const name of parts) portions.get(name)!.visible = index >= current.bites && !lifted;
      }
    }
    rig.animateUtensil(frame);
  }
  function reset() {
    active = null;
    draw(order(), null);
  }
  reset();

  return {
    reset,
    // Called after each seating event and on scene restore with the matching dish and seat.
    place() {
      const current = order();
      if (!current || current.served || current.seat === null || current.paid) return false;
      handoff.updateWorldMatrix(true, false);
      table.updateWorldMatrix(true, false);
      const a = handoff.matrixWorld.elements, b = table.matrixWorld.elements;
      if (Math.hypot(a[12]-b[12], a[13]-b[13], a[14]-b[14]) > .015) return false;
      // Check all basis vectors too: avoid a sudden tilt/scale change on release.
      for (const i of [0,1,2,4,5,6,8,9,10]) if (Math.abs(a[i]-b[i]) > .04) return false;
      if (!dispatch({ type: 'RICE_MEAL', step: 'serve', id: current.id })) return false;
      reset();
      rig.playCue?.('set-down');
      return true;
    },
    pressEat(repeat = false) {
      const current = order();
      if (repeat || active || rig.canEat?.() === false || store.getState().call.current || !current?.served ||
          current.paid || current.bites >= mouthfuls.length) return false;
      active = { id: current.id, index: current.bites, elapsed: 0, swallowed: false };
      draw(current, sample(0, current.bites));
      return true;
    },
    finish() {
      const current = order();
      if (active || !current || !dispatch({ type: 'RICE_MEAL', step: 'finish', id: current.id })) return false;
      rig.animateUtensil(null);
      return true;
    },
    pay() {
      const current = order();
      if (active || !current || !dispatch({ type: 'RICE_MEAL', step: 'pay', id: current.id })) return false;
      reset();
      return true;
    },
    // Interrupt before swallow restores the lifted mouthful. Afterwards the lower-hand
    // animation may be skipped without giving back food. The phone always takes priority.
    update(dt: number, interrupted = false) {
      if (!active || !Number.isFinite(dt) || dt <= 0) return;
      const current = order();
      if (interrupted || store.getState().call.current || !current || current.paid ||
          current.id !== active.id || current.bites !== active.index + Number(active.swallowed)) return reset();
      const old = sample(active.elapsed, active.index);
      active.elapsed += dt;
      const frame = sample(active.elapsed, active.index);
      if (old.phase !== frame.phase && (frame.phase === 'scoop' || frame.phase === 'chew' || frame.phase === 'swallow')) rig.playCue?.(frame.phase);
      if (!active.swallowed && active.elapsed >= swallowSeconds) {
        active.swallowed = true;
        if (!dispatch({ type: 'RICE_MEAL', step: 'bite', id: current.id, bite: active.index + 1 })) return reset();
      }
      if (active.elapsed >= biteSeconds) return reset();
      draw(order(), frame);
    },
  };
}
