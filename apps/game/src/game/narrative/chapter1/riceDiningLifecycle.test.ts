import {expect,it} from 'vitest';
import {createInitialState} from '../reducer';
import {createChapterStore} from '../store';
import {encodeProgress,restoreProgress} from '../../saves/chapterProgress';
import {riceMenu,type RiceAction} from './riceMeal';
const setup=()=>{
  const store=createChapterStore(createInitialState());
  store.dispatch({type:'START_CHAPTER'});
  const put=(a:Omit<RiceAction,'type'> & Record<string,unknown>)=>store.dispatch({type:'RICE_MEAL',...a} as RiceAction).accepted;
  return {store,put};
};
it('charges once on order, allows ending after one bite, and replays pending clearance',()=>{
  const {store,put}=setup();
  const cash=store.getState().resources.cash;
  expect(put({step:'order',id:1,dish:'pork',prepay:true})).toBe(true);
  expect(put({step:'order',id:1,dish:'pork',prepay:true})).toBe(false);
  expect(store.getState().resources.cash).toBe(cash-riceMenu.pork.price);
  expect(put({step:'sit',id:1,seat:1})).toBe(true);
  expect(put({step:'serve',id:1})).toBe(true);
  expect(put({step:'pay',id:1})).toBe(false);
  expect(put({step:'sauce',id:1,ml:1,bites:0})).toBe(true);
  expect(put({step:'tea',id:1,sip:1})).toBe(true);
  expect(put({step:'tea',id:1,sip:1})).toBe(false);
  expect(put({step:'bite',id:1,bite:1})).toBe(true);
  expect(put({step:'finish',id:1})).toBe(true);
  expect(put({step:'finish',id:1})).toBe(false);
  expect(put({step:'order',id:2,dish:'pork',prepay:true})).toBe(false);
  const save=encodeProgress(store.getState(),null,'start');
  if(!save)throw Error('Could not encode meal snapshot');
  const restored=restoreProgress(save);
  expect(restored.ok).toBe(true);
  if(!restored.ok)throw Error('Restore failed');
  expect(restored.state.resources.cash).toBe(cash-riceMenu.pork.price);
  expect(restored.state.riceMeal?.order).toMatchObject({bites:1,teaSips:1,sauceMl:1,paid:true,prepaid:true,clearing:true});
  expect(put({step:'clear',id:1})).toBe(true);
  expect(put({step:'clear',id:1})).toBe(false);
  expect(put({step:'order',id:2,dish:'egg',prepay:true})).toBe(true);
  expect(store.getState().resources.cash).toBe(cash-riceMenu.pork.price-riceMenu.egg.price);
});
it('rejects a fifth sip and preserves already paid historical checkouts',()=>{
  const {store,put}=setup();
  const cash=store.getState().resources.cash;
  expect(put({step:'order',id:1,dish:'egg'})).toBe(true);
  expect(put({step:'sit',id:1,seat:1})).toBe(true);
  expect(put({step:'serve',id:1})).toBe(true);
  for(let sip=1;sip<=4;sip++)expect(put({step:'tea',id:1,sip})).toBe(true);
  expect(put({step:'tea',id:1,sip:5})).toBe(false);
  expect(put({step:'pay',id:1})).toBe(true);
  expect(store.getState().resources.cash).toBe(cash-riceMenu.egg.price);
  expect(put({step:'order',id:2,dish:'braised',prepay:true})).toBe(true);
});

it.each([false,true])('replays a legacy partly eaten save without a second charge (paid=%s)',legacyPaid=>{
  const {store,put}=setup();
  const initialCash=store.getState().resources.cash;
  expect(put({step:'order',id:1,dish:'pork'})).toBe(true);
  expect(put({step:'sit',id:1,seat:1})).toBe(true);
  expect(put({step:'serve',id:1})).toBe(true);
  expect(put({step:'sauce',id:1,ml:1,bites:0})).toBe(true);
  expect(put({step:'bite',id:1,bite:1})).toBe(true);
  if(legacyPaid)expect(put({step:'pay',id:1})).toBe(true);
  const restored=restoreProgress(JSON.parse(JSON.stringify(encodeProgress(store.getState(),null,'start'))));
  expect(restored.ok).toBe(true);
  if(!restored.ok)throw Error('Legacy history failed replay');
  expect(restored.state.riceMeal?.order).toEqual(store.getState().riceMeal?.order);
  expect(restored.state.riceMeal?.order).toMatchObject({id:1,served:true,bites:1,sauceMl:1,paid:legacyPaid});
  expect(restored.state.resources.cash).toBe(initialCash-(legacyPaid?riceMenu.pork.price:0));
  expect(restored.state.device.ledger).toHaveLength(legacyPaid?1:0);
  if(!legacyPaid){
    const continued=createChapterStore(restored.state);
    expect(continued.dispatch({type:'RICE_MEAL',step:'finish',id:1}).accepted).toBe(true);
    expect(continued.getState().resources.cash).toBe(initialCash);
  }
});
