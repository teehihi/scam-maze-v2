import { RealisticRainSystem } from '../../testbus/openworld/world/RealisticRainSystem';
import type { VendorCanopyRainCover } from '../../testbus/openworld/world/binhTayRainShelter';
import { riceCounterSite } from "../room/riceCounterSite";
// Isolated development host. This is the shipped React dining interaction, not
// camera playback or a parallel simulated dinner. No production slot is opened.
import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import '../../../styles/index.css';
import { createChapterStore, type ChapterStore } from '../../../game/narrative/store';
import { createInitialState } from '../../../game/narrative/reducer';
import { encodeProgress, restoreProgress } from '../../../game/saves/chapterProgress';
import { riceMenu, mouthfuls, type RiceDish } from '../../../game/narrative/chapter1/riceMeal';
import type { OpenWorldEngine, TableView } from '../../testbus/openworld/world/OpenWorldEngine';
import { originalQ10Apron } from '../../testbus/openworld/simulation/q10-materials';
import { disposeScene } from '../../testbus/openworld/simulation/scene-kit';
import RiceCounter from '../room/RiceCounter';
import type { RoomStoryBridge } from '../room/roomStoryBridge';

const key = 'scammaze-v2:dev:isolated-meal';
const params = new URLSearchParams(location.search);
const approach = params.get('start') === 'approach';
const tradingReview=params.has('trade');
const seat = params.get('seat') === '2' ? 2 : 1;
const vi = params.get('lang') !== 'en';
const selected = params.get('dish') ?? 'pork';
const dish = Object.hasOwn(riceMenu, selected) ? selected as RiceDish : 'pork';
const seed = Math.max(0, Math.min(mouthfuls.length, Number(params.get('bites')) || 0));
const bridge = { overlayOpen: () => false } as RoomStoryBridge;
function start() {
  const store = createChapterStore(createInitialState());
  store.dispatch({ type: 'START_CHAPTER' });
  if (!tradingReview && !approach && params.get('start') !== 'order' && !params.has('caddyOnly')) {
    store.dispatch({ type: 'RICE_MEAL', step: 'order', id: 1, dish });
    store.dispatch({ type: 'RICE_MEAL', step: 'sit', id: 1, seat });
    if (params.get('start') !== 'serve') {
      store.dispatch({ type: 'RICE_MEAL', step: 'serve', id: 1 });
      for (let bite = 1; bite <= seed; bite++) store.dispatch({ type: 'RICE_MEAL', step: 'bite', id: 1, bite });
    }
  }
  return store;
}

