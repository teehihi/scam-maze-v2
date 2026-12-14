// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Group, Vector3 } from 'three';
import { createInitialState } from '../../../../game/narrative/reducer';
import { createChapterStore } from '../../../../game/narrative/store';
import { encodeProgress, restoreProgress } from '../../../../game/saves/chapterProgress';
import { mouthfuls, sauceCapacity } from '../../../../game/narrative/chapter1/riceMeal';
import { mountRiceService, type RiceStatus } from './riceService';

// Exercise the service clock, chapter actions and camera exit independently of
// network/texture decoding. The real GLB vertex and skin path is in riceHand.test.
vi.mock('./riceVendor', () => ({prepareRiceMerchant: () => true, createRiceVendor: () => ({ready:Promise.resolve(false),returned:()=>true,dispose() {}})}));
vi.mock('./riceHand', () => ({loadRiceHand: async () => ({
  arm:new Group(), drink() {}, pour() {}, animate() {}, dispose() {},
})}));
vi.mock('./riceDish', () => ({makeRiceDish: () => {
  const plate = new Group(), glass = new Group();
  glass.name = 'traDa';
  plate.name = 'dish';
  glass.position.set(.107,.050375,-.108);
  const bowl=new Group();
  bowl.name='nuocMam';
  bowl.position.set(-.153,.01363,.026);
  plate.add(glass,bowl);
  const portions = new Map(mouthfuls.flat().map(name=>[name,new Group()]));
  return {plate,portions,ready:Promise.resolve(true),dispose() {}};
}}));
vi.mock('./riceSpoon', () => ({makeRiceSpoon: () => ({spoon:new Group(), animate() {}, dispose() {}})}));
const cues = vi.hoisted(()=>vi.fn());
vi.mock('./riceFoley', () => ({createRiceFoley: () => ({
  playCue:cues, setGain() {}, stop() {}, dispose() {},
})}));

