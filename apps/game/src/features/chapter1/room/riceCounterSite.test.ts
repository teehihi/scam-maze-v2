import { expect, it } from "vitest";
import { createInitialState } from "../../../game/narrative/reducer";
import { createChapterStore } from "../../../game/narrative/store";
import { progressRiceMeal, riceMenu } from "../../../game/narrative/chapter1/riceMeal";
import { nearRiceCounter, riceCounterSite } from "./riceCounterSite";

it('loads the authored stall when Alex approaches Bình Tây, not on the other side of the map', () => {
  expect(nearRiceCounter(riceCounterSite)).toBe(true);
  expect(nearRiceCounter({x:riceCounterSite.x+27.9,z:riceCounterSite.z})).toBe(true);
  expect(nearRiceCounter({x:riceCounterSite.x+28.1,z:riceCounterSite.z})).toBe(false);
});

it('takes and pays for a normal order without triggering the waiting-for-viewing story', () => {
  const store = createChapterStore(createInitialState());
  store.dispatch({type:'START_CHAPTER'});
  const before = store.getState();
  expect(before.story?.phase).not.toBe('waiting');
  expect(store.dispatch({type:'STORY_RICE',step:'approach'}).accepted).toBe(false);
  expect(store.dispatch({type:'RICE_MEAL',step:'order',dish:'egg',id:1}).accepted).toBe(true);
  expect(store.dispatch({type:'RICE_MEAL',step:'sit',seat:1,id:1}).accepted).toBe(true);
  expect(store.dispatch({type:'RICE_MEAL',step:'serve',id:1}).accepted).toBe(true);
  expect(store.dispatch({type:'RICE_MEAL',step:'bite',bite:1,id:1}).accepted).toBe(true);
  expect(store.dispatch({type:'RICE_MEAL',step:'pay',id:1}).accepted).toBe(true);
  const after = store.getState();
  expect(after.story).toEqual(before.story);
  expect(after.resources.cash).toBe(before.resources.cash-riceMenu.egg.price);
  expect(after.riceMeal?.ateHere).toBeUndefined();
  expect(after.riceMeal?.order).toMatchObject({served:true,bites:1,paid:true});
  expect(progressRiceMeal({...after.riceMeal!,order:{...after.riceMeal!.order!,paid:false,bites:0}},
    {type:'RICE_MEAL',step:'bite',id:1,bite:1},before.resources.cash,true)?.ateHere).toBe(true);
});
