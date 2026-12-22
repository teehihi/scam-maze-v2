import { publicRiceHours, sampleRiceTrading } from '../../testbus/openworld/simulation/riceTrading';
import { simulatedClock } from '../../../game/narrative/resources';
import { STREET_ACTION, StreetActionPrompt } from "../../testbus/openworld/StreetHudElements";
import { chapter1Names } from "../../../game/narrative/chapter1/characterNames";
import { NarrativeSubtitle } from "../../../components/ui/NarrativeSubtitle";
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { ChapterStore } from '../../../game/narrative/store';
import { atRiceConversation } from '../../../game/narrative/chapter1/riceVendor';
import { RiceVendorTalk } from './RiceVendorTalk';
import { casualRiceReply, mouthfuls, sauceCapacity, riceTeaCapacity, riceMenu, type RiceDish } from '../../../game/narrative/chapter1/riceMeal';
import { mission03V6Lines, type Mission03V6LineId } from '../../../game/narrative/chapter1/mission03V6Lines';
import { lineVoiceClock } from '../device/lineVoice';
import { useV6Line } from './useV6Line';
import { useChapterState } from '../useChapterState';
import { disposeScene } from '../../testbus/openworld/simulation/scene-kit';
import { RICE_MODELS } from '../../testbus/openworld/simulation/riceDish';
import { mountRiceService, type RiceStatus, type RiceVoice } from '../../testbus/openworld/simulation/riceService';
import { riceTableware } from '../../testbus/openworld/simulation/riceTableware';
import { mountCaddyInteraction } from '../../testbus/openworld/simulation/riceCaddyInteraction';
import { caddyCleanup } from '../../testbus/openworld/simulation/riceCaddyCleanup';
import { setLunchTable } from '../../testbus/openworld/simulation/riceTable';
import { kitchenAt, mountRiceKitchen } from '../../testbus/openworld/world/riceKitchen';
import { fitsApprovedSidewalk } from '../../testbus/openworld/world/saigonNeighborhoodProps';
import { fitRouteProp, ROUTE_PROP_URL } from '../../testbus/openworld/world/saigonRouteProps';
import type { OpenWorldEngine } from '../../testbus/openworld/world/OpenWorldEngine';
import type { RoomStoryBridge } from './roomStoryBridge';

import { nearRiceCounter, riceCounterSite as site } from './riceCounterSite';

const callout = 'm03.s06.rice_vendor.01';
const invitation = 'm03.s06.rice_vendor.02';
const menuLine = 'm03.s06.rice_vendor.03';
const dishes = Object.keys(riceMenu) as RiceDish[];
const controlClass = 'flex min-h-9 items-center gap-2.5 rounded-md px-2 text-left enabled:hover:bg-lavender/10 focus-visible:outline focus-visible:outline-lavender disabled:opacity-50';

interface Props {
  store: ChapterStore;
  actionsHost?: HTMLElement | null;
  world: OpenWorldEngine;
  bridge: RoomStoryBridge;
  paused: boolean;
  vi: boolean;
  voiceGain: number;
  sfxGain: number;
}