afterEach(()=>{
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function seated(served = true, seat: 1|2 = 1) {
  const store = createChapterStore(createInitialState());
  store.dispatch({type:'START_CHAPTER'});
  store.dispatch({type:'RICE_MEAL',id:1,step:'order',dish:'egg'});
  store.dispatch({type:'RICE_MEAL',id:1,step:'sit',seat});
  if (served) store.dispatch({type:'RICE_MEAL',id:1,step:'serve'});
  const onPlace=vi.fn();
  let paused=false, blocked=false, status: RiceStatus='loading';
  let now=performance.now();
  let tick!: FrameRequestCallback, view!: (keys: ReadonlySet<string>) => unknown;
  vi.stubGlobal('document',{hidden:false});
  vi.stubGlobal('requestAnimationFrame',(cb:FrameRequestCallback)=>{tick=cb;return 1;});
  vi.stubGlobal('cancelAnimationFrame',()=>{});
  const surface = new Group();
  const service = mountRiceService({
    store, surface, order:store.getState().riceMeal!.order!,
    world:{attachTableView(read){view=read;return ()=>{};}},
    inReach:()=>true, paused:()=>paused, blocked:()=>blocked,
    speaker:()=>({lang:'vi'}), sfx:()=>1, onPlace, onStatus:s=>{status=s;},
  });
  for(let i=0;i<8;i++) await Promise.resolve();
  const glass = surface.getObjectByName('traDa')!;
  return {
    store, service, glass, plate:surface.getObjectByName('dish')!, onPlace, status:()=>status, walk:()=>view(new Set(['KeyW'])),
    pause(v:boolean){paused=v;}, interrupt(v:boolean){blocked=v;},
    advance(frames:number){for(let i=0;i<frames;i++) tick(now+=50);},
  };
}

describe('Scene 06: bites and free iced tea share one physical hand',() => {
  it.each([1,2] as const)('keeps optional seasoning in the chapter replay for seat %d, even mid-pour',async seat=>{
    const {service,store,status,plate,advance,pause,interrupt,walk} = await seated(true,seat);
    const bowl=plate.getObjectByName('nuocMam')!;
    const dock=bowl.position.clone();
    const before=store.getState().resources;
    const read=()=>store.getState().riceMeal!.order!;
    function replay() {
      const data=encodeProgress(store.getState(),null,'start');
      const restored=restoreProgress(JSON.parse(JSON.stringify(data)));
      if (!restored.ok) throw Error(restored.reason);
      expect(restored.state.riceMeal).toEqual(store.getState().riceMeal);
      expect(restored.state.resources).toEqual(store.getState().resources);
      expect(restored.state.device.ledger).toEqual(store.getState().device.ledger);
      return restored.state.riceMeal!.order!;
    }
    expect(replay().sauceMl).toBeUndefined();
    expect(service.holdSauce()).toBe(true);
    advance(16); service.releaseSauce(); advance(20);
    expect(read().sauceMl).toBeUndefined();
    expect(bowl.position.equals(dock)).toBe(true);
    expect(service.holdSauce()).toBe(true);
    advance(34);
    const ml=replay().sauceMl!;
    expect(ml).toBeGreaterThan(0);
    expect(ml).toBeLessThan(sauceCapacity);
    expect(service.pay()).toBe(false);
    service.pressEat();
    expect(service.pressTea()).toBe(false);
    expect(service.holdSauce()).toBe(false);
    expect(status()).toBe('pour');
    expect(plate.getObjectByName('sauce-stream')!.visible).toBe(true);
    pause(true); advance(150); pause(false);
    expect(plate.getObjectByName('sauce-stream')!.visible).toBe(false);
    advance(30);expect(read().sauceMl).toBe(ml);
    expect(store.getState().resources).toEqual(before);
    expect(status()).toBe('ready');
    service.pressEat();
    expect(service.holdSauce()).toBe(false);
    advance(102);
    expect(read().bites).toBe(1);
    expect(service.holdSauce()).toBe(true);
    advance(34); interrupt(true); advance(1);
    expect(bowl.position.equals(dock)).toBe(true);
    expect(read().sauceMl).toBeGreaterThan(ml);
    interrupt(false);
    expect(service.holdSauce()).toBe(true);
    advance(150);
    expect(status()).toBe('ready');
    expect(service.holdSauce()).toBe(false);
    expect(replay()).toMatchObject({bites:1,sauceMl:sauceCapacity,sauceByBite:[ml,sauceCapacity-ml,0,0,0,0]});
    expect(plate.children.filter(c=>c.name==='nuocMam')).toHaveLength(1);
    walk(); expect(status()).toBe('away');
    expect(store.getState().device.ledger).toHaveLength(0);
    service.pressEat();
    expect(service.pay()).toBe(true);
    expect(service.pay()).toBe(false);
    expect(store.getState().device.ledger).toHaveLength(1);
    service.dispose();
  });
  it('locks E/G/B during the sip, keeps the bill untouched, then accepts one bite',async()=>{
    const {store,service,status,advance}=await seated();
    const before = store.getState();
    expect(status()).toBe('ready');
    expect(service.pressTea()).toBe(true);
    expect(status()).toBe('sip');
    for (let i=0;i<70;i++) {
      service.pressEat();
      expect(service.pressTea()).toBe(false);
      expect(service.pay()).toBe(false);
      advance(1);
    }
    advance(2);
    expect(store.getState().resources).toEqual(before.resources);
    expect(store.getState().device.ledger).toEqual(before.device.ledger);
    expect(store.getState().riceMeal?.order?.teaSips).toBe(1);
    expect(cues.mock.calls.map(([cue])=>cue)).toEqual(['tea','set-down']);
    expect(status()).toBe('ready');
    service.pressEat();
    advance(35);
    expect(service.pressTea()).toBe(false);
    advance(70);
    expect(store.getState().riceMeal?.order?.bites).toBe(1);
    expect(service.pay()).toBe(true);
    expect(store.getState().device.ledger).toHaveLength(1);
    expect(service.pressTea()).toBe(false);
    service.dispose();
  });

  it('holds on pause and re-docks on a call or moving away, without leaking a swallow',async()=>{
    const {service,store,status,glass,advance,pause,interrupt,walk}=await seated();
    const dock=glass.position.clone();
    service.pressTea();
    advance(26);
    const held=glass.position.clone();
    expect(held.distanceTo(dock)).toBeGreaterThan(.2);
    pause(true);
    advance(200);
    expect(glass.position.equals(held)).toBe(true);
    pause(false);
    interrupt(true);
    advance(1);
    expect(status()).toBe('ready');
    expect(glass.position.equals(dock)).toBe(true);
    expect(service.pressTea()).toBe(false);
    interrupt(false);
    service.pressTea();
    advance(38);
    expect(glass.quaternion.w).toBeLessThan(1);
    walk();
    expect(status()).toBe('away');
    expect(glass.position.equals(dock)).toBe(true);
    expect(glass.quaternion.w).toBe(1);
    expect(service.pressTea()).toBe(false);
    service.pressEat();
    expect(status()).toBe('ready');
    expect(store.getState().riceMeal?.order?.bites).toBe(0);
    expect(cues.mock.calls.map(([cue])=>cue)).toEqual(['tea']);
    service.dispose();
  });

  it.each([1,2] as const)('keeps the delivery clear of tea and cutlery for seat %d',async seat=>{
    const {service,plate,glass,advance,store} = await seated(false,seat);
    const centre = new Vector3();
    let pans = 0;
    for (let frame = 0; frame < 80; frame++) {
      advance(1);
      if (!plate.visible) continue;
      plate.worldToLocal(glass.getWorldPosition(centre));
      expect(centre.z + .032).toBeLessThan(-.16); // rim clears tray edge
      const tray = glass.parent!.worldToLocal(plate.getWorldPosition(centre));
      expect(tray.x + .155).toBeLessThan(.285);
      expect(tray.x - .205).toBeGreaterThan(-.50);
      if (tray.x < -.01) pans++;
    }
    expect(pans).toBeGreaterThan(8);
    expect(store.getState().riceMeal?.order?.served).toBe(true);
    service.dispose();
  });

  it('separates tea from the incoming tray and defers a serving line during a call', async()=>{
    const {service, store, status, glass, onPlace, advance, interrupt} = await seated(false);
    const dock = glass.position.clone(), table = glass.parent;
    expect(status()).toBe('waiting');
    advance(44); // 2.2 s: use the tea at the end of the waiting window
    expect(service.pressTea()).toBe(true);
    advance(62);
    expect(store.getState().riceMeal?.order?.served).toBe(false);
    expect(status()).toBe('sip');
    expect(onPlace).not.toHaveBeenCalled();
    advance(14);
    expect(status()).toBe('delivery');
    expect(glass.position.equals(dock)).toBe(true);
    expect(service.pressTea()).toBe(false);
    expect(service.pay()).toBe(false);
    interrupt(true);
    advance(36);
    expect(store.getState().riceMeal?.order?.served).toBe(true);
    expect(onPlace).not.toHaveBeenCalled();
    expect(status()).toBe('delivery');
    expect(service.pay()).toBe(false);
    expect(glass.parent).toBe(table);
    expect(glass.position.equals(dock)).toBe(true);
    interrupt(false);
    advance(100);
    expect(onPlace).toHaveBeenCalledTimes(1);
    expect(status()).toBe('ready');
    expect(cues.mock.calls.map(([cue])=>cue)).toEqual(['tea','set-down']);
    expect(store.getState().riceMeal?.order?.bites).toBe(0);
    service.dispose();
  });
});
