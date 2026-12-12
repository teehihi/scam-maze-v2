import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { ChapterStore } from '../../../game/narrative/store';
import { atRiceConversation } from '../../../game/narrative/chapter1/riceVendor';
import { RiceVendorTalk } from './RiceVendorTalk';
import { mouthfuls, riceMenu, type RiceDish } from '../../../game/narrative/chapter1/riceMeal';
import { mission03V6Lines, type Mission03V6LineId } from '../../../game/narrative/chapter1/mission03V6Lines';
import { mission02VoiceUrl, mission03VoiceSeconds } from '../voice/mission02Voice';
import { useChapterState } from '../useChapterState';
import { disposeScene } from '../../testbus/openworld/simulation/scene-kit';
import { makeRiceDish, makeRiceSpoon } from '../../testbus/openworld/simulation/riceDish';
import { createRiceRestaurant } from '../../testbus/openworld/simulation/riceRestaurant';
import { fitsApprovedSidewalk } from '../../testbus/openworld/world/saigonNeighborhoodProps';
import { fitRouteProp, ROUTE_PROP_URL } from '../../testbus/openworld/world/saigonRouteProps';
import type { OpenWorldEngine } from '../../testbus/openworld/world/OpenWorldEngine';
import type { RoomStoryBridge } from './roomStoryBridge';

const site = { id: 'mission03-rice-counter', kind: 'lunch-table', x:-18.61, y:.182, z:-132.5,
  yaw:Math.PI/2, maxScale:.92, maxWidth:1.44, maxDepth:1.74, maxHeight:1.01 } as const;
const dishes = Object.keys(riceMenu) as RiceDish[];

interface Props {
  store: ChapterStore;
  world: OpenWorldEngine;
  bridge: RoomStoryBridge;
  paused: boolean;
  vi: boolean;
  voiceGain: number;
}

function mountCounter(world: OpenWorldEngine, source: T.Group) {
  if (!fitsApprovedSidewalk(site)) return;
  const root = fitRouteProp(source, site);
  if (!root) return;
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
  return { surface, dispose() {
    release();
    root.removeFromParent();
    surface.removeFromParent();
    disposeScene(root);
  } };
}