function mountCounter(world: OpenWorldEngine, source: T.Group, canTouch:()=>boolean, gain:()=>number) {
  const qa=import.meta.env.DEV&&new URLSearchParams(location.search).has('caddyQA');
  const trace=(reason:string,details?:unknown)=>{
    if(qa)console.info('[S06 site]',reason,details);
  };
  if (!fitsApprovedSidewalk(site)) {trace('sidewalk rejected');return;}
  const root = fitRouteProp(source, site);
  if (!root){trace('model rejected');return;}
  setLunchTable(root, site);
  // Probe the actual tabletop instead of anchoring the dish to the highest condiment bottle.
  const point = new T.Vector3(site.x, 2, site.z);
  root.updateMatrixWorld(true);
  const top = new T.Raycaster(point, new T.Vector3(0,-1,0)).intersectObject(root)[0]?.point.y;
  if (!top || top < site.y+.6 || top > site.y+.8){trace('tabletop rejected',top);return;}
  const bounds = new T.Box3().setFromObject(root, true);
  const rect = { x0:bounds.min.x, x1:bounds.max.x, z0:bounds.min.z, z1:bounds.max.z };
  const intersects=[...world.street.solids,...(world.districts?.solids ?? [])].filter(s =>
    s.x1 > rect.x0 && s.x0 < rect.x1 && s.z1 > rect.z0 && s.z0 < rect.z1);
  if(intersects.length){trace('solid overlaps table',JSON.stringify({rect,intersects:intersects.slice(0,5)}));return;}
  trace('mounted',JSON.stringify(rect));
  const release = world.addStreetFixtureCollider(rect);
  const surface = new T.Group();
  surface.position.set(site.x, top + .001, site.z);
  root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;}});
  const dinnerProps=riceTableware(top-site.y);
  dinnerProps.position.set(site.x,site.y,site.z);
  world.outdoorRoot.add(root, surface, dinnerProps);
  let disposed=false;
  const propsLoader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  propsLoader.load(RICE_MODELS+'table-accessories.glb',({scene})=>{
    if(disposed){disposeScene(scene);return;}
    scene.position.y=top-site.y;
    scene.name='S06 · vật dụng bàn dựng bằng Blender';
    scene.traverse(node=>{
      if(!(node instanceof T.Mesh))return;
      node.receiveShadow=true;
      node.castShadow=!node.material.transparent;
      if(node.material.transparent){node.material.depthWrite=false;node.renderOrder=2;}
      if(node.material.map)node.material.map.anisotropy=4;
      if(node.material instanceof T.MeshStandardMaterial&&node.material.name.startsWith('PET wall')){
        const pet=node.material;
        pet.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
            float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
            diffuseColor.a=clamp(diffuseColor.a*.71+edge*.38,0.,.72);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.83,.86),edge*.26);`);
        };
        pet.customProgramCacheKey=()=> 'table-pet-edge';
      }
    });
    dinnerProps.add(scene);
  },undefined,error=>console.warn('S06 tabletop accessories unavailable:',error));
  const caddy = mountCaddyInteraction(world,dinnerProps,root,canTouch,gain);
  const kitchen = mountRiceKitchen(world, surface, site.y);
  const cleanup=caddyCleanup(surface);
  kitchen.enableLiving();
  const debug={state:()=>({
    cleanup:cleanup.stage,
    stage:!!world.scene?.environment,
    hour:world.atmosphere?.state.timeOfDay,rain:world.atmosphere?.state.rainIntensity,
    feet:world.feet.toArray(),
    staff:!!kitchenAt(surface)?.ambient
  }),
  weather:(kind:'clear'|'monsoon')=>{if(world.atmosphere?.setWeather){world.atmosphere.autoWeather=false;world.atmosphere.setWeather(kind,{immediate:true});}},
  away:(distance:number)=>world.feet.set(site.x+distance,site.y,site.z),
  light:(hour:number)=>{if(world.scene)world.scene.userData.s06LabHour=hour;world.atmosphere?.setTimeOfDay?.(hour);}};
  if(qa)Object.assign(window,{reviewRiceNative:debug});
  return { surface, kitchen, dinnerProps, caddy, cleanup, dispose() {
    disposed=true;
    if(qa&&Reflect.get(window,'reviewRiceNative')===debug)Reflect.deleteProperty(window,'reviewRiceNative');
    caddy?.dispose();
    kitchen.dispose();
    release();
    root.removeFromParent();
    surface.removeFromParent();
    disposeScene(root);
    dinnerProps.removeFromParent();
    disposeScene(dinnerProps);
  } };
}

export default function RiceCounter({ store, world, actionsHost, bridge, paused, vi, voiceGain, sfxGain }: Props) {
  const [siteView,setSiteView] = useState<ReturnType<typeof mountCounter>>();
  const lang = vi ? 'vi' : 'en';
  const [lines, setLines] = useState<readonly Mission03V6LineId[]>([]);
  const advertised = useRef(false), invited = useRef(false);
  const [earshot, setEarshot] = useState(false);
  const met = useChapterState(store, s => !!s.riceMeal?.metVendor);
  const [declined,setDeclined] = useState(false);
  const [menu,setMenu] = useState(false);
  const menuRef=useRef(menu); menuRef.current=menu;
  const [near,setNear] = useState(false);
  const [staffNearby,setStaffNearby] = useState(false);
  const [trading,setTrading] = useState(true);
  const isPaused = useRef(paused);
  isPaused.current = paused;
  const order = useChapterState(store,s=>s.riceMeal?.order);
  const awaitingTalk = useChapterState(store, s=>atRiceConversation(s.story));
  const waitingForViewing = useChapterState(store,s=>s.story?.phase === "waiting");
  const atTalk = awaitingTalk && (!order || order.paid);
  const blockingDevice = useChapterState(store,s=>!!s.call.current || s.phone.open ||
    s.story?.deposit?.phase === 'call');
  const driver = useRef<ReturnType<typeof mountRiceService> | null>(null);
  const [status, setStatus] = useState<RiceStatus>('loading');
  const clearingActive=useRef(false);
  const [attempt, retry] = useState(0);
  const blocked = () => isPaused.current || world.onBus || !!world.storyNpcs.getActiveDialogue() ||
    bridge.overlayOpen() || !!store.getState().conversation || !!store.getState().call.current || store.getState().phone.open ||
    store.getState().story?.deposit?.phase === 'call';
  const within = (metres:number) => world.feet.y < .7 && nearRiceCounter(world.feet,metres);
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
  const line = atTalk ? undefined : order?.cue ?? lines[0];
  const local = useRef<{ line?: string; lang: "vi" | "en"; sfxGain: number }>({ line, lang, sfxGain });
  local.current = { line, lang, sfxGain };
  const audible = near || (earshot && advertising);
  const fallback = useV6Line(audible && !blockingDevice ? line : undefined, lang, voiceGain, paused,
    heard => {
      if (order?.cue === heard) {
        if (!inReach() || blocked()) {
          // Returning to the table restarts only the unfinished line.
          setNear(false);
          return;
        }
        store.dispatch({ type: 'RICE_MEAL', step: 'heard', id: order.id, line: heard });
      } else setLines(queue => queue[0] === heard ? queue.slice(1) : queue);
    });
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
      if (!unmounted) current = mountCounter(world,scene,()=>!isPaused.current&&within(4.1)&&!blocked(),()=>local.current.sfxGain);
      if (current) setSiteView(current);
      else disposeScene(scene);
    }, undefined, () => console.warn('Rice counter unavailable: lunch table did not load.'));
    return () => { unmounted=true; current?.dispose(); };
  }, [world]);

  useEffect(() => {
    if (!siteView) return;
    const refresh = () => {
      if (isPaused.current) return;
      siteView.dinnerProps.visible=within(16);
      if(within(4.1))siteView.caddy?.prime();
      const state=store.getState();
      const story=state.story?.phase==='waiting'||atRiceConversation(state.story);
      const catering=!!state.riceMeal?.order&&(!state.riceMeal.order.paid||!!state.riceMeal.order.clearing);
      const hour=world.atmosphere?.state.timeOfDay??17;
      const open=publicRiceHours(hour)||story||catering;
      setTrading(open);
      const working=sampleRiceTrading(hour).phase!=='closed'||story||catering;
      setStaffNearby(previous => working&&within(previous ? 16 : 14));
      const clear = open && within(4.3) && !blocked();
      const busy = siteView.cleanup.active || !catering && !story && siteView.kitchen.merchantBusy();
      const available = clear && inReach() && !busy;
      setEarshot(clear && !busy);
      setNear(available);
      if (!available) {
        setMenu(false);
        setDeclined(false);
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 150);
    let raf = 0;
    const speak = (now:number) => {
      const { line, time, lang } = speaker();
      const current=store.getState(), order=current.riceMeal?.order;
      const waiting=current.story?.phase==='waiting'||atRiceConversation(current.story);
      const serving=!!order?.seat&&(!order.paid||clearingActive.current);
      const reserve=clearingActive.current||!!line||menuRef.current||!!order&&!order.paid||waiting&&inReach();
      const pausedNow=isPaused.current||document.hidden;
      const cleaning=siteView.cleanup.tick(now,siteView.caddy?.solver,
        !serving&&!reserve&&!line&&within(11.5),pausedNow||!within(13));
      siteView.kitchen.work(simulatedClock(current.resources.timeMinutes).isoWeekday,reserve||cleaning,serving||cleaning,pausedNow);
      siteView.kitchen.setSpeech(line, time, lang, isPaused.current || document.hidden ? 0 : local.current.sfxGain);
      raf = requestAnimationFrame(speak);
    };
    raf = requestAnimationFrame(speak);
    return () => { window.clearInterval(timer); cancelAnimationFrame(raf); };
  }, [world, siteView, bridge, store]);

  // One streamed actor for routine and service. The seated order takes over
  // the existing binding without disposing the model or restarting its face.
  useEffect(() => {
    if (!siteView || !staffNearby) return;
    const scope = new AbortController();
    let active: {dispose(): void} | null = null;
    const table = new T.Group();
    table.position.x = .110;
    table.rotation.y = Math.PI / 2;
    void import("../../testbus/openworld/simulation/hanhVendor").then(async ({loadHanhVendor}) => {
      if (scope.signal.aborted) return;
      const ready = await loadHanhVendor({surface:siteView.surface,table,dish:'egg'},scope.signal);
      if (scope.signal.aborted) ready?.dispose();
      else active = ready;
    }).catch(error => {
      if (!scope.signal.aborted) console.warn('Could not place the rice merchant at her stall',error);
    });
    return () => { scope.abort(); active?.dispose(); };
  }, [siteView, staffNearby]);

  // Do not rebuild visual state on every accepted bite; the driver owns the current animation.
  useEffect(() => {
    const current = store.getState().riceMeal?.order;
    if (!siteView || !current?.seat || (current.paid&&!current.clearing)) return;
    const session = mountRiceService({
      surface: siteView.surface, world, store, order: current,
      paused: () => isPaused.current, blocked, inReach, speaker, sfx: () => local.current.sfxGain,
      onStatus: setStatus,
      canClear: () => within(13) && !siteView.cleanup.active && !siteView.kitchen.merchantBusy(),
      onClearing: active => { clearingActive.current=active; },
      onPlace: () => {
        // Older saved orders did not carry a durable serving cue.
        if (current.cue === undefined) setLines(['m03.s06.rice_vendor.06', 'm03.s06.rice_vendor.07']);
      },
    });
    driver.current = session;
    return () => {
      driver.current = null;
      session.dispose();
    };
  }, [siteView, world, store, bridge, order?.id, order?.seat, order?.cleared, attempt]);

  const choose = (code: string) => {
    if (line || !near || !inReach() || blocked()) return;
    const current = store.getState().riceMeal?.order;
    if (current?.clearing) return;
    if (!current || current.paid) {
      if (code === 'KeyE' || (code === 'KeyX' && !declined && !menu && !current)) {
        if (!store.getState().riceMeal && !store.dispatch({ type:'RICE_MEAL',step:'greet' }).accepted) return;
        const skip = menu || code === 'KeyX';
        setDeclined(skip);
        // The recorded refusal mentions waiting for someone; don't play it on a free visit.
        setLines(skip ? (waitingForViewing ? ['m03.s06.alex.06','m03.s06.rice_vendor.08'] : []) : [menuLine]);
        setMenu(!skip);
      } else if (menu) {
        const dish = dishes.find((_,i)=>code === 'Digit'+(i+1));
        if (dish && store.dispatch({type:'RICE_MEAL',step:'order',dish,id:(current?.id ?? 0)+1,dialogue:true,prepay:true,...(!waitingForViewing ? { casual:true } : {})}).accepted) {
          setMenu(false);
        }
      }
    } else if (code === 'KeyE' && !current.seat) {
      store.dispatch({type:'RICE_MEAL',step:'sit',seat:world.feet.x >= site.x ? 1 : 2,id:current.id});
    } else if (code === 'KeyE' && status === 'unavailable') retry(n=>n+1);
    else if (code === 'KeyE' && (current.served || status === 'away')) driver.current?.pressEat();
    else if (code === 'KeyH' && current.served) driver.current?.holdSauce();
    else if (code === 'KeyG' && current.seat) driver.current?.pressTea();
    else if (code === 'KeyF' && current.served && driver.current?.finish()) setLines([]);
  };
  // Keep this listener stable even if a capture-phase HUD updates on keydown.
  // Re-registering during event propagation can consume the physical E press.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (atTalk || !near || blockingDevice || blocked() || !inReach() ||
        event.altKey || event.metaKey || event.ctrlKey ||
        !(event.code === 'KeyE' ||
          (event.code === 'KeyX' && waitingForViewing && !menu && !declined && !order) ||
          (event.code === 'KeyF' && order?.served && !order.paid && (status === 'ready' || status === 'away')) ||
          (event.code === 'KeyH' && order?.served && !order.paid) ||
          (event.code === 'KeyG' && order?.seat && !order.paid) ||
          (menu && /^Digit[1-4]$/.test(event.code)))) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    if (!event.repeat) choose(event.code);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    const release = () => driver.current?.releaseSauce();
    const up = (event: KeyboardEvent) => { if (event.code==='KeyH') release(); };
    window.addEventListener('keydown',listen,true);
    window.addEventListener('keyup',up,true);
    window.addEventListener('blur',release);
    document.addEventListener('visibilitychange',release);
    return () => {
      window.removeEventListener('keydown',listen,true);
      window.removeEventListener('keyup',up,true);
      window.removeEventListener('blur',release);
      document.removeEventListener('visibilitychange',release);
    };
  }, []);
  const cash = useChapterState(store, s=>s.resources.cash);
  if (!trading || !audible || paused || blockingDevice || order?.clearing) return null;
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
    <button key={code} type="button" className={controlClass}
      disabled={!!line || disabled} onClick={()=>choose(code)}>
      <kbd aria-hidden="true" className={STREET_ACTION.keycap}>{code.replace(/Key|Digit/,'')}</kbd><span>{label}</span>
    </button>;
  const plate = order && !order.paid;
  const showingMenu = line === menuLine && menu;
  const complete = order?.bites === mouthfuls.length;
  const teaAvailable = (order?.teaSips??0)<riceTeaCapacity;
  const sauceAvailable = !complete && (order?.sauceMl??0)<sauceCapacity;
  const contextControl=(code:string,label:string)=><button type="button" key={code}
    className="rice-context-action" onClick={()=>choose(code)}>
    <kbd aria-hidden="true">{code.replace(/Key|Digit/,'')}</kbd><span>{label}</span>
  </button>;
  if (plate&&!line) {
    const actions = (
      <section data-touch className="rice-context-stack" aria-label={vi?'Tương tác bữa ăn':'Dining actions'}>
        {!order.seat&&contextControl('KeyE',vi?'Chọn chỗ này':'Choose this place')}
        {order.seat&&!order.served&&status==='waiting'&&teaAvailable&&contextControl('KeyG',vi?'Uống trà đá':'Drink iced tea')}
        {order.served&&status==='ready'&&<>
          {!complete&&contextControl('KeyE',vi?'Ăn':'Eat')}
          {teaAvailable&&contextControl('KeyG',vi?'Uống trà đá':'Drink iced tea')}
        </>}
        {order.served&&((status==='ready'&&sauceAvailable)||status==='pour')&&<button key="pour-sauce" type="button" className="rice-context-action touch-none select-none" data-held={status==='pour'}
            aria-label={vi?'Giữ H để rưới nước mắm':'Hold H to pour fish sauce'}
            onPointerDown={e=>{
              if(status!=='ready'||e.button!==0||!e.isPrimary)return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              choose('KeyH');
            }}
            onPointerUp={()=>driver.current?.releaseSauce()}
            onPointerCancel={()=>driver.current?.releaseSauce()}
            onLostPointerCapture={()=>driver.current?.releaseSauce()}
            onContextMenu={e=>e.preventDefault()}>
            <kbd aria-hidden="true">H</kbd><span>{vi?'Rưới nước mắm':'Pour fish sauce'}</span>
          </button>}
        {order.served&&status==='ready'&&contextControl('KeyF',vi?'Ăn xong':'Finish meal')}
        {order.served&&status==='away'&&<>{contextControl('KeyE',vi?'Ngồi lại':'Sit down')}{contextControl('KeyF',vi?'Ăn xong':'Finish meal')}</>}
        {status==='unavailable'&&contextControl('KeyE',vi?'Tải lại':'Retry')}
      </section>
    );
    // The isolated meal scene has no chapter HUD to host the controls.
    return actionsHost ? createPortal(actions, actionsHost) : (
      <div className="absolute inset-0 z-30 pointer-events-none">{actions}</div>
    );
  }
  if (!line && !menu && !plate && !waitingForViewing) return (
    <div data-touch className="pointer-events-none absolute inset-0 z-30">
      <StreetActionPrompt prompt={vi ? '[E] Xem thực đơn · Quán cơm' : '[E] View menu · Rice stall'}
        onActivate={() => choose('KeyE')} />
    </div>
  );
  return <div data-touch className="absolute inset-0 z-30 pointer-events-none text-sm text-[#f3efe4]">
    {line && <div className={'absolute inset-x-0 px-5 ' + (showingMenu ? 'bottom-[3%]' : 'bottom-[13%]')}>
      <NarrativeSubtitle speaker={line.includes('.alex.') ? 'Alex' : chapter1Names.riceVendor[lang]}
        fallback={fallback ? (vi ? 'Chỉ phụ đề' : 'Subtitles only') : undefined}>
        {line === casualRiceReply.id ? casualRiceReply[lang] : mission03V6Lines[line][lang]}
      </NarrativeSubtitle>
    </div>}
    {(!line || showingMenu) && <section className={`${STREET_ACTION.panel} ${STREET_ACTION.label} pointer-events-auto absolute left-1/2 max-w-[94%] -translate-x-1/2 overflow-auto p-3 ` +
        (showingMenu ? 'bottom-[26%] max-h-[60%]' : 'bottom-[12%] max-h-[74%]')}>
        {menu && <div className="grid w-[min(87vw,29rem)] grid-cols-2 gap-2">
          {dishes.map((id,i) =>
            <button type="button" key={id} disabled={!!line || cash<riceMenu[id].price} onClick={()=>choose('Digit'+(i+1))}
              className={'overflow-hidden rounded-lg bg-white/10 pb-2 text-left enabled:hover:bg-white/20 '+(cash<riceMenu[id].price?'opacity-50':'')}>
              <img src={RICE_MODELS + id + '.webp'} alt="" className="mb-2 h-[min(16vh,7rem)] w-full object-contain" />
              <span className="block px-2"><kbd aria-hidden="true" className={`mr-2 ${STREET_ACTION.keycap}`}>{i+1}</kbd>{riceMenu[id][lang]}</span>
              <strong className="block px-2 text-lilac">{money(riceMenu[id].price)}</strong>
            </button>)}
        </div>}
        {!line && <div className="flex flex-wrap gap-x-3">
          {button('KeyE',menu ? vi?'Không mua':'No thanks' : vi?'Quán cơm · Xem thực đơn':'Rice stall · View menu')}
          {!menu && !declined && !order && button('KeyX',vi?'Không mua':'No thanks')}
        </div>}
    </section>}
  </div>;
}