function tableHost(canvas: HTMLCanvasElement, output: HTMLElement, walking: () => boolean) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: !params.has("lite"), alpha: false });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = !params.has("lite")||params.has("shade");
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  scene.background = new T.Color(0x44454a);
  const env = params.has("lite")?undefined:new RoomEnvironment();
  const generator = env?new T.PMREMGenerator(renderer):undefined;
  const studio = generator&&env?generator.fromScene(env,.032):undefined;
  scene.environment = studio?.texture??null;
  scene.environmentIntensity = .36;
  env?.dispose();
  generator?.dispose();
  const { y: ground, x, z } = riceCounterSite;
  const keylight = new T.DirectionalLight(0xffebd7, 1.85);
  keylight.position.set(x - 1.5, 5.5, z - 1.3);
  keylight.target.position.set(x, ground, z);
  keylight.castShadow = true;
  keylight.shadow.mapSize.set(512, 512);
  Object.assign(keylight.shadow.camera, { near: .1, far: 9, left: -2, right: 2, top: 2, bottom: -2 });
  keylight.shadow.camera.updateProjectionMatrix();
  keylight.shadow.normalBias = .002;
  keylight.shadow.bias = -.0002;
  const apron = originalQ10Apron();
  apron.map?.repeat.set(9.9, 9.9);
  const floor = new T.Mesh(new T.PlaneGeometry(15, 15), apron);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(x, ground, z);
  floor.receiveShadow = true;
  const outdoorRoot = new T.Group();
  scene.add(floor, outdoorRoot, keylight, keylight.target, new T.HemisphereLight(0xd2e8ff, 0xffcfab, 1.1));
  const camera = new T.PerspectiveCamera(59, 1, .025, 25);
  camera.rotation.order = 'YXZ';
  const resize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  };
  resize();
  window.addEventListener('resize', resize);
  const keys = new Set<string>();
  const side = seat === 1 ? 1 : -1;
  const startX = x + side * 2.85;
  const nearX = x + side * 1.17;
  let approachStart: number | undefined;
  const down = (e: KeyboardEvent) => keys.add(e.code);
  const up = (e: KeyboardEvent) => keys.delete(e.code);
  window.addEventListener('keydown', down, true);
  window.addEventListener('keyup', up, true);
  type ViewSource = (keys: ReadonlySet<string>) => TableView | null;
  let seated: ViewSource | undefined;
  const rain=tradingReview?new RealisticRainSystem(scene,params.has("lite"),true):undefined;
  const climate={timeOfDay:17,rainIntensity:0,windStrength:.32,nightFactor:0};
  let view='street';
  let detail='';
  if(params.has('photo'))Object.assign(window,{reviewRiceDetails(next:string){detail=next;}});

  if(tradingReview)Object.assign(window,{reviewRiceShift(minute:number,nextView:string,wet=false){
    climate.timeOfDay=minute/60;
    climate.rainIntensity=wet?.66:0;
    climate.windStrength=wet?.79:.32;
    climate.nightFactor=minute>1200?.52:0;
    view=nextView;
  }});
  const world = {
    outdoorRoot, renderer, scene, camera, atmosphere: { state: climate,setRiceRainCover:(cover?:VendorCanopyRainCover)=>rain?.setRiceRainCover(cover) }, street: { solids: [] }, storyNpcs: { getActiveDialogue: () => null },
    feet: new T.Vector3(tradingReview ? x+4.7 : approach ? startX : nearX, ground, z + .14),
    addStreetFixtureCollider: () => () => {},
    attachTableView(read: ViewSource) {
      seated = read;
      return () => { if (seated === read) seated = undefined; };
    },
  } as unknown as OpenWorldEngine;
  let prior = 0;
  const timings: number[] = [];
  renderer.setAnimationLoop(now => {
    if (approach) {
      if (!walking()) approachStart = undefined;
      else approachStart ??= now;
      const progress = approachStart === undefined ? 0 : T.MathUtils.smoothstep(now-approachStart,0,1600);
      world.feet.x = T.MathUtils.lerp(startX, nearX, progress);
    }
    const look = seated?.(keys);
    if (look) {
      camera.position.copy(look.eye);
      camera.rotation.set(look.pitch, look.yaw, 0);
    } else {
      camera.position.copy(world.feet);
      camera.position.y += 1.61;
      camera.lookAt(x, ground + .86, z + 1.22);
    }
    if(detail==='caddy'){
      camera.position.set(x+.45,ground+.96,z-.47);
      camera.lookAt(x+.168,ground+.835,z-.312);
    }else if(detail==='bottles'){
      camera.position.set(x+.23,ground+.99,z-.62);
      camera.lookAt(x-.103,ground+.791,z-.302);
    }else if(detail==='tea'){
      camera.position.set(x+.22,ground+.93,z+.038);
      camera.lookAt(x-.101,ground+.784,z-.107);
    }else if(detail.startsWith('orbit:')){
      const yaw=Number(detail.slice(6));
      if(Number.isFinite(yaw)){
        const lookX=x+.018,lookZ=z-.266;
        camera.position.set(lookX+Math.cos(yaw)*.53,ground+.99,lookZ+Math.sin(yaw)*.53);
        camera.lookAt(lookX,ground+.817,lookZ);
      }
    }else if(detail==='spill'){
      camera.position.set(x+1.13,ground+1.22,z-.82);
      camera.lookAt(x+.24,ground+.47,z-.34);
    }else if(detail==='caddySide'){
      camera.position.set(x+.62,ground+1.03,z-.06);
      camera.lookAt(x+.168,ground+.84,z-.312);
    }else if(detail==='cleanup'){
      camera.position.set(x+2.48,ground+1.48,z+.22);
      camera.lookAt(x+.12,ground+.89,z+1.02);
    }
    if(tradingReview){
      if(view==='grill'){
        camera.position.set(x+1.63,ground+1.51,z+3.86);
        camera.lookAt(x+.62,ground+.98,z+2.83);
      }else if(view==='cook'){
        camera.position.set(x-1.17,ground+1.46,z+4.38);
        camera.lookAt(x+.31,ground+1.12,z+2.81);
      }else if(view==='closing'){
        camera.position.set(x+2.45,ground+1.78,z-.72);
        camera.lookAt(x+.31,ground+1.12,z+1.64);
      }else if(view==='close-pole'){
        camera.position.set(x-1.64,ground+1.70,z+.19);
        camera.lookAt(x+.23,ground+1.12,z+1.79);
      }else if(view==='wide'){
        camera.position.set(x+4.67,ground+1.78,z+.28);
        camera.lookAt(x+.07,ground+1.24,z+1.59);
      }
      keylight.intensity=climate.rainIntensity?.76:climate.nightFactor?1.05:1.85;
      rain?.update(now/1000,camera.position,climate.rainIntensity,climate.windStrength,climate.nightFactor,0);
    }
    renderer.render(scene, camera);
    if (prior) timings.push(now - prior);
    prior = now;
    if (timings.length >= 30) {
      const fps = timings.length * 1000 / timings.reduce((a,b) => a+b, 0);
      output.textContent = fps.toFixed(1) + ' FPS · p95 ' + timings.sort((a,b)=>a-b)[28].toFixed(1) + ' ms';
      if(tradingReview)output.dataset.render=JSON.stringify(renderer.info.render);
      timings.length = 0;
    }
  });
  return { world, dispose() {
    renderer.setAnimationLoop(null);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', down, true);
    window.removeEventListener('keyup', up, true);
    outdoorRoot.removeFromParent(); // RiceCounter owns its GLBs.
    disposeScene(scene);
    keylight.shadow.dispose();
    studio?.dispose();
    renderer.dispose();
  } };
}