export default function RiceCounter({ store, world, bridge, paused, vi, voiceGain }: Props) {
  const [siteView,setSiteView] = useState<ReturnType<typeof mountCounter>>();
  const lang = vi ? 'vi' : 'en';
  const [lines, setLines] = useState<readonly Mission03V6LineId[]>([]);
  const invited = useRef(false);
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
  const driver = useRef<ReturnType<typeof createRiceRestaurant> | null>(null);
  const blocked = () => isPaused.current || world.onBus || !!world.storyNpcs.getActiveDialogue() ||
    bridge.overlayOpen() || !!store.getState().conversation || !!store.getState().call.current || store.getState().phone.open ||
    store.getState().story?.deposit?.phase === 'call';
  const inReach = () => Math.hypot(world.feet.x-site.x,world.feet.z-site.z) < 1.64 && world.feet.y < .7;

  useEffect(() => {
    if (atTalk) {
      invited.current = true;
      setMenu(false);
    }
    if (atTalk || !near || blockingDevice || paused) {
      setLines(previous => previous.length ? [] : previous);
      return;
    }
    if (!invited.current && !order) {
      invited.current = true;
      setLines(['m03.s06.rice_vendor.02']);
    }
  }, [near, blockingDevice, paused, order, atTalk]);

  // One local clip at a time. A phone interruption always wins; no synthetic fallback or
  // repeated ambient invitations when the buyer returns from the phone.
  const line = atTalk ? undefined : lines[0];
  const settlingOrder = useRef(false);
  settlingOrder.current = !!order && !order.served && !!line;
  useEffect(() => {
    if (!line || !near || blockingDevice || paused) return;
    const url = mission02VoiceUrl(line,lang);
    const duration = mission03VoiceSeconds(line,lang) ?? 3;
    const audio = url && voiceGain > 0 ? new Audio(url) : null;
    let done = false;
    const advance = () => {
      if (done) return;
      done = true;
      setLines(previous => previous[0] === line ? previous.slice(1) : previous);
    };
    const timer = window.setTimeout(advance, (duration + (audio ? 2 : .2))*1000);
    if (audio) {
      audio.volume = Math.min(1,voiceGain);
      audio.onended = advance;
      void audio.play().catch(()=>{ /* caption remains visible */ });
    }
    return () => {
      window.clearTimeout(timer);
      done = true;
      if (audio) { audio.onended = null; audio.pause(); }
    };
  }, [line,lang,near,blockingDevice,paused,voiceGain]);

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
      const available = inReach() && !blocked();
      setNear(available);
      if (!available) setMenu(false);
    };
    refresh();
    const timer = window.setInterval(refresh, 150);
    return () => window.clearInterval(timer);
  }, [world, siteView, bridge, store]);

  // Do not rebuild visual state on every accepted bite; the driver owns the current animation.
  useEffect(() => {
    const current = store.getState().riceMeal?.order;
    if (!siteView || !current?.seat || current.paid) return;
    const {surface} = siteView;
    const table = new T.Group(), handoff = new T.Group();
    const side = current.seat === 1 ? 1 : -1;
    table.position.set(.14*side,0,0);
    handoff.position.set(-.14*side,0,0);
    surface.add(table,handoff);
    const {plate,portions} = makeRiceDish(current.dish);
    const {spoon,animate} = makeRiceSpoon();
    table.add(spoon);
    const mouth = new T.Vector3();
    const service = createRiceRestaurant(store, {
      table, handoff, plate, portions,
      animateUtensil(frame) {
        world.camera.getWorldPosition(mouth);
        mouth.y -= .115;
        table.worldToLocal(mouth);
        animate(frame,mouth);
      },
    });
    driver.current = service;
    let elapsed = 0, prior = performance.now(), raf = 0;
    let served = current.served;
    const tick = (now: number) => {
      const dt = Math.min(.08, (now - prior)/1000);
      prior = now;
      if (!isPaused.current && !document.hidden) {
        if (!served && settlingOrder.current) {
          plate.visible = false;
        } else if (!served) {
          plate.visible = true;
          // Provisional tabletop handoff until the authored vendor wrist socket is available.
          // The same plate slides along the measured top; no plate swap at release.
          elapsed += dt;
          const t = T.MathUtils.smoothstep(elapsed, 2.4, 3.6);
          handoff.position.x = .14 * side * (2*t-1);
          if (t === 1) {
            served = service.place();
            if (served && inReach() && !blocked()) setLines(queue => [...queue,'m03.s06.rice_vendor.06','m03.s06.rice_vendor.07']);
          }
        } else service.update(dt, !inReach() || blocked());
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      driver.current = null;
      table.removeFromParent(); handoff.removeFromParent();
      disposeScene(table); disposeScene(handoff);
    };
  }, [siteView, world, store, bridge, order?.id, order?.seat, order?.paid]);

  const choose = (code: string) => {
    if (!near || !inReach() || blocked()) return;
    const current = store.getState().riceMeal?.order;
    if (!current || current.paid) {
      if (code === 'KeyE') {
        if (!store.getState().riceMeal) store.dispatch({ type:'RICE_MEAL',step:'greet' });
        setLines(menu ? ['m03.s06.alex.06','m03.s06.rice_vendor.08'] : ['m03.s06.rice_vendor.03']);
        setMenu(!menu);
      } else if (menu) {
        const dish = dishes.find((_,i)=>code === 'Digit'+(i+1));
        if (dish && store.dispatch({type:'RICE_MEAL',step:'order',dish,id:(current?.id ?? 0)+1}).accepted) {
          setLines([riceMenu[dish].line,'m03.s06.rice_vendor.04','m03.s06.alex.05','m03.s06.rice_vendor.05']);
          setMenu(false);
        }
      }
    } else if (code === 'KeyE' && !current.seat) {
      store.dispatch({type:'RICE_MEAL',step:'sit',seat:world.feet.x >= site.x ? 1 : 2,id:current.id});
    } else if (code === 'KeyE' && current.served) driver.current?.pressEat();
    else if (code === 'KeyB' && current.served && driver.current?.pay()) setLines([]);
  };
  useEffect(() => {
    if (atTalk || !near || blockingDevice) return;
    const onKey = (event: KeyboardEvent) => {
      if (blocked() || !inReach() || event.altKey || event.metaKey || event.ctrlKey ||
          !(event.code === 'KeyE' || (event.code === 'KeyB' && order?.served && !order.paid) ||
            (menu && /^Digit[1-4]$/.test(event.code)))) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      if (!event.repeat) choose(event.code);
    };
    window.addEventListener('keydown',onKey,true);
    return () => window.removeEventListener('keydown',onKey,true);
  });
  const cash = useChapterState(store, s=>s.resources.cash);
  if (!near || paused || blockingDevice) return null;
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
    <button key={code} type="button" className="block p-1 text-left disabled:opacity-50" disabled={disabled}
      onClick={()=>choose(code)}>[{code.replace(/Key|Digit/,'')}] {label}</button>;
  return <div className="absolute bottom-[20%] left-1/2 z-30 -translate-x-1/2 rounded-xl bg-black/80 px-4 py-2 text-sm text-white">
    {line && <p className="max-w-sm pb-2 text-amber-100">{mission03V6Lines[line][lang]}</p>}
    {(!order || order.paid) ? <>
      {button('KeyE',menu ? vi?'Không mua':'No thanks' : vi?'Quán cơm · Xem thực đơn':'Rice stall · View menu')}
      {menu && dishes.map((id,i)=>button('Digit'+(i+1),riceMenu[id][lang]+' · '+money(riceMenu[id].price),cash<riceMenu[id].price))}
    </> : <>
      <strong>{riceMenu[order.dish][lang]}</strong>
      {!order.seat ? button('KeyE',vi?'Chọn chỗ này':'Choose this place')
        : !order.served ? <p>{vi?'Đang chuẩn bị món…':'Preparing your meal…'}</p>
        : <>
          {order.bites < mouthfuls.length && button('KeyE',vi?'Ăn một muỗng':'Take a bite')}
          {button('KeyB',(vi?'Thanh toán · ':'Pay · ')+money(riceMenu[order.dish].price),cash<riceMenu[order.dish].price)}
        </>}
    </>}
  </div>;
}
