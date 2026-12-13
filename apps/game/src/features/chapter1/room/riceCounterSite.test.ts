import { readFileSync } from "node:fs";
import { mission02VoiceUrl } from "../voice/mission02Voice";
import { expect, it } from "vitest";
import { createInitialState } from "../../../game/narrative/reducer";
import { createChapterStore } from "../../../game/narrative/store";
import { casualRiceReply, progressRiceMeal, riceMenu } from "../../../game/narrative/chapter1/riceMeal";
import { nearRiceCounter, riceCounterSite } from "./riceCounterSite";

it('loads the authored stall when Alex approaches Bình Tây, not on the other side of the map', () => {
  expect(nearRiceCounter(riceCounterSite)).toBe(true);
  for (const z of [-130, -125.60, -121.55]) {
    expect(nearRiceCounter({x:-18.35,z},1.64)).toBe(false);
  }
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

it.each([true, false])('uses the appropriate recorded answer, casual=%s', (casual) => {
  const store = createChapterStore(createInitialState());
  store.dispatch({type:'START_CHAPTER'});
  const base = {type:'RICE_MEAL',id:1} as const;
  expect(store.dispatch({...base,step:'order',dish:'egg',dialogue:true,...(casual?{casual:true}:{})}).accepted).toBe(true);
  const response = casual ? casualRiceReply.id : 'm03.s06.alex.05';
  const original = ['m03.s06.alex.04','m03.s06.rice_vendor.04',response,'m03.s06.rice_vendor.05'];
  for (const line of original) {
    expect(store.getState().riceMeal?.order?.cue).toBe(line);
    expect(store.dispatch({...base,step:'heard',line}).accepted).toBe(true);
    expect(store.dispatch({...base,step:'heard',line}).accepted).toBe(false);
  }
  expect(store.dispatch({...base,step:'sit',seat:1}).accepted).toBe(true);
  for (const locale of ['vi','en'] as const) {
    const url = mission02VoiceUrl(response, locale);
    expect(url).toContain(`/${locale}/lines/${response}.mp3`);
    expect(readFileSync(`public/audio/mission02/${locale}/lines/${response}.mp3`).length).toBeGreaterThan(1000);
  }
});