function RiceScene() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stats = useRef<HTMLElement>(null);
  const walking = useRef(false);
  const [world, setWorld] = useState<OpenWorldEngine>();
  const [store, setStore] = useState<ChapterStore | null>(start);
  const [saved, setSaved] = useState(() => !!sessionStorage.getItem(key));
  const [note, setNote] = useState('');
  const [keyName, setKey] = useState('');
  const [serial, next] = useState(0);
  const [performance, showStats] = useState(params.has('fps'));
  if(params.has('photo'))Object.assign(window,{reviewRiceOrder:()=>{
    const s=store?.getState();
    return {order:s?.riceMeal?.order,cash:s?.resources.cash,ledger:s?.device.ledger};
  }});
  useEffect(() => {
    const host = tableHost(canvas.current!, stats.current!, () => walking.current);
    setWorld(host.world);
    let timer = 0;
    function down(e: KeyboardEvent) {
      if (e.repeat || !['KeyE','KeyF','KeyG','KeyH','KeyX','Digit1','Digit2','Digit3','Digit4'].includes(e.code)) return;
      queueMicrotask(()=>setKey(e.code.replace(/Key|Digit/,'')));
      clearTimeout(timer);
      timer = window.setTimeout(()=>setKey(''), 410);
    }
    window.addEventListener('keydown', down, true);
    return () => {
      window.removeEventListener('keydown', down, true);
      clearTimeout(timer);
      host.dispose();
    };
  }, []);
  function show(nextStore: ChapterStore | null, message: string) {
    walking.current = !!message;
    setStore(nextStore);
    next(n=>n+1);
    setNote(message);
  }
  function save() {
    if (!store) return;
    const progress = encodeProgress(store.getState(), null, 'start');
    if (!progress) return;
    sessionStorage.setItem(key, JSON.stringify(progress));
    setSaved(true);
    setNote((vi?'Đã lưu · ':'Saved · ') + (store.getState().riceMeal?.order?.bites ?? 0) + '/6');
  }
  function resume() {
    try {
      const restored = restoreProgress(JSON.parse(sessionStorage.getItem(key)!));
      if (!restored.ok) return setNote(restored.reason);
      show(createChapterStore(restored.state), (vi?'Đã khôi phục · ':'Restored · ') + (restored.state.riceMeal?.order?.bites ?? 0) + '/6');
    } catch { setNote(vi?'Bản lưu thử bị lỗi':'Invalid test save'); }
  }
  const controls = 'rounded-md bg-white/10 px-2.5 py-1.5 hover:bg-amber-200 hover:text-black disabled:opacity-30';
  return <main className="fixed inset-0 bg-black text-white">
    <canvas className="absolute inset-0 h-full w-full" ref={canvas}/>
    {world && store && <RiceCounter key={serial} store={store} vi={vi} paused={false} world={world} bridge={bridge} voiceGain={1} sfxGain={1}/>}
    <header className="absolute left-3 top-3 z-40 flex flex-wrap items-center gap-2 rounded-xl bg-black/75 p-2 text-xs">
      <strong className="px-2 tracking-wide text-amber-100">{vi?'CẢNH THỬ':'SCENE TEST'} · S06</strong>
      {approach && <button className={controls} disabled={!store} onClick={()=>{walking.current=true;}}>{vi?'Lại gần':'Approach'}</button>}
      <button className={controls} disabled={!store} onClick={save}>{vi?'Lưu':'Save'}</button>
      <button className={controls} disabled={!store} onClick={()=>show(null,'')}>{vi?'Thoát':'Exit'}</button>
      <button className={controls} disabled={!saved} onClick={resume}>{vi?'Tiếp tục':'Continue'}</button>
      <button className={controls} onClick={()=>show(start(),'')}>{vi?'Đặt lại':'Reset'}</button>
      <button className={controls} onClick={()=>showStats(v=>!v)}>FPS</button>
      <output className="px-2 text-amber-100">{note}</output>
      <small hidden={!performance} ref={stats} className="font-mono"/>
    </header>
    {keyName && <kbd className="absolute right-6 top-5 rounded-md border border-amber-200 bg-black/80 px-4 py-2 text-xl">{keyName}</kbd>}
    {!store && <button className="absolute left-1/2 top-1/2 -translate-1/2 rounded-xl bg-black/85 p-6" disabled={!saved} onClick={resume}>
      {vi?'Tiếp tục từ bản lưu cảnh thử':'Resume from test save'}
    </button>}
  </main>;
}

if (import.meta.env.DEV) createRoot(document.getElementById('meal-lab')!).render(<RiceScene/>);
