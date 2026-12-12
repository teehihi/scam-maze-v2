import { useEffect, useEffectEvent, useRef, useState } from 'react';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { ChapterStore } from '../../../game/narrative/store';
import { atRiceConversation } from '../../../game/narrative/chapter1/riceVendor';
import { RiceVendorTalk } from './RiceVendorTalk';
import { mouthfuls, riceMenu, type RiceDish } from '../../../game/narrative/chapter1/riceMeal';
import { mission03V6Lines, type Mission03V6LineId } from '../../../game/narrative/chapter1/mission03V6Lines';
import { lineVoiceClock } from '../device/lineVoice';
import { useV6Line } from './useV6Line';
import { useChapterState } from '../useChapterState';
import { disposeScene } from '../../testbus/openworld/simulation/scene-kit';
import { RICE_MODELS } from '../../testbus/openworld/simulation/riceDish';
import { mountRiceService, type RiceStatus, type RiceVoice } from '../../testbus/openworld/simulation/riceService';
import { setLunchTable } from '../../testbus/openworld/simulation/riceTable';
import { mountRiceKitchen } from '../../testbus/openworld/world/riceKitchen';
import { fitsApprovedSidewalk } from '../../testbus/openworld/world/saigonNeighborhoodProps';
import { fitRouteProp, ROUTE_PROP_URL } from '../../testbus/openworld/world/saigonRouteProps';
import type { OpenWorldEngine } from '../../testbus/openworld/world/OpenWorldEngine';
import type { RoomStoryBridge } from './roomStoryBridge';

const site = { id: 'mission03-rice-counter', kind: 'lunch-table', x:-18.61, y:.182, z:-132.5,
  yaw:Math.PI/2, maxScale:.92, maxWidth:1.44, maxDepth:1.74, maxHeight:1.01 } as const;
const callout = 'm03.s06.rice_vendor.01';
const invitation = 'm03.s06.rice_vendor.02';
const menuLine = 'm03.s06.rice_vendor.03';
const dishes = Object.keys(riceMenu) as RiceDish[];

interface Props {
  store: ChapterStore;
  world: OpenWorldEngine;
  bridge: RoomStoryBridge;
  paused: boolean;
  vi: boolean;
  voiceGain: number;
  sfxGain: number;
}

function mountCounter(world: OpenWorldEngine, source: T.Group) {
  if (!fitsApprovedSidewalk(site)) return;
  const root = fitRouteProp(source, site);
  if (!root) return;
  setLunchTable(root, site);
  // Probe the actual tabletop instead of anchoring the dish to the highest condiment bottle.
  const point = new T.Vector3(site.x, 2, site.z);
  root.updateMatrixWorld(true);
  const top = new T.Raycaster(point, new T.Vector3(0,-1,0)).intersectObject(root)[0]?.point.y;
  if (!top || top < site.y+.6 || top > site.y+.8) return;
  const bounds = new T.Box3().setFromObject(root, true);
  const rect = { x0:bounds.min.x, x1:bounds.max.x, z0:bounds.min.z, z1:bounds.max.z };
  if ([...world.street.solids,...(world.districts?.solids ?? [])].some(s =>
      s.x1 > rect.x0 && s.x0 < rect.x1 && s.z1 > rect.z0 && s.z0 < rect.z1)) return;
  const release = world.addStreetFixtureCollider(rect);
  const surface = new T.Group();
  surface.position.set(site.x, top + .001, site.z);
  world.outdoorRoot.add(root, surface);
  const kitchen = mountRiceKitchen(world, surface, site.y);
  return { surface, kitchen, dispose() {
    kitchen.dispose();
    release();
    root.removeFromParent();
    surface.removeFromParent();
    disposeScene(root);
  } };
}

