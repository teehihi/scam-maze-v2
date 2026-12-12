import { Group } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { chapterReducer, createInitialState, isCoreAction } from '../../../../game/narrative/reducer';
import { createChapterStore } from '../../../../game/narrative/store';
import { mouthfuls, riceMenu, type RiceDish } from '../../../../game/narrative/chapter1/riceMeal';
import { encodeProgress, restoreProgress } from '../../../../game/saves/chapterProgress';
import { biteSeconds, createRiceRestaurant } from './riceRestaurant';

function diner(dish: RiceDish = 'pork') {
  const store = createChapterStore(createInitialState());
  store.dispatch({ type: 'START_CHAPTER' });
  store.dispatch({ type: 'RICE_MEAL', step: 'order', id: 1, dish });
  store.dispatch({ type: 'RICE_MEAL', step: 'sit', id: 1, seat: 1 });
  const plate = new Group(), handoff = new Group(), table = new Group();
  const portions = new Map(mouthfuls.flat().map(name => [name, new Group()] as const));
  plate.add(...portions.values());
  const rig = { plate, handoff, table, portions, animateUtensil: vi.fn(), playCue: vi.fn() };
  return { store, ...rig, driver: createRiceRestaurant(store, rig) };
}

describe('M03 s06 rice counter', () => {
  it('rejects malformed actions before replay', () => {
    for (const a of [{step:'order',dish:'constructor'}, {step:'sit',seat:-1}, {step:'bite',bite:1.2}, {step:'bite',bite:7}]) {
      expect(isCoreAction({ type:'RICE_MEAL', id:1, ...a })).toBe(false);
    }
  });
  it('requires aligned sockets, preserves the plate and only releases once', () => {
    const {driver, plate, handoff, table, playCue} = diner();
    expect(plate.parent).toBe(handoff);
    expect(driver.pressEat()).toBe(false);
    handoff.position.x = .02;
    expect(driver.place()).toBe(false);
    handoff.position.x = 0;
    handoff.rotation.x = .4;
    expect(driver.place()).toBe(false);
    handoff.rotation.x = 0;
    expect(driver.place()).toBe(true);
    expect(plate.parent).toBe(table);
    expect(driver.place()).toBe(false);
    expect(playCue).toHaveBeenCalledExactlyOnceWith('set-down');
  });
  it('prevents spam, supports interruption and restores actual portions after Continue', () => {
    const {driver, store, portions, plate} = diner();
    driver.place();
    expect(driver.pressEat(true)).toBe(false);
    expect(driver.pressEat()).toBe(true);
    driver.update(1.6); // Mid-lift, after the right hand reaches the utensil and scoops.
    expect(driver.pressEat()).toBe(false);
    expect(portions.get('rice1')?.visible).toBe(false);
    driver.update(.01, true);
    expect(portions.get('rice1')?.visible).toBe(true);
    driver.pressEat();
    driver.update(biteSeconds - .4);
    expect(driver.pay()).toBe(false);
    driver.update(.1, true);
    expect(store.getState().riceMeal?.order?.bites).toBe(1);
    driver.update(120);
    expect(store.getState().riceMeal?.order?.bites).toBe(1);
    const progress = encodeProgress(store.getState(), null, 'start')!;
    const restored = restoreProgress(JSON.parse(JSON.stringify(progress)));
    if (!restored.ok) throw Error(restored.reason);
    store.replace(restored.state);
    driver.reset();
    expect(portions.get('rice1')?.visible).toBe(false);
    expect(portions.get('main1')?.visible).toBe(false);
    expect(portions.get('rice2')?.visible).toBe(true);
    expect(plate.scale.toArray()).toEqual([1,1,1]);
    expect(store.dispatch({type:'RICE_MEAL',step:'bite',id:1,bite:1}).accepted).toBe(false);
  });
  it('synchronizes recorded foley with one manual bite; never spends a second bite on held input', () => {
    const { driver, store, playCue } = diner();
    driver.place();
    expect(driver.pressEat()).toBe(true);
    for (let n = 1; n <= Math.floor(biteSeconds * 60); n++) {
      driver.update(1 / 60);
      expect(driver.pressEat(true)).toBe(false);
      if (n < 240) expect(store.getState().riceMeal?.order?.bites).toBe(0);
    }
    driver.update(20);
    expect(store.getState().riceMeal?.order?.bites).toBe(1);
    expect(playCue.mock.calls.map(([cue]) => cue)).toEqual(['set-down', 'scoop', 'chew', 'swallow']);
  });
  it.each(Object.keys(riceMenu) as RiceDish[])('settles %s once and allows a later visit', dish => {
    const { driver, store, portions } = diner(dish);
    const before = store.getState().resources.cash;
    const time = store.getState().resources.timeMinutes;
    driver.place();
    for (let i = 0; i < mouthfuls.length; i++) {
      expect(driver.pressEat()).toBe(true);
      driver.update(biteSeconds);
    }
    expect(driver.pressEat()).toBe(false);
    expect([...portions.values()].every(part => !part.visible)).toBe(true);
    expect(store.getState().resources.cash).toBe(before);
    expect(store.getState().resources.timeMinutes).toBe(time - 30);
    expect(driver.pay()).toBe(true);
    expect(driver.pay()).toBe(false);
    expect(store.getState().resources.cash).toBe(before - riceMenu[dish].price);
    expect(store.getState().device.ledger).toHaveLength(1);
    expect(store.dispatch({type:'RICE_MEAL',step:'order',id:2,dish}).accepted).toBe(true);
    expect(store.dispatch({type:'RICE_MEAL',step:'serve',id:1}).accepted).toBe(false);
  });
  it('rejects another order while unpaid, and a payment with insufficient funds', () => {
    const {store,driver} = diner();
    driver.place();
    const state = store.getState();
    expect(store.dispatch({type:'RICE_MEAL',step:'order',id:2,dish:'egg'}).accepted).toBe(false);
    const result = chapterReducer({...state, resources:{...state.resources,cash:500}}, { type:'RICE_MEAL',step:'pay',id:1 });
    expect(result.accepted).toBe(false);
  });
});
