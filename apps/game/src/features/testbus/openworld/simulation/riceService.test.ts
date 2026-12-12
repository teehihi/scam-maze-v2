// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Group } from 'three';
import { createInitialState } from '../../../../game/narrative/reducer';
import { createChapterStore } from '../../../../game/narrative/store';
import { mouthfuls } from '../../../../game/narrative/chapter1/riceMeal';
import { mountRiceService, type RiceStatus } from './riceService';

// Exercise the service clock, chapter actions and camera exit independently of
// network/texture decoding. The real GLB vertex and skin path is in riceHand.test.
vi.mock('./riceVendor', () => ({createRiceVendor: () => ({ready:Promise.resolve(false),dispose() {}})}));
vi.mock('./riceHand', () => ({loadRiceHand: async () => ({
  arm:new Group(), drink() {}, animate() {}, dispose() {},
})}));
vi.mock('./riceDish', () => ({makeRiceDish: () => {
  const plate = new Group(), glass = new Group();
  glass.name = 'traDa';
  glass.position.set(.107,.050375,-.108);
  plate.add(glass);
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

async function seated() {
  const store = createChapterStore(createInitialState());
  store.dispatch({type:'START_CHAPTER'});
  store.dispatch({type:'RICE_MEAL',id:1,step:'order',dish:'egg'});
  store.dispatch({type:'RICE_MEAL',id:1,step:'sit',seat:1});
  store.dispatch({type:'RICE_MEAL',id:1,step:'serve'});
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
    speaker:()=>({lang:'vi'}), sfx:()=>1, onPlace() {}, onStatus:s=>{status=s;},
  });
  await Promise.resolve();
  await Promise.resolve();
  const glass = surface.getObjectByName('traDa')!;
  return {
    store, service, glass, status:()=>status, walk:()=>view(new Set(['KeyW'])),
    pause(v:boolean){paused=v;}, interrupt(v:boolean){blocked=v;},
    advance(frames:number){for(let i=0;i<frames;i++) tick(now+=50);},
  };
}

describe('Scene 06: bites and free iced tea share one physical hand',() => {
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
    expect(store.getState()).toBe(before);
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
});