export default function RiceCounter({ store, world, bridge, paused, vi, voiceGain, sfxGain }: Props) {
  const [siteView,setSiteView] = useState<ReturnType<typeof mountCounter>>();
  const lang = vi ? 'vi' : 'en';
  const [lines, setLines] = useState<readonly Mission03V6LineId[]>([]);
  const advertised = useRef(false), invited = useRef(false);
  const [earshot, setEarshot] = useState(false);
  const met = useChapterState(store, s => !!s.riceMeal?.metVendor);
  const [declined,setDeclined] = useState(false);
  const [menu,setMenu] = useState(false);
  const [near,setNear] = useState(false);
  const isPaused = useRef(paused);
  isPaused.current = paused;
  const order = useChapterState(store,s=>s.riceMeal?.order);
  const awaitingTalk = useChapterState(store, s=>atRiceConversation(s.story));
  const atTalk = awaitingTalk && (!order || order.paid);
  const blockingDevice = useChapterState(store,s=>!!s.call.current || s.phone.open ||
    s.story?.deposit?.phase === 'call');
  useEffect(() => {
    let previous = store.getState().riceMeal;
    let previousTalk = store.getState().story?.riceTalk;
    return store.subscribe(() => {
      const latest = store.getState().riceMeal;
      const talk = store.getState().story?.riceTalk;
      if (latest === previous && talk === previousTalk) return;
      previousTalk = talk;
      previous = latest;
      if (latest) bridge.saveCheckpoint?.();
    });
  }, [store, bridge]);
  const driver = useRef<ReturnType<typeof mountRiceService> | null>(null);
  const [status, setStatus] = useState<RiceStatus>('loading');
  const [attempt, retry] = useState(0);
  const blocked = () => isPaused.current || world.onBus || !!world.storyNpcs.getActiveDialogue() ||
    bridge.overlayOpen() || !!store.getState().conversation || !!store.getState().call.current || store.getState().phone.open ||
    store.getState().story?.deposit?.phase === 'call';
  const within = (metres:number) => world.feet.y < .7 && Math.hypot(world.feet.x-site.x,world.feet.z-site.z) < metres;
  const inReach = () => within(1.64);
  const advertising = lines[0] === callout;

  useEffect(() => {
    if (atTalk) {
      invited.current = true;
      setMenu(false);
    }
    if (paused && !blockingDevice) return;
    if (atTalk || !earshot || blockingDevice) {
      setLines(previous => previous.length ? [] : previous);
      return;
    }
    // .01 is a stall call heard in passing, never an extra forced line for
    // a save already beside the table. Finish it before the direct invitation.
    if (!near) {
      if (!met && !advertised.current && !invited.current) {
        advertised.current = true;
        setLines([callout]);
      } else if (!advertising) setLines(previous => previous.length ? [] : previous);
      return;
    }
    if (!advertising && !invited.current && !met) {
      invited.current = true;
      setLines([invitation]);
    }
  }, [near, earshot, advertising, blockingDevice, paused, met, atTalk]);

  // One local clip at a time. A phone interruption always wins; no synthetic fallback or
  // repeated ambient invitations when the buyer returns from the phone.
  const line = atTalk ? undefined : lines[0];
  const local = useRef<{ line?: string; lang: "vi" | "en"; sfxGain: number }>({ line, lang, sfxGain });
  local.current = { line, lang, sfxGain };
  const audible = near || (earshot && advertising);
  const fallback = useV6Line(audible && !blockingDevice ? line : undefined, lang, voiceGain, paused,
    heard => setLines(queue => queue[0] === heard ? queue.slice(1) : queue));
  function speaker(): RiceVoice {
    const active = store.getState().story?.riceTalk?.line ?? local.current.line;
    const time = active?.includes('.rice_vendor.') ? lineVoiceClock('v6:' + active)?.time : undefined;
    return { line: time == null ? undefined : active, time, lang: local.current.lang };
  }

  useEffect(() => {
    let unmounted = false;
    let current: ReturnType<typeof mountCounter>;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    loader.load(ROUTE_PROP_URL + 'lunch-table.glb', ({scene}) => {
      if (!unmounted) current = mountCounter(world, scene);
      if (current) setSiteView(current);
      else disposeScene(scene);
    }, undefined, () => console.warn('Rice counter unavailable: lunch table did not load.'));
    return () => { unmounted=true; current?.dispose(); };
  }, [world]);

  useEffect(() => {
    if (!siteView) return;
    const refresh = () => {
      if (isPaused.current) return;
      const clear = within(4.3) && !blocked();
      const available = clear && inReach();
      setEarshot(clear);
      setNear(available);
      if (!available) {
        setMenu(false);
        setDeclined(false);
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 150);
    let raf = 0;
    const speak = () => {
      const { line, time, lang } = speaker();
      siteView.kitchen.setSpeech(line, time, lang, isPaused.current || document.hidden ? 0 : local.current.sfxGain);
      raf = requestAnimationFrame(speak);
    };
    raf = requestAnimationFrame(speak);
    return () => { window.clearInterval(timer); cancelAnimationFrame(raf); };
  }, [world, siteView, bridge, store]);

  // Do not rebuild visual state on every accepted bite; the driver owns the current animation.
  useEffect(() => {
    const current = store.getState().riceMeal?.order;
    if (!siteView || !current?.seat || current.paid) return;
    const session = mountRiceService({
      surface: siteView.surface, world, store, order: current,
      paused: () => isPaused.current, blocked, inReach, speaker, sfx: () => local.current.sfxGain,
      onStatus: setStatus,
      onPlace: () => setLines(['m03.s06.rice_vendor.06', 'm03.s06.rice_vendor.07']),
    });
    driver.current = session;
    return () => {
      driver.current = null;
      session.dispose();
    };
  }, [siteView, world, store, bridge, order?.id, order?.seat, order?.paid, attempt]);

  const choose = (code: string) => {
    if (line || !near || !inReach() || blocked()) return;
    const current = store.getState().riceMeal?.order;
    if (!current || current.paid) {
      if (code === 'KeyE' || (code === 'KeyX' && !declined && !menu && !current)) {
        if (!store.getState().riceMeal && !store.dispatch({ type:'RICE_MEAL',step:'greet' }).accepted) return;
        const skip = menu || code === 'KeyX';
        setDeclined(skip);
        setLines(skip ? ['m03.s06.alex.06','m03.s06.rice_vendor.08'] : [menuLine]);
        setMenu(!skip);
      } else if (menu) {
        const dish = dishes.find((_,i)=>code === 'Digit'+(i+1));
        if (dish && store.dispatch({type:'RICE_MEAL',step:'order',dish,id:(current?.id ?? 0)+1}).accepted) {
          setLines([riceMenu[dish].line,'m03.s06.rice_vendor.04','m03.s06.alex.05','m03.s06.rice_vendor.05']);
          setMenu(false);
        }
      }
    } else if (code === 'KeyE' && !current.seat) {
      store.dispatch({type:'RICE_MEAL',step:'sit',seat:world.feet.x >= site.x ? 1 : 2,id:current.id});
    } else if (code === 'KeyE' && status === 'unavailable') retry(n=>n+1);
    else if (code === 'KeyE' && (current.served || status === 'away')) driver.current?.pressEat();
    else if (code === 'KeyG' && current.seat) driver.current?.pressTea();
    else if (code === 'KeyB' && current.served && driver.current?.pay()) setLines([]);
  };
  // Keep this listener stable even if a capture-phase HUD updates on keydown.
  // Re-registering during event propagation can consume the physical E press.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (atTalk || !near || blockingDevice || blocked() || !inReach() ||
        event.altKey || event.metaKey || event.ctrlKey ||
        !(event.code === 'KeyE' ||
          (event.code === 'KeyX' && !menu && !declined && !order) ||
          (event.code === 'KeyB' && order?.served && !order.paid) ||
          (event.code === 'KeyG' && order?.seat && !order.paid) ||
          (menu && /^Digit[1-4]$/.test(event.code)))) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    if (!event.repeat) choose(event.code);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown',listen,true);
    return () => window.removeEventListener('keydown',listen,true);
  }, []);
  const cash = useChapterState(store, s=>s.resources.cash);
  if (!audible || paused || blockingDevice) return null;
  if (atTalk) return <RiceVendorTalk store={store} locale={lang} gain={voiceGain}
    available={() => {
      if (inReach() && !blocked()) return true;
      // An interruption inside the proximity poll interval must also tear down
      // playback. The next approach replays the unfinished line, not its successor.
      setNear(false);
      return false;
    }} />;
  const money = (price:number) => price.toLocaleString(vi?'vi-VN':'en-US')+'₫';
  const button = (code:string,label:string,disabled=false) =>
    <button key={code} type="button" className="flex min-h-10 items-center gap-2 rounded-md px-2 text-left hover:bg-white/10 disabled:opacity-50"
      disabled={!!line || disabled} onClick={()=>choose(code)}>
      <kbd className="rounded border border-white/40 px-1.5 font-semibold text-amber-200">{code.replace(/Key|Digit/,'')}</kbd>{label}
    </button>;
  const captions: Record<RiceStatus, string> = vi ? {
    delivery:'Cơm sắp tới…', sip:'Đang uống trà đá', waiting:'Chị đang chuẩn bị món…', loading:'Đang dọn bàn…', unavailable:'Không tải được món hoặc tay Alex.',
    ready:'Ăn một muỗng', away:'Ngồi lại', grasp:'Cầm muỗng', lower:'Đưa muỗng xuống',
    scoop:'Xúc cơm', lift:'Đưa lên miệng', eat:'Ăn', chew:'Nhai', swallow:'Nuốt', return:'Hạ muỗng',
  } : {
    delivery:'Almost ready…', sip:'Drinking iced tea', waiting:'Preparing your meal…', loading:'Setting the table…', unavailable:'Could not load the meal or hand.',
    ready:'Take a bite', away:'Sit back down', grasp:'Picking up spoon', lower:'Reaching for rice',
    scoop:'Scooping', lift:'Lifting', eat:'Taking a bite', chew:'Chewing', swallow:'Swallowing', return:'Lowering spoon',
  };
  const plate = order && !order.paid;
  const showingMenu = line === menuLine && menu;
  const eating = order?.served && !['loading','ready','unavailable','away'].includes(status);
  const complete = order?.bites === mouthfuls.length;
  return <div data-touch className="absolute inset-0 z-30 pointer-events-none text-sm text-white">
    {line && <section role="status" className={'absolute left-1/2 w-[min(90%,34rem)] -translate-x-1/2 rounded-xl bg-black/85 p-3 text-center ' +
      (showingMenu ? 'bottom-[3%]' : 'bottom-[13%]')}>
      <strong className="text-amber-200">{line.includes('.alex.') ? 'Alex' : vi ? 'Chị bán cơm' : 'Rice vendor'}</strong>
      {fallback && <small className="ml-2 text-white/70">{vi ? 'Chỉ phụ đề' : 'Subtitles only'}</small>}
      <p className="mt-1 text-base leading-snug">{mission03V6Lines[line][lang]}</p>
    </section>}
    {(!line || showingMenu) && <section className={plate
      ? 'pointer-events-auto absolute bottom-[10%] left-[3%] max-w-[max(13rem,29vw)] rounded-xl border border-white/10 bg-black/75 px-3 py-2 shadow-lg'
      : 'pointer-events-auto absolute left-1/2 max-w-[94%] -translate-x-1/2 overflow-auto rounded-xl border border-white/10 bg-black/85 p-3 shadow-lg ' +
        (showingMenu ? 'bottom-[26%] max-h-[60%]' : 'bottom-[12%] max-h-[74%]')}>
      {!plate ? <>
        {menu && <div className="grid w-[min(87vw,29rem)] grid-cols-2 gap-2">
          {dishes.map((id,i) =>
            <button type="button" key={id} disabled={!!line || cash<riceMenu[id].price} onClick={()=>choose('Digit'+(i+1))}
              className={'overflow-hidden rounded-lg bg-white/10 pb-2 text-left enabled:hover:bg-white/20 '+(cash<riceMenu[id].price?'opacity-50':'')}>
              <img src={RICE_MODELS + id + '.webp'} alt="" className="mb-2 h-[min(16vh,7rem)] w-full object-contain" />
              <span className="block px-2"><kbd className="mr-2 text-amber-200">{i+1}</kbd>{riceMenu[id][lang]}</span>
              <strong className="block px-2 text-amber-100">{money(riceMenu[id].price)}</strong>
            </button>)}
        </div>}
        {!line && <div className="flex flex-wrap gap-x-3">
          {button('KeyE',menu ? vi?'Không mua':'No thanks' : vi?'Quán cơm · Xem thực đơn':'Rice stall · View menu')}
          {!menu && !declined && !order && button('KeyX',vi?'Không mua':'No thanks')}
        </div>}
      </> : <>
        <strong className="block px-2 text-amber-100">{riceMenu[order.dish][lang]}</strong>
        {!order.seat ? button('KeyE',vi?'Chọn chỗ này':'Choose this place') : <>
          {order.served && <div className="mx-2 my-2 flex gap-1" aria-label={order.bites + '/' + mouthfuls.length}>
            {mouthfuls.map(([part],i) => <i key={part} className={'h-1 grow rounded ' + (i<order.bites?'bg-white/20':'bg-amber-200')}/>)}
          </div>}
          {status === 'sip' && !order.served ? <p className="px-2 py-2">{captions.waiting}</p>
            : status === 'sip' ? button('KeyE', complete ? (vi ? 'Đã ăn xong' : 'Meal finished') : captions.ready, true)
            : status === 'away' || (status === 'ready' && !complete)
            ? button('KeyE', captions[status])
            : <p className="px-2 py-2" data-rice-status={status}>{complete && !eating ? vi?'Đã ăn xong':'Meal finished' : captions[status]}</p>}
          {status === 'unavailable' && button('KeyE',vi?'Tải lại':'Retry')}
          {(order.served || status === 'waiting' || status === 'sip') && <div data-rice-status={status === 'sip' ? status : undefined}>
            {button('KeyG', status === 'sip' ? captions.sip : vi?'Uống trà đá':'Drink iced tea', status !== 'ready' && status !== 'waiting')}
          </div>}
          {order.served && button('KeyB',(vi?'Thanh toán · ':'Pay · ')+money(riceMenu[order.dish].price),
            eating || cash<riceMenu[order.dish].price)}
        </>}
      </>}
    </section>}
  </div>;
}
