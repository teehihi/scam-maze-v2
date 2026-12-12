import { Group, Box3, Vector3 } from 'three';
import { makeRiceDish, makeRiceSpoon } from './riceDish';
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
    driver.update(1);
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

describe('M03 food geometry', () => {
  it.each(Object.keys(riceMenu) as RiceDish[])('authoring and pickup sockets: %s', dish => {
    const {plate,portions} = makeRiceDish(dish);
    expect([...portions.keys()].sort()).toEqual(mouthfuls.flat().sort());
    const bounds = new Box3().setFromObject(plate,true);
    expect(bounds.getSize(new Vector3()).x).toBeCloseTo(.24,3);
    expect(bounds.min.y).toBeCloseTo(0,4);
    expect(bounds.max.y).toBeLessThan(.055);
    const {spoon,animate} = makeRiceSpoon();
    const mouth = new Vector3(.1,.32,.3);
    for (const [index, [rice]] of mouthfuls.entries()) {
      animate({phase:'scoop',index,progress:1},mouth);
      expect(new Box3().setFromObject(portions.get(rice)!,true).containsPoint(spoon.position)).toBe(true);
      animate({phase:'eat',index,progress:0},mouth);
      expect(spoon.position.distanceTo(mouth)).toBeLessThan(.0001);
    }
    animate(null,mouth);
    expect(spoon.visible).toBe(false);
  });
});
