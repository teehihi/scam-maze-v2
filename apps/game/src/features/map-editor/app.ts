import { withNativePropHandles } from './nativeProps';
import { approvedCityPlan, approvedEditorDraft } from '../citymap/approvedCity';
import { CENTRE_PLACE, centreFeatures, keepOutsideCentre } from '../citymap/saigonCentre/map';
import { hasCentreBoundary } from '../citymap/saigonCentre/site';
import { crossingPreview, RAMP_COLOR, type CrossingPreview } from './crossingPreview';
import { bindTrackpadZoom } from './trackpadZoom';
import { crosswalkStripes, MIN_CROSSWALK_LENGTH } from './crosswalk';
import { rectRoadPath } from './roadFootprint';
import { mapPaintOrder } from './mapLayers';
import { extendRoadWithCurve, roadEndBasis, trimRoadPoints, type RoadEnd } from './roadExtension';
import { roadSidewalkRings } from './roadSidewalks';
import './editor.css';
import { DraftEditor, snapRoadPoint, snapSidewalkPoint, findConflicts, polygonOverlap, bufferSidewalk } from './model';
import type { Bounds, Feature, FeatureKind, FeaturePatch, Operation, Point, Snapshot } from './types';
// Load the view module with the page; create its WebGL context only on demand.
import { createMapView3D } from './view3d';
import { eraserRectangle, subtractCut } from './sidewalkCuts';
import { dragWidth, roadHandleAnchor, roadWidthFromDrag } from './roadWidth';
import { isAlexBoarding, isEditableFeature } from './editPermissions';
import { decorateGameHouses, supportedGameLooks, type GameHouseLook, type StyledHouse } from './gameHouseLook';
import { mapPlaces, type MapPlace } from './places';
import { houseThumbnail } from './houseThumbnails';
import { colorsForHouse, HOUSES, houseFootprint, type HouseType } from './houses';

type Tool = 'select'|'road'|'sidewalk'|'building'|'curb'|'crosswalk'|'signal'|'erase';
const toolList: {key:Tool;icon:string;label:string;short:string}[]=[
  {key:'select',icon:'↖',label:'Chọn / kéo',short:'V'},{key:'road',icon:'╱',label:'Đường',short:'R'},
  {key:'sidewalk',icon:'═',label:'Vỉa hè',short:'T'},{key:'building',icon:'▥',label:'Thêm nhà',short:'B'},
  {key:'curb',icon:'⌁',label:'Hạ vỉa',short:'G'},{key:'crosswalk',icon:'▤',label:'Vạch qua đường',short:'X'},
  {key:'signal',icon:'⚑',label:'Đèn',short:'L'},{key:'erase',icon:'⌫',label:'Tẩy vỉa hè',short:'U'},
];
const labels: Record<FeatureKind,string>={prop:'Đồ phố',road:'Đường',sidewalk:'Vỉa hè',building:'Nhà',crosswalk:'Vạch qua đường',signal:'Đèn',water:'Mặt nước',protected:'Vùng giữ nguyên'};
const colors: Record<FeatureKind,string>={prop:'#78bf87',road:'#46535d',sidewalk:'#ac6e61',building:'#b5855f',crosswalk:'#e7dfbf',signal:'#eac669',water:'#254c5c',protected:'#577867'};
const layers:FeatureKind[]=['water','road','sidewalk','building','protected','crosswalk','signal','prop'];
const defaults:Record<Tool,number>={select:0,road:8,sidewalk:2.5,building:5,curb:3,crosswalk:3,signal:.7,erase:4};
const root=document.querySelector<HTMLElement>('#editor')!;
root.innerHTML=`
  <header class="top"><div class="brand"><div class="brandGlyph">▱</div><div><strong>SCAMMAZE / Bàn chỉnh map</strong><small>Sài Gòn · dữ liệu v2</small></div></div>
  <span class="private">BẢN NHÁP RIÊNG</span><div class="switch" role="group" aria-label="Góc nhìn"><button class="modeButton" id="mode2d" aria-pressed="true">2D</button><button class="modeButton" id="mode3d" aria-pressed="false">3D</button></div>
  <div class="topActions"><button id="undo" title="Ctrl/⌘+Z" disabled>Hoàn tác</button><button id="redo" title="Ctrl/⌘+Shift+Z" disabled>Làm lại</button><button id="import">Mở bản nháp</button><button id="export">Xuất JSON</button><button id="save" class="accent">Lưu nháp</button><button class="mobilePanel" id="panel">Chi tiết</button></div>
  <input id="infile" type="file" accept=".json,application/json" hidden></header>
  <div class="shell" id="shell"><nav class="tools" aria-label="Công cụ">${toolList.map(t=>`<button class="tool" data-tool="${t.key}" title="${t.label} · ${t.short}" aria-label="${t.label}" aria-pressed="${t.key==='select'}"><span class="glyph" aria-hidden="true">${t.icon}</span>${t.label}</button>`).join('')}</nav>
  <main class="workspace" aria-label="Bản đồ thử">
    <div id="stage2d" class="stage"><canvas id="map" class="map" aria-label="Bản đồ Sài Gòn 2D" tabindex="0"></canvas></div>
    <div id="stage3d" class="stage" aria-label="Cảnh hình học Sài Gòn 3D" hidden></div>
    <div class="viewTools"><button id="home" title="Trở lại bản đồ tổng">Toàn map</button><button id="pasteur">Pasteur</button><button id="market">Bình Tây</button><button id="inspectBuildings" aria-pressed="false">Xem công trình</button><button id="gameRef" title="Ảnh tham chiếu từ bản v2, không chứa chỉnh sửa nháp">Ảnh game</button><button id="zoomIn" aria-label="Phóng to">+</button><button id="zoomOut" aria-label="Thu nhỏ">−</button><button id="eye" hidden>Tầm mắt</button><button id="fly" hidden>Bay cao</button></div>
    <div class="search"><input id="search" type="search" placeholder="Tìm khu, đường, nhà hoặc ID…" aria-label="Tìm trên bản đồ" autocomplete="off"><div id="results" class="results" hidden></div></div>
    <div id="inspectionBar" class="inspectionBar" hidden><label>Công trình <select id="inspectionTarget" aria-label="Chọn công trình trong bản nháp"></select></label><output id="inspectionStatus" aria-live="polite"></output><span id="inspectOrbit" class="inspectOrbit" role="group" aria-label="Xoay camera"><span aria-hidden="true">Xoay cam</span><button type="button" id="inspectLeft" aria-label="Xoay camera sang trái 45 độ">Trái</button><button type="button" id="inspectRight" aria-label="Xoay camera sang phải 45 độ">Phải</button></span><button id="inspectCloser" aria-label="Nhìn gần hơn">+</button><button id="inspectFarther" aria-label="Nhìn xa hơn">−</button><button type="button" id="inspectSolo" aria-pressed="false" title="Ẩn nhà xung quanh để nhìn riêng căn đang chọn">Chỉ căn này</button><button id="leaveInspection">Về chỉnh map</button></div>
    <div id="roadGrips" class="roadGrips" hidden><output id="roadMeters"></output><button id="roadStart" class="roadGrip roadEndGrip" type="button" aria-label="Kéo dài đầu đường" title="Kéo nút vàng để nối dài đầu đường"><span aria-hidden="true">›</span></button><button id="roadEnd" class="roadGrip roadEndGrip" type="button" aria-label="Kéo dài cuối đường" title="Kéo nút vàng để nối dài cuối đường"><span aria-hidden="true">›</span></button><button id="roadGripLeft" type="button" class="roadGrip" role="slider" aria-label="Kéo mép đường bên trái" aria-valuemin="0.4" aria-valuemax="80"><span aria-hidden="true">↔</span></button><button id="roadGripRight" type="button" class="roadGrip" role="slider" aria-label="Kéo mép đường bên phải" aria-valuemin="0.4" aria-valuemax="80"><span aria-hidden="true">↔</span></button></div>
    <div id="houseShelf" class="houseShelf" aria-label="Danh mục nhà" hidden></div>
    <div id="help" class="mapHelp"><span id="helpText"></span><button id="finish" hidden>Kết thúc ↵</button><button id="cancel" hidden>Hủy</button></div><div id="toast" class="toast" role="status" hidden></div><div id="boot" class="boot">Đang mở hình học v2…</div>
  </main>
  <aside class="sidebar"><h1>Điều chỉnh</h1><p>Sửa trên bản thử; không ghi vào bản game.</p><div id="toolOptions"></div><hr><div id="selection"></div><hr><h2>Hiện lớp</h2><div id="layers">${layers.map(k=>`<label class="layer"><input type="checkbox" checked data-layer="${k}"><span class="dot" style="background:${colors[k]}"></span>${labels[k]}</label>`).join('')}<label class="layer"><input type="checkbox" id="placeNames" checked><span class="dot" style="background:#a2ddce"></span>Tên khu và địa điểm</label></div><hr><button class="danger" id="reset">Xóa chỉnh sửa bản nháp</button></aside>
  </div><dialog id="referenceView" class="referenceView" aria-labelledby="referenceTitle"><header><div><h2 id="referenceTitle">Pasteur trong game v2</h2><p>Ảnh chụp từ game trước khi áp dụng bản nháp, không phải mô phỏng trực tiếp phần đã sửa.</p></div><button id="referenceClose">Đóng</button></header><img id="referenceImage" alt="Góc nhìn tầm mắt tại Pasteur trong game SCAMMAZE v2"></dialog><footer class="bottom"><span id="coords">X – Z –</span><span id="base">v2</span><span class="state" id="status">Đang tải dữ liệu</span></footer>`;
const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as E;
const canvas=el<HTMLCanvasElement>('map'), context=canvas.getContext('2d',{alpha:false})!;
const shell=el('shell');
let editor:DraftEditor|undefined, snapshot:Snapshot|undefined;
let raw:Feature[]=[], active:Feature[]=[], filtered:Feature[]=[], byId=new Map<string,Feature>();
let prepared:{feature:CrossingPreview;bb:Bounds}[]=[];
let selectionRevision=0;
let inspecting=false;
let view3d:ReturnType<typeof createMapView3D>|undefined, mode:'2d'|'3d'='2d', tool:Tool='select';
let cx=3,cz=111,scale=5.8,cssW=100,cssH=100,pixelRatio=1;
let selected=new Set<string>(), points:Point[]=[], pointer:Point|undefined, heldSpace=false;
let opposite='free', strokeWidth=8, snap=true;
const visible=new Set<FeatureKind>(layers);
let drawQueued=false, toastTimer=0;
type GripDrag={id:string;pointer:number;start:Point;initial:number;width:number;normal:Point;center:Point;scale:number;side:1|-1};
let gripDrag:GripDrag|undefined;
type EndDrag={id:string;end:RoadEnd;pointer:number;grab:Point;initial:Point;candidate?:Point;extended?:Point[];trimmed?:boolean};
let endDrag:EndDrag|undefined;

let gripAnchor:ReturnType<typeof roadHandleAnchor>;
function activePath(){
 if(mode!=='2d'||(tool!=='select'&&tool!=='road')||points.length||selected.size!==1)return;
 const f=byId.get([...selected][0]);
 if(!f||!(f.kind==='road'||tool==='select'&&(f.kind==='sidewalk'||f.kind==='crosswalk'))||!visible.has(f.kind)||!isEditableFeature(f))return;
 return f.geometry==='line'?f:rectRoadPath(f);
}
function paintRoadGrips(){
 const ui=el('roadGrips'),f=activePath();
 gripAnchor=f&&(gripDrag?{p:gripDrag.center,n:gripDrag.normal,score:0}:roadHandleAnchor(f.points.map(xy),cssW,cssH));
 ui.hidden=!f;
 if(!f)return;
 const pathName=f.kind==='sidewalk'?'vỉa hè':f.kind==='crosswalk'?'vạch qua đường':'đường';
 ui.dataset.pathKind=f.kind;
 el('roadMeters').hidden=!gripAnchor;
 for(const id of ['roadGripLeft','roadGripRight'])el(id).hidden=!gripAnchor;
 for(const [id,end] of [['roadStart','start'],['roadEnd','end']] as const){
  const button=el(id), basis=roadEndBasis(f.points,end);
  const label='Kéo dài / thu ngắn '+(end==='start'?'đầu ':'cuối ')+pathName;
  button.setAttribute('aria-label',label);button.title=label;
  if(!basis){button.hidden=true;continue;}
  const proposed=endDrag?.id===f.id&&endDrag.end===end?endDrag.candidate:undefined;
  const p=xy(proposed??basis.point), [dx,dz]=basis.direction;
  // Put the grip a little outside the endpoint, leaving the road itself clickable.
  const x=p[0]+dx*17,z=p[1]+dz*17;
  button.hidden=!proposed&&(x<0||z<0||x>cssW||z>cssH);
  button.style.left=x+'px';button.style.top=z+'px';
  button.style.setProperty('--angle',Math.atan2(dz,dx)+'rad');
 }
 if(!gripAnchor)return;
 const w=gripDrag?.width??f.width??8,p=gripAnchor.p,n=gripAnchor.n;
 const edge=w*scale*.5+15;
 for(const [id,sign] of [['roadGripLeft',-1],['roadGripRight',1]] as const){
  const e=el(id);
  e.setAttribute('aria-label','Kéo mép '+pathName+(sign<0?' bên trái':' bên phải'));
  e.style.left=(p[0]+n[0]*edge*sign)+'px';e.style.top=(p[1]+n[1]*edge*sign)+'px';
  e.style.setProperty('--angle',Math.atan2(n[1],n[0])+'rad');
  e.setAttribute('aria-valuenow',w.toFixed(1));e.setAttribute('aria-valuetext',w.toFixed(1)+' mét');
 }
 const meter=el('roadMeters');meter.style.left=p[0]+'px';meter.style.top=p[1]+'px';meter.textContent=w.toFixed(1)+' m';
}
function pathPatch(f:Feature,patch:FeaturePatch):FeaturePatch{
 return byId.get(f.id)?.geometry==='polygon'?{geometry:'line',points:f.points,width:f.width,...patch}:patch;
}
function bindRoadGrip(id:string,side:1|-1){
 const e=el<HTMLButtonElement>(id);
 e.addEventListener('pointerdown',ev=>{
  const f=activePath();if(!f||!gripAnchor||gripDrag||endDrag||ev.button!==0)return;
  ev.preventDefault();e.focus({preventScroll:true});e.setPointerCapture(ev.pointerId);
  gripDrag={id:f.id,pointer:ev.pointerId,start:[ev.clientX,ev.clientY],initial:f.width??8,width:f.width??8,normal:gripAnchor.n,center:gripAnchor.p,scale,side};redraw();
 });
 e.addEventListener('pointermove',ev=>{
  if(!gripDrag||gripDrag.pointer!==ev.pointerId)return;
  const g=gripDrag;
  g.width=roadWidthFromDrag(g.initial,[ev.clientX-g.start[0],ev.clientY-g.start[1]],g.normal,g.side,g.scale);redraw();
 });
 function end(ev:PointerEvent,commit:boolean){
  const g=gripDrag;if(!g||g.pointer!==ev.pointerId)return;
  gripDrag=undefined;
  if(e.hasPointerCapture(ev.pointerId))e.releasePointerCapture(ev.pointerId);
  const f=activePath();
  if(commit&&f?.id===g.id&&g.width!==g.initial)mutate([{type:'update',id:g.id,patch:pathPatch(f,{width:g.width})}]);
  redraw();
 }
 e.addEventListener('pointerup',ev=>end(ev,true));
 e.addEventListener('pointercancel',ev=>end(ev,false));
 e.addEventListener('lostpointercapture',ev=>end(ev,false));
 e.addEventListener('keydown',ev=>{
  const direction=['ArrowUp','ArrowRight'].includes(ev.key)?1:['ArrowDown','ArrowLeft'].includes(ev.key)?-1:0;
  const f=activePath();if(!direction||!f)return;
  ev.preventDefault();ev.stopPropagation();mutate([{type:'update',id:f.id,patch:pathPatch(f,{width:dragWidth((f.width??8)+direction*(ev.shiftKey?1:.2))})}]);
 });
}
bindRoadGrip('roadGripLeft',-1);bindRoadGrip('roadGripRight',1);
function extendCandidate(f:Feature,end:RoadEnd,target:Point){
 const p=fine(clampPoint(target)), basis=roadEndBasis(f.points,end)!;
 const outward=(p[0]-basis.point[0])*basis.direction[0]+(p[1]-basis.point[1])*basis.direction[1];
 const trimmed=outward<-.05;
 const join=f.kind==='sidewalk'?snapSidewalkPoint:snapRoadPoint;
 const snapped=snap&&f.kind!=='crosswalk'?fine(clampPoint(join(p,raw,Math.min(4,12/scale),f.id))):p;
 const resizedCrosswalk=():Point[]|undefined=>{
  const other=f.points[end==='start'?f.points.length-1:0];
  if(Math.hypot(p[0]-other[0],p[1]-other[1])<MIN_CROSSWALK_LENGTH)return;
  const next=[...f.points];next[end==='start'?0:next.length-1]=p;return next;
 };
 const path=f.kind==='crosswalk'?resizedCrosswalk():trimmed?trimRoadPoints(f.points,end,-outward):
  extendRoadWithCurve(f.points,end,snapped,f.width??4)??extendRoadWithCurve(f.points,end,p,f.width??4);
 return {candidate:path?(end==='start'?path[0]:path.at(-1)):p,extended:path,trimmed};

}
function bindRoadEnd(id:string,end:RoadEnd){
 const button=el<HTMLButtonElement>(id);
 const local=(ev:PointerEvent):Point=>{const rect=canvas.getBoundingClientRect();return world(ev.clientX-rect.left,ev.clientY-rect.top);};
 button.addEventListener('pointerdown',ev=>{
  const f=activePath(), basis=f&&roadEndBasis(f.points,end);
  if(!f||!basis||endDrag||gripDrag||ev.button!==0)return;
  ev.preventDefault();button.focus({preventScroll:true});button.setPointerCapture(ev.pointerId);
  endDrag={id:f.id,end,pointer:ev.pointerId,grab:local(ev),initial:basis.point};
 });
 const update=(ev:PointerEvent)=>{
  if(endDrag?.pointer!==ev.pointerId)return;
  const d=endDrag,f=activePath();
  if(!f||f.id!==d.id)return;
  const [x,z]=local(ev), dx=x-d.grab[0], dz=z-d.grab[1];
  if(Math.hypot(dx,dz)*scale<3){d.candidate=undefined;d.extended=undefined;}
  else Object.assign(d,extendCandidate(f,end,[d.initial[0]+dx,d.initial[1]+dz]));
  redraw();
 };
 button.addEventListener('pointermove',update);
 function complete(ev:PointerEvent,commit:boolean){
  if(endDrag?.pointer!==ev.pointerId)return;
  if(commit)update(ev);
  const d=endDrag;endDrag=undefined;
  if(button.hasPointerCapture(ev.pointerId))button.releasePointerCapture(ev.pointerId);
  const f=activePath();
  if(commit&&f?.id===d.id&&d.extended&&mutate([{type:'update',id:d.id,patch:pathPatch(f,{points:d.extended})}]))
   showToast(f.kind==='crosswalk'?'Đã chỉnh vạch qua đường.':d.trimmed?'Đã thu ngắn trong bản nháp.':'Đã nối dài trong bản nháp.');
  redraw();
 }
 button.addEventListener('pointerup',ev=>complete(ev,true));
 button.addEventListener('pointercancel',ev=>complete(ev,false));
 button.addEventListener('lostpointercapture',ev=>complete(ev,false));
 button.addEventListener('keydown',ev=>{
  if(!['Enter',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key))return;
  const f=activePath(), basis=f&&roadEndBasis(f.points,end);
  if(!f||!basis)return;
  ev.preventDefault();ev.stopPropagation();
  const metres=(ev.shiftKey?10:2)*(['ArrowLeft','ArrowDown'].includes(ev.key)?-1:1);
  const tip:Point=[basis.point[0]+metres*basis.direction[0],basis.point[1]+metres*basis.direction[1]];
  const path=extendCandidate(f,end,tip).extended;
  if(path)mutate([{type:'update',id:f.id,patch:pathPatch(f,{points:path})}]);
 });
}
bindRoadEnd('roadStart','start'); bindRoadEnd('roadEnd','end');

let places:MapPlace[]=[], showPlaceNames=true;
let gameHouseLooks:ReadonlyMap<string,GameHouseLook>=new Map();
const editable=isEditableFeature;
let houseMode:HouseType|'free'='old', houseAngle=0, housePoint:Point|undefined;
let placementCandidates:{feature:Feature;bb:Bounds}[]=[];
let lastPlacement: { key:string; preview:Feature; valid:boolean }|undefined;
function inCatalog(){return tool==='building'&&houseMode!=='free';}
function catalogPreview(p:Point){
 if(houseMode==='free'||!snapshot)return;
 const center:Point=[Math.round(p[0]*4)/4,Math.round(p[1]*4)/4];
 const key=[houseMode,houseAngle,...center].join(':');
 if(lastPlacement?.key===key)return lastPlacement;
 const h=HOUSES[houseMode];
 const f:Feature={id:'__house-ghost',kind:'building',geometry:'polygon',label:h.name,points:houseFootprint(houseMode,center,houseAngle),height:h.h,tint:h.color,houseType:houseMode,houseAngle};
 const [x0,z0,x1,z1]=bbox(f);const [a,b,c,d]=snapshot.bounds;
 const near=placementCandidates.filter(({bb:r})=>r[0]<x1&&r[2]>x0&&r[1]<z1&&r[3]>z0).map(entry=>entry.feature);
 const valid=x0>=a&&z0>=b&&x1<=c&&z1<=d&&!near.some(g=>g.kind==='building'&&g.geometry==='polygon'&&polygonOverlap(f.points,g.points))&&!findConflicts([...near,f],new Set([f.id])).length;
 lastPlacement={key,preview:f,valid};return lastPlacement;
}
function putHouse(p:Point){
 const g=catalogPreview(p);
 if(!g?.valid){showToast('Vị trí này vướng nhà, đường, vỉa hè hoặc ngoài bản đồ.',true);return;}
 const id='draft:building:'+(crypto.randomUUID?.()??Date.now().toString(36));
 if(mutate([{type:'add',feature:{...g.preview,id}}])){housePoint=undefined;view3d?.clearPlacement();setSelection(id);showToast('Đã đặt '+g.preview.label+' vào bản nháp.');}
}
function angleHouse(step=90){houseAngle=(houseAngle+step+360)%360;lastPlacement=undefined;syncHouseShelf();redraw();view3d?.clearPlacement();}
let houseShelfScroll=0;
function syncHouseShelf(){
 const shelf=el('houseShelf');shelf.hidden=tool!=='building';
 el('shell').classList.toggle('houseMode',tool==='building');
 if(tool!=='building')return;
 shelf.innerHTML=`<div class="houseHead"><strong>Danh mục nhà <small>${Object.keys(HOUSES).length} mẫu</small></strong><div class="houseBrowse"><button type="button" id="housePrev">Mẫu trước</button><button type="button" id="houseNext">Mẫu sau</button><button id="spinHouse" ${houseMode==='free'?'disabled':''}>Xoay 90° <small>${houseAngle}°</small></button></div></div><div class="houseCards" id="houseCards" aria-label="Mẫu nhà">${(Object.entries(HOUSES) as [HouseType,(typeof HOUSES)[HouseType]][]).map(([id,h])=>`<button class="houseCard" data-house="${id}" aria-pressed="${houseMode===id}"><img src="${houseThumbnail(id)}" loading="lazy" alt=""><strong style="--swatch:${h.color}">${h.short}</strong><small>${h.w.toFixed(1)} × ${h.d.toFixed(1)} m</small></button>`).join('')}<button class="houseCard houseFree" data-house="free" aria-pressed="${houseMode==='free'}"><span aria-hidden="true">▧</span><strong>Vẽ tự do</strong><small>2 góc chân nhà</small></button></div>`;
 const list=el('houseCards');
 list.scrollLeft=houseShelfScroll;
 const previous=el<HTMLButtonElement>('housePrev'), next=el<HTMLButtonElement>('houseNext');
 function updateHouseNav(){
  houseShelfScroll=list.scrollLeft;
  previous.disabled=list.scrollLeft<=1;
  next.disabled=list.scrollLeft+list.clientWidth>=list.scrollWidth-1;
 }
 list.onscroll=updateHouseNav;
 const distance=()=>Math.max(110,list.clientWidth*.78);
 previous.onclick=()=>{list.scrollLeft-=distance();updateHouseNav()};
 next.onclick=()=>{list.scrollLeft+=distance();updateHouseNav()};
 updateHouseNav();
 document.querySelectorAll<HTMLButtonElement>('[data-house]').forEach(btn=>btn.onclick=()=>{
  houseMode=btn.dataset.house as HouseType|'free';housePoint=undefined;points=[];pointer=undefined;lastPlacement=undefined;
  syncHouseShelf();syncHelp();sync3D();view3d?.clearPlacement();redraw();
 });
 el('spinHouse').onclick=()=>angleHouse();
}

function esc(s:string) {return s.replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]||v));}
function showToast(msg:string,error=false) {const e=el('toast');e.textContent=msg;e.hidden=false;e.dataset.error=String(error);window.clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>{e.hidden=true},4700);}
function run<T>(fn:()=>T):T|undefined{try{return fn()}catch(e){showToast(e instanceof Error?e.message:'Thay đổi này không hợp lệ.',true);return undefined}}
function bbox(f:Feature):Bounds{
 const pad=(f.width??0)/2;
 return [Math.min(...f.points.map(p=>p[0]))-pad,Math.min(...f.points.map(p=>p[1]))-pad,Math.max(...f.points.map(p=>p[0]))+pad,Math.max(...f.points.map(p=>p[1]))+pad];
}
function updatePrepared(){
 if(!editor)return;
 raw=decorateGameHouses(editor.features,gameHouseLooks); byId=new Map(raw.map(f=>[f.id,f]));
 active=decorateGameHouses(editor.effectiveFeatures(),gameHouseLooks);
 places=places.filter(p=>p.featureId!==CENTRE_PLACE.featureId);
 if(hasCentreBoundary(id=>byId.get(id))){
   const fixed=centreFeatures();
   raw=[...raw.filter(keepOutsideCentre),...fixed];
   active=[...active.filter(keepOutsideCentre),...fixed];
   byId=new Map(raw.map(f=>[f.id,f]));
   places.push(CENTRE_PLACE);
 }
 placementCandidates=active.filter(f=>['building','road','sidewalk','protected','water'].includes(f.kind)&&f.geometry!=='point').map(feature=>({feature,bb:bbox(feature)}));
 lastPlacement=undefined;
 const preview=crossingPreview(active);
 const owners=new Set(preview.filter(f=>f.owner&&f.geometry==='polygon').map(f=>f.owner));
 filtered=preview.filter(f=>visible.has(f.kind));
 prepared=filtered.filter(f=>f.owner||!owners.has(f.id)).map(feature=>({feature,bb:bbox(feature)}))
   .sort((a,b)=>mapPaintOrder(a.feature.kind)-mapPaintOrder(b.feature.kind));
 selected=new Set([...selected].filter(id=>byId.has(id)));
 redraw();sync3D();syncPanel();syncStatus();
}
function xy(p:Point):Point{return[(p[0]-cx)*scale+cssW/2,(p[1]-cz)*scale+cssH/2]}
function world(x:number,y:number):Point{return [(x-cssW/2)/scale+cx,(y-cssH/2)/scale+cz]}
function clampPoint(p:Point):Point {const b=snapshot?.bounds;if(!b)return p;return [Math.min(b[2],Math.max(b[0],p[0])),Math.min(b[3],Math.max(b[1],p[1]))]}
function fine(p:Point):Point{return [Math.round(p[0]*100)/100,Math.round(p[1]*100)/100]}
function distSegment(p:Point,a:Point,b:Point){const dx=b[0]-a[0],dy=b[1]-a[1],m=dx*dx+dy*dy;const t=m?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/m)):0;const q:[number,number]=[a[0]+dx*t,a[1]+dy*t];return {d:Math.hypot(q[0]-p[0],q[1]-p[1]),q,dx,dy}}
function contains(poly:Point[],p:Point){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<((b[0]-a[0])*(p[1]-a[1]))/(b[1]-a[1])+a[0])inside=!inside}return inside;}
function pointBelongs(f:Feature,p:Point,slop:number){if(f.geometry==='polygon')return contains(f.points,p)||f.points.some((x,i)=>distSegment(p,x,f.points[(i+1)%f.points.length]).d<=slop);if(f.geometry==='point')return Math.hypot(f.points[0][0]-p[0],f.points[0][1]-p[1])<Math.max(.5,slop);return f.points.slice(1).some((x,i)=>distSegment(p,f.points[i],x).d<Math.max(slop,(f.width??0)/2));}
function hitAt(p:Point){const slop=5/scale;for(let i=prepared.length-1;i>=0;i--){const {feature:f,bb:b}=prepared[i];if(p[0]<b[0]-slop||p[0]>b[2]+slop||p[1]<b[1]-slop||p[1]>b[3]+slop)continue;if(pointBelongs(f,p,slop))return (f.owner?byId.get(f.owner):null)??f;}return undefined}
function path(f:Feature,dx=0,dz=0){const c=context;c.beginPath();f.points.forEach((p,i)=>{const [x,y]=xy([p[0]+dx,p[1]+dz]);if(i)c.lineTo(x,y);else c.moveTo(x,y)});if(f.geometry==='polygon')c.closePath();else if(f.geometry==='point'){const [x,y]=xy([f.points[0][0]+dx,f.points[0][1]+dz]);c.beginPath();c.arc(x,y,Math.max(2.4,scale*(f.width??.7)/2),0,Math.PI*2)}}
function paintCrosswalk(c:CanvasRenderingContext2D,f:Feature,color:string,dx=0,dz=0){
 c.beginPath();
 for(const [a,b] of crosswalkStripes(f.points)){
  c.moveTo(...xy([a[0]+dx,a[1]+dz]));c.lineTo(...xy([b[0]+dx,b[1]+dz]));
 }
 c.strokeStyle=color;c.lineWidth=Math.max(.8,(f.width??3)*scale);c.lineCap='butt';c.stroke();c.lineWidth=1;
}
function crosswalkPreview(p:Point):Feature|null{
 if(tool!=='crosswalk'||!points[0]||Math.hypot(p[0]-points[0][0],p[1]-points[0][1])<MIN_CROSSWALK_LENGTH)return null;
 return {id:'__crosswalkPreview',kind:'crosswalk',geometry:'line',label:'Vạch đang vẽ',points:[points[0],fine(clampPoint(p))],width:strokeWidth,tint:'#97edc5'};
}
function paintPlaceNames(c:CanvasRenderingContext2D){
 if(!showPlaceNames)return;
 const occupied:Bounds[]=[];
 for(const p of places){
  if(!p.area&&scale<1.18)continue;
  const [x,y]=xy(p.at);
  c.font=p.area?'700 13px system-ui':'600 12px system-ui';
  const w=c.measureText(p.name).width+18,h=23,posY=p.area?y:y-9;
  const b:Bounds=[x-w/2,posY-h/2,x+w/2,posY+h/2];
  if(b[0]<8||b[1]<62||b[2]>cssW-8||b[3]>cssH-48||occupied.some(r=>r[0]<b[2]+6&&r[2]>b[0]-6&&r[1]<b[3]+4&&r[3]>b[1]-4))continue;
  occupied.push(b);
  if(!p.area){c.fillStyle='#f4ce90';c.beginPath();c.arc(x,y+6,2,0,Math.PI*2);c.fill();}
  c.fillStyle=p.area?'#182d2f':'#242823'; c.strokeStyle=p.area?'#416a63':'#6e5a42';c.lineWidth=1;
  c.beginPath();c.roundRect(b[0],b[1],w,h,5);c.fill();c.stroke();
  c.save();c.textAlign='center';c.textBaseline='middle';c.fillStyle=p.area?'#c4eadf':'#f2dcb7';c.fillText(p.name,x,posY+.5);c.restore();
 }
}
function paint(){
 const c=context;c.setTransform(pixelRatio,0,0,pixelRatio,0,0);c.fillStyle='#121d22';c.fillRect(0,0,cssW,cssH);
 const min=world(0,0),max=world(cssW,cssH);const tick=scale>8?5:scale>2?10:scale>.65?25:100;
 c.strokeStyle='#1e2d30';c.lineWidth=1;c.beginPath();
 for(let x=Math.ceil(min[0]/tick)*tick;x<=max[0];x+=tick){const [sx]=xy([x,0]);c.moveTo(sx,0);c.lineTo(sx,cssH)}
 for(let z=Math.ceil(min[1]/tick)*tick;z<=max[1];z+=tick){const [,sy]=xy([0,z]);c.moveTo(0,sy);c.lineTo(cssW,sy)}
 c.stroke();
 const problemIds=new Set(editor?.conflicts().map(i=>i.buildingId)??[]);
 for(const {feature:f,bb} of prepared){if(gripDrag&&(f.id===gripDrag.id||f.owner===gripDrag.id))continue;if(bb[2]<min[0]||bb[0]>max[0]||bb[3]<min[1]||bb[1]>max[1])continue;
  const isSelected=selected.has(f.id)||!!f.owner&&selected.has(f.owner);const [dx,dz]=drag?.kind==='move'&&isSelected?[drag.dx,drag.dz]:[0,0];path(f,dx,dz);
  const curb=(f as Feature & {curbCut?:boolean}).curbCut;
  const col=endDrag?.trimmed&&(f.id===endDrag.id||f.owner===endDrag.id)?'#8b5b59':f.kind==='building'?(problemIds.has(f.id)?'#ff8d7b':(f.tint??colorsForHouse(f).color)):isSelected?'#8de3b8':curb||f.ramp?RAMP_COLOR:f.kind==='sidewalk'?colors.sidewalk:(f.tint??colors[f.kind]);
  if(f.kind==='crosswalk'&&f.geometry==='line'){paintCrosswalk(c,f,col,dx,dz);}else if(f.geometry==='line'){c.strokeStyle=col;c.lineWidth=Math.max(2,(f.width??.65)*scale);c.lineJoin='round';c.lineCap='butt';c.stroke();c.lineWidth=1;}else{c.fillStyle=col;c.fill();if(f.id.startsWith('__road-sidewalk:')||f.id.startsWith('__road-mouth:')){c.strokeStyle=col;c.lineWidth=.45;c.stroke();}else if(isSelected||f.kind==='building'&&scale>3){c.lineWidth=isSelected?1.6:.65;c.strokeStyle=isSelected?'#d5ffeb':'#233231';c.stroke()}}
 }
 if(gripDrag){
  const f=activePath();
  if(f?.kind==='crosswalk'){paintCrosswalk(c,{...f,width:gripDrag.width},'#8de3b8');}
  else if(f){c.save();path(f);c.lineCap='butt';c.lineJoin='round';c.strokeStyle='#8de3b8b5';c.lineWidth=gripDrag.width*scale;c.stroke();c.strokeStyle='#d5ffeb';c.lineWidth=1.2;c.setLineDash([5,4]);c.stroke();c.restore();}
 }
 // Keep the selected new section legible even over protected/sidewalk layers.
 for(const {feature:f,bb} of prepared){
  if(!f.owner||!selected.has(f.owner)||!(f.id.startsWith('__extended-road:')||f.id.startsWith('__extended-sidewalk:'))||
     bb[2]<min[0]||bb[0]>max[0]||bb[3]<min[1]||bb[1]>max[1])continue;
  c.save();path(f);c.fillStyle='#8de3b849';c.fill();
  c.lineWidth=1.45;c.setLineDash([5,4]);c.strokeStyle='#ffe3a5';c.stroke();c.restore();
 }
 if(endDrag?.candidate){
  const source=byId.get(endDrag.id), f=source&&(source.geometry==='line'?source:rectRoadPath(source));
  if(f){
   const d=endDrag, committed=d.extended;
   const run=committed?(d.trimmed||f.kind==='crosswalk'?committed:d.end==='start'?committed.slice(0,committed.length-f.points.length+1):committed.slice(f.points.length-1)):[d.initial,d.candidate!];
   c.save();
   if(f.kind==='crosswalk'&&committed){paintCrosswalk(c,{...f,points:committed},'#f0ca71');}
   if(committed&&f.kind==='road'&&!d.trimmed&&visible.has('sidewalk'))for(const points of roadSidewalkRings(run,f.width??4,bufferSidewalk)){
    path({...f,geometry:'polygon',points});c.fillStyle='#aab6b5b3';c.fill();
   }
   path({...f,points:run});
   c.lineWidth=f.kind==='crosswalk'?1.2:Math.max(2,(f.width??8)*scale);c.lineCap='butt';
   c.strokeStyle=endDrag.trimmed&&committed?'#86dbb6':endDrag.extended?'#f0ca718f':'#ff847eb5';c.stroke();
   c.setLineDash([5,4]);c.lineWidth=1.5;c.strokeStyle=endDrag.extended?'#ffe7ad':'#ffb5a8';c.stroke();c.restore();}
 }
 if(inCatalog()&&housePoint){
  const g=catalogPreview(housePoint);
  if(g){c.save();path(g.preview);c.fillStyle=g.valid?'#87e9b7a6':'#fb827ea6';c.fill();c.setLineDash([5,3]);c.strokeStyle=g.valid?'#bfffda':'#ffb2a5';c.lineWidth=2;c.stroke();c.setLineDash([]);
   const a=g.preview.points[0],b=g.preview.points[1];const [x1,y1]=xy(a),[x2,y2]=xy(b);
   c.lineWidth=3;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.restore();
  }
 }
 if(tool==='erase'&&points[0]&&pointer){const f=eraserPreview(pointer);if(f){c.save();path(f);c.fillStyle='#ff84787a';c.fill();c.strokeStyle='#ffc2a8';c.lineWidth=2;c.setLineDash([6,4]);c.stroke();c.restore();}}
 paintPlaceNames(c);
 if(pointer){const g=crosswalkPreview(pointer);if(g)paintCrosswalk(c,g,'#b9ffddd0');}
 if(points.length&&tool!=='erase'){const p=pointer?[...points,pointer]:points;c.strokeStyle='#b9ffdd';c.fillStyle='#c1ffd9';c.setLineDash([6,4]);c.lineWidth=1.8;c.beginPath();p.forEach((q,i)=>{const[x,y]=xy(q);if(i)c.lineTo(x,y);else c.moveTo(x,y)});c.stroke();c.setLineDash([]);for(const q of points){const[x,y]=xy(q);c.beginPath();c.arc(x,y,3.5,0,6.3);c.fill()}}
 c.fillStyle='#a7bcb7';c.font='11px system-ui';c.fillText('BẮC ↑',cssW-70,cssH-19);paintRoadGrips();
}
function redraw(){if(drawQueued||mode!=='2d')return;drawQueued=true;requestAnimationFrame(()=>{drawQueued=false;if(mode==='2d')paint()})}
new ResizeObserver(()=>{const r=canvas.getBoundingClientRect();if(r.width<1)return;cssW=r.width;cssH=r.height;pixelRatio=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.round(r.width*pixelRatio);canvas.height=Math.round(r.height*pixelRatio);redraw()}).observe(canvas);
function syncStatus(){const e=el('status');const count=editor?.changeCount??0;const conflicting=editor?.conflicts().length??0;e.textContent=editor?(count?count+' thay đổi':'Chưa sửa')+(conflicting?' · '+conflicting+' giao chồng':' · chỉ bản nháp'):'Đang tải dữ liệu';e.dataset.warn=String(!!conflicting);el<HTMLButtonElement>('undo').disabled=!editor?.canUndo;el<HTMLButtonElement>('redo').disabled=!editor?.canRedo;}
let isolateHouse=false;
function updateInspectionControls(){
 const bar=el('inspectionBar');bar.hidden=!inspecting||mode!=='3d';
 el('inspectBuildings').setAttribute('aria-pressed',String(inspecting&&mode==='3d'));
 if(bar.hidden)return;
 const select=el<HTMLSelectElement>('inspectionTarget');
 const latest=raw.filter(f=>f.kind==='building'&&!!f.houseType);
 const id=[...selected][0],current=byId.get(id);
 const items=current?.kind==='building'&&!latest.some(f=>f.id===current.id)?[current,...latest]:latest;
 select.replaceChildren(new Option('Chọn một căn trên map',''),...items.map(f=>new Option(f.label||f.id,f.id)));
 select.value=items.some(f=>f.id===id)?id:'';
 el('inspectOrbit').hidden=current?.kind!=='building';
 el('inspectSolo').hidden=current?.kind!=='building';
 el('inspectSolo').setAttribute('aria-pressed',String(isolateHouse));
}
function setInspectionTarget(){
 if(!inspecting||mode!=='3d')return;
 const f=byId.get([...selected][0]);
 view3d?.setBuildingInspection(f?.kind==='building'?f.id:null);
 updateInspectionControls();
}
async function openBuildingInspection(){
 if(points.length){showToast('Chốt hoặc hủy nét đang vẽ trước khi xem công trình.',true);return;}
 if(tool!=='select')setTool('select');
 const id=[...selected][0];
 const f=byId.get(id);
 const last=raw.findLast(item=>item.houseType&&item.kind==='building');
 inspecting=true;
 if(f?.kind!=='building'&&last)setSelection(last.id);
 if(mode!=='3d')await modeSet('3d');
 setInspectionTarget();
}
function closeBuildingInspection(){
 inspecting=false;
 isolateHouse=false;
 view3d?.setHouseIsolation(false);
 view3d?.setBuildingInspection(undefined);
 updateInspectionControls();
}
function sync3D(){
 if(!view3d||mode!=='3d')return;
 const preview:Feature|undefined=tool!=='select'&&tool!=='erase'&&points.length
  ? {id:'__preview',kind:tool==='curb'?'sidewalk':tool,geometry:points.length<2?'point':'line',points:points.slice(),label:'Nét đang vẽ',width:points.length<2?1.1:strokeWidth,locked:true,tint:'#97edc5'}:undefined;
 view3d.setScene(preview?[...filtered,preview]:filtered,[...selected][0]??null);view3d.setTool(tool);updateInspectionControls();
}
function setSelection(id:string|null,extend=false){const hit=id?byId.get(id):undefined;const resolved=hit?.owner??id;if(!extend)selected.clear();if(resolved&&byId.has(resolved)){if(extend&&selected.has(resolved))selected.delete(resolved);else selected.add(resolved)}selectionRevision++;syncPanel();sync3D();setInspectionTarget();redraw()}
function setTool(next:Tool){endDrag=undefined;tool=next;points=[];pointer=undefined;strokeWidth=defaults[next];canvas.dataset.tool=next;
 for(const button of document.querySelectorAll<HTMLButtonElement>('.tool'))button.setAttribute('aria-pressed',String(button.dataset.tool===next));
 const o=el('toolOptions');
 if(next==='building'){o.innerHTML='<h2>Thêm nhà</h2><p>Chọn mẫu ở khay dưới bản đồ. Viền xanh đặt được, đỏ là vướng. Chọn “Vẽ tự do” nếu muốn tự vẽ chân nhà.</p>'}
 else if(next==='select'){o.innerHTML='<p>Chọn nét đường hoặc chân nhà. Giữ Shift để chọn nhiều, rồi kéo trong 2D.</p>'}
 else{o.innerHTML=`<h2>${esc(toolList.find(t=>t.key===next)!.label)}</h2><label class="field"><span>Bề rộng (m)</span><input id="toolWidth" type="number" min="0.2" max="80" step="0.1" value="${strokeWidth}"></label>${next==='sidewalk'?'<label class="field"><span>Cách vẽ</span><select id="sideMode"><option value="free">Vẽ tự do</option><option value="left">Bám mép trái theo hướng vẽ</option><option value="right">Bám mép phải theo hướng vẽ</option><option value="both">Bám cả hai mép</option></select></label>':''}${next==='road'?'<label class="layer"><input type="checkbox" id="snap" checked> Nối vào tuyến gần nhất</label>':''}${next==='crosswalk'?'<p>Vẽ từ mép đường này sang mép đối diện. Vỉa có sẵn sẽ tự hạ (màu xanh ngọc), dải phân cách tự chừa lối theo bề rộng vạch.</p>':''}${next==='curb'?'<p>Đánh dấu đoạn hạ vỉa; dải thấp chỉ là bản thử 3D. Chưa đổi va chạm game.</p>':''}${next==='erase'?'<p>Chọn đầu và cuối đoạn cần tẩy. Nét đỏ chỉ cắt phần vỉa hè bên trong, không xóa đường hoặc nhà.</p>':''}`;
 const width=el<HTMLInputElement>('toolWidth');width.addEventListener('input',()=>{if(Number.isFinite(width.valueAsNumber)&&width.valueAsNumber>=.2&&width.valueAsNumber<=80){strokeWidth=width.valueAsNumber;redraw();view3d?.clearPlacement();}});
 document.querySelector<HTMLSelectElement>('#sideMode')?.addEventListener('change',e=>opposite=(e.target as HTMLSelectElement).value);
 document.querySelector<HTMLInputElement>('#snap')?.addEventListener('change',e=>snap=(e.target as HTMLInputElement).checked);
 if(next==='sidewalk')opposite='free';
 }
 housePoint=undefined;lastPlacement=undefined;syncHouseShelf();syncHelp();sync3D();view3d?.clearPlacement();redraw();
}
function syncHelp(){
 el('helpText').textContent=tool==='erase'?(points.length?'Bấm điểm cuối để tẩy · Esc hủy':'Bấm đầu đoạn vỉa hè cần tẩy'):tool==='select'?(mode==='2d'?'Lướt hai ngón để rê · Chụm/mở để zoom · Shift chọn thêm':'WASD bay ngang · Q/E lên xuống · Chuột phải xoay · Bấm hoặc kéo để sửa'):(tool==='crosswalk'?(points.length?'Bấm mép bên kia để đặt vạch · Esc hủy':'Bấm mép đường thứ nhất để vẽ vạch'):tool==='signal'?'Bấm vị trí đặt đèn.':tool==='building'?(inCatalog()?'Rê để xem trước · Bấm để đặt · F để xoay':'Bấm hai góc để vẽ chân nhà.'):'Bấm từng điểm · Enter chốt · Esc hủy');
 el('finish').hidden=points.length<2||tool==='building'||tool==='crosswalk';el('cancel').hidden=points.length===0;
}
function syncPanel(){
 const box=el('selection');const list=[...selected].map(id=>byId.get(id)).filter((x):x is Feature=>!!x);
 if(!list.length){box.innerHTML='<h2>Đang chọn</h2><div class="emptyBox">Bấm vào đường, vỉa hè, vạch qua đường hoặc nhà để xem và sửa. Đổi sang 3D để soi tại cùng chỗ.</div>';return}
 const f=list[0],ro=list.some(f=>!editable(f)),path=f.geometry==='line'?f:rectRoadPath(f);const b=bbox(f);
 const warns=editor?.conflicts().filter(x=>selected.has(x.buildingId)||selected.has(x.featureId))??[];
 box.innerHTML=`<h2>Đang chọn</h2><h1>${esc(list.length>1?list.length+' đối tượng':f.label||labels[f.kind])}</h1><div class="inspectorMeta">${esc(list.length>1?'Chỉnh theo nhóm trong 2D':f.id)}</div>
 ${warns.length?'<p class="warnBox">Chân nhà chồng lên đường, vỉa hè hoặc vùng bảo vệ.</p>':''}
 ${ro?(list.some(a=>isAlexBoarding(a.id))?'<p>Nhà trọ Alex được khóa riêng. Nhà kế bên vẫn có thể chỉnh.</p>':'<p>Thuộc lớp gốc giữ nguyên. Có thể xem vị trí nhưng không di chuyển hoặc xóa.</p>'):''}
 ${!ro&&list.length===1?`<label class="field"><span>Tên</span><input id="nameEdit" maxlength="98" value="${esc(f.label)}"></label>
 <div class="numberPair"><label class="field"><span>Tâm X (m)</span><input id="moveX" type="number" step="0.1" value="${((b[0]+b[2])/2).toFixed(2)}"></label><label class="field"><span>Tâm Z (m)</span><input id="moveZ" type="number" step="0.1" value="${((b[1]+b[3])/2).toFixed(2)}"></label></div>
 ${path&&mode==='2d'&&!ro?(f.kind==='road'?'<p>Nút vàng: kéo ra để nối dài, kéo vào để thu ngắn. Kéo xéo ra ngoài để bo góc. Nút xanh chỉnh bề rộng.</p>':f.kind==='sidewalk'?'<p>Kéo nút vàng ra hoặc vào để đổi chiều dài vỉa hè. Nút xanh chỉnh bề rộng.</p>':f.kind==='crosswalk'?'<p>Kéo để dời. Nút vàng chỉnh hai đầu, nút xanh chỉnh bề rộng. Dốc hạ vỉa và khoảng mở dải phân cách tự cập nhật khi thả.</p>':''):''}
 ${path?'<label class="field"><span>Rộng (m)</span><input id="widthEdit" type="number" min="0.2" step="0.1" max="100" value="'+(path.width??3)+'"></label>':''}
 ${f.kind==='building'?'<label class="field"><span>Cao (m)</span><input id="heightEdit" type="number" min="1" step="0.5" max="200" value="'+(f.height??6)+'"></label>':''}
 ${f.kind==='sidewalk'?'<label class="layer"><input type="checkbox" id="curbEdit" '+((f as Feature&{curbCut?:boolean}).curbCut?'checked':'')+'> Hạ vỉa cho xe vào</label>':''}
 ${f.geometry==='line'||f.kind==='road'?'<div class="row"><button id="redrawLine">'+(f.kind==='crosswalk'?'Vẽ lại vạch này':'Vẽ lại tuyến này')+'</button></div>':''}`:''}
 ${f.kind==='road'&&f.geometry==='line'&&list.length===1?'<p>Kéo một tay nắm ↔ trên bản đồ 2D. Hai mép nới đều, tim đường giữ nguyên.</p>':''}
 ${f.kind==='building'&&list.length===1?`<p>Loại: ${esc(colorsForHouse(f).short)}${(f as StyledHouse).gameHouse?' · Đồng bộ từ game v2':f.houseType?' · Mẫu đã chọn':''}</p>`:''}
${f.kind==='sidewalk'?'<div class="row"><button id="eraseSel">Tẩy đoạn vỉa hè</button></div>':''}
 <div class="row"><button id="jumpSel">Tới vị trí</button>${ro?'':`<button id="turnSel">Xoay 90°</button><button class="danger" id="deleteSel">Xóa${list.length>1?' nhóm':''}</button>`}</div>`;
 const bind=(id:string,code:(e:HTMLInputElement)=>void)=>document.querySelector<HTMLInputElement>('#'+id)?.addEventListener('change',e=>code(e.target as HTMLInputElement));
 bind('nameEdit',p=>mutate([{type:'update',id:f.id,patch:{label:p.value.trim()||labels[f.kind]}}]));
 bind('widthEdit',p=>numeric(p, v=>{if(path)mutate([{type:'update',id:f.id,patch:pathPatch(path,{width:v})}])}));
 bind('heightEdit',p=>numeric(p, v=>mutate([{type:'update',id:f.id,patch:{height:v}}])));
 bind('moveX',p=>numeric(p,v=>moveIds([f.id],v-(b[0]+b[2])/2,0)));
 bind('moveZ',p=>numeric(p,v=>moveIds([f.id],0,v-(b[1]+b[3])/2)));
 bind('curbEdit',p=>mutate([{type:'update',id:f.id,patch:{curbCut:p.checked} as FeaturePatch}]));
 document.querySelector('#jumpSel')?.addEventListener('click',()=>focus((b[0]+b[2])/2,(b[1]+b[3])/2,undefined,Math.max(.35,Math.min(18,cssW/(b[2]-b[0]+20)))));
 document.querySelector('#turnSel')?.addEventListener('click',()=>{const ops:Operation[]=list.map(ft=>{const a=bbox(ft),x=(a[0]+a[2])/2,z=(a[1]+a[3])/2;return {type:'update',id:ft.id,patch:{points:ft.points.map(p=>fine([x-(p[1]-z),z+(p[0]-x)])),...(ft.houseType?{houseType:ft.houseType,houseAngle:((ft.houseAngle??0)+90)%360}:{})}}});mutate(ops)});
 document.querySelector('#eraseSel')?.addEventListener('click',()=>setTool('erase'));
 document.querySelector('#deleteSel')?.addEventListener('click',deleteSelected);
 document.querySelector('#redrawLine')?.addEventListener('click',()=>{setTool(f.kind==='sidewalk'?'sidewalk':f.kind==='crosswalk'?'crosswalk':'road');redrawId=f.id;strokeWidth=path?.width??strokeWidth;el<HTMLInputElement>('toolWidth').value=String(strokeWidth);showToast(f.kind==='crosswalk'?'Bấm hai đầu để vẽ lại vạch.':'Vẽ tuyến thay thế, Enter để chốt.');});
}
function numeric(p:HTMLInputElement,fn:(n:number)=>void){if(!Number.isFinite(p.valueAsNumber)){showToast('Nhập một số hợp lệ.',true);return}fn(p.valueAsNumber)}
function mutate(ops:Operation[]){const applied=run(()=>editor?.apply(ops));if(applied)updatePrepared();return applied;}
function moveIds(ids:string[],dx:number,dz:number){if(Math.abs(dx)+Math.abs(dz)<.01)return;const ops:Operation[]=ids.flatMap(id=>{const f=byId.get(id);return f&&editable(f)?[{type:'update' as const,id,patch:{points:f.points.map(([x,z])=>[x+dx,z+dz] as Point)}}]:[]});if(ops.length)mutate(ops)}
function deleteSelected(){const ids=[...selected];if(ids.some(isAlexBoarding)){showToast('Nhà trọ Alex đang được giữ nguyên.',true);return;}if(ids.some(id=>{const f=byId.get(id);return f&&!editable(f);})){showToast('Nhóm có đối tượng giữ nguyên.',true);return}const ops:Operation[]=ids.map(id=>({type:'delete',id}));if(ops.length)mutate(ops)}
function focus(x:number,z:number,height?:number,newScale?:number){cx=x;cz=z;if(newScale)scale=newScale;el('coords').textContent='X '+x.toFixed(1)+' · Z '+z.toFixed(1);if(mode==='3d')view3d?.focus(x,z,height);redraw();}
function fit(){const [x0,z0,x1,z1]=snapshot?.bounds??[-620,-340,620,680];focus((x0+x1)/2,(z0+z1)/2,280,Math.min(cssW/(x1-x0+40),cssH/(z1-z0+40)));}
function zoom(v:number,middle?:Point){const a=middle?world(...middle):[cx,cz];scale=Math.max(.11,Math.min(45,scale*v));if(middle){const w=world(...middle);cx+=a[0]-w[0];cz+=a[1]-w[1]}redraw()}
async function modeSet(wanted:'2d'|'3d'){
 if(wanted===mode && (wanted==='2d'||!!view3d))return;
 if(wanted==='2d')closeBuildingInspection();
 const target:Point=[cx,cz];
 mode=wanted;el('mode2d').setAttribute('aria-pressed',String(wanted==='2d'));el('mode3d').setAttribute('aria-pressed',String(wanted==='3d'));
 gripDrag=undefined;endDrag=undefined;if(wanted==='3d')el('roadGrips').hidden=true;el('stage2d').hidden=wanted!=='2d';el('stage3d').hidden=wanted!=='3d';el('eye').hidden=wanted!=='3d';el('fly').hidden=wanted!=='3d';el('zoomIn').hidden=wanted==='3d';el('zoomOut').hidden=wanted==='3d';syncHelp();
 if(wanted==='3d'){if(!view3d){
  const boot=el('boot');boot.textContent='Đang mở cảnh 3D…';boot.hidden=false;try{
   view3d=createMapView3D(el('stage3d'),{onSelect:id=>setSelection(id),onMove:(id,dx,dz)=>moveIds([byId.get(id)?.owner??id],dx,dz),onDrawPoint:(x,z)=>addPoint([x,z]),
   onBuildingInspection:state=>{
    const messages={none:'Chọn công trình để soi tại chỗ.',loading:'Đang tải mẫu 3D…',model:'Mẫu thật · kéo để xoay',unlinked:'Nhà này chưa gắn mẫu; đang hiện khối tham chiếu.',unavailable:'Không tải được mẫu; giữ khối tham chiếu.'};
    el('inspectionStatus').textContent=messages[state.result];
   },onPlacementPreview:(x,z)=>{if(tool==='erase')return eraserPreview([x,z])??null;if(tool==='crosswalk')return crosswalkPreview([x,z]);if(!inCatalog())return null;const g=catalogPreview([x,z]);return g?{...g.preview,tint:g.valid?'#87e9b7':'#fb827e'}:null;},onViewPoint:(x,z)=>{cx=x;cz=z;el('coords').textContent='X '+x.toFixed(1)+' · Z '+z.toFixed(1)}})
  }catch(error){console.warn('[map-editor] 3D initialization failed',error);showToast('Không mở được cảnh 3D trên máy này. Bản nháp 2D vẫn còn nguyên.',true);await modeSet('2d');return}finally{boot.hidden=true}
 }
 sync3D();view3d?.focus(target[0],target[1],30);setInspectionTarget();
 }else redraw()
}
const roads=()=>raw.filter(f=>f.kind==='road'&&f.geometry==='line');
function closestRoad(p:Point){let best:ReturnType<typeof distSegment>&{r:Feature}|undefined;for(const r of roads())for(let i=1;i<r.points.length;i++){const d=distSegment(p,r.points[i-1],r.points[i]);if(!best||d.d<best.d)best={...d,r};}return best;}
function sidePoints(pt:Point[],side:number){return pt.map(p=>{const near=closestRoad(p);if(!near||near.d>26)return p;const norm=Math.hypot(near.dx,near.dy)||1;const offset=((near.r.width??8)+strokeWidth)/2;return fine(clampPoint([near.q[0]+side*near.dy*offset/norm,near.q[1]-side*near.dx*offset/norm]));});}
let redrawId:string|undefined;
function eraserPreview(p:Point):Feature|undefined {
 if(!points[0])return;
 const poly=eraserRectangle(points[0],p,strokeWidth);
 if(poly.length!==4)return;
 return {id:'__erase',kind:'sidewalk',geometry:'polygon',points:poly,tint:'#ff8d7b',label:'Tẩy vỉa hè'};
}
function eraseTo(p:Point) {
 if(!points.length){points=[p];pointer=p;syncHelp();redraw();return;}
 const g=eraserPreview(p);
 if(!g)return;
 const hit=active.some(f=>{
  if(f.kind!=='sidewalk'||f.geometry==='point')return false;
  const ring=f.geometry==='polygon'?f.points:bufferSidewalk(f.points,f.width??1.6);
  if(ring.length<3)return false;
  const parts=subtractCut(ring,g.points);return parts.length!==1||parts[0]!==ring;
 });
 if(!hit){showToast('Nét tẩy chưa chạm vỉa hè.',true);return;}
 const id='draft:sidewalk-erase:'+(crypto.randomUUID?.()??Date.now().toString(36));
 if(mutate([{type:'add',feature:{...g,id,sidewalkErase:true}}])){
  points=[];pointer=undefined;setSelection(null);syncHelp();redraw();view3d?.clearPlacement();showToast('Đã tẩy đoạn vỉa hè trong bản nháp.');
 }
}
function addPoint(p:Point){
 if(!editor||tool==='select')return;
 if(tool==='erase'){eraseTo(p);return;}
 if(inCatalog()){putHouse(p);return;}
 p=fine(clampPoint(p));
 if(tool==='road'&&snap)p=clampPoint(snapRoadPoint(p,raw,Math.min(4,12/scale),redrawId));
 if(points.length&&Math.hypot(points.at(-1)![0]-p[0],points.at(-1)![1]-p[1])<.12)return;
 points.push(p);
 if(tool==='crosswalk'&&points.length===2){
  if(Math.hypot(p[0]-points[0][0],p[1]-points[0][1])<MIN_CROSSWALK_LENGTH){points.pop();showToast('Hai đầu vạch cần cách nhau ít nhất 0,8 m.',true);}
  else finish();
 }else if(tool==='signal'||tool==='building'&&points.length===2)finish();
 syncHelp();sync3D();redraw();
}
function finish(){
 if(tool==='select'||tool==='erase'||!points.length||tool!=='signal'&&points.length<2)return;
 const kind:FeatureKind=tool==='curb'?'sidewalk':tool;
 const geom=tool==='signal'?'point':tool==='building'?'polygon':'line';
 let p=points.slice();
 if(tool==='building'){const[a,b]=p;if(Math.abs(a[0]-b[0])<1||Math.abs(a[1]-b[1])<1){showToast('Chọn ô chân nhà ít nhất 1 × 1 m.',true);return;}p=[a,[b[0],a[1]],b,[a[0],b[1]]]}
 const batch=tool==='sidewalk'&&opposite!=='free'?(opposite==='both'?[sidePoints(p,1),sidePoints(p,-1)]:[sidePoints(p,opposite==='left'?1:-1)]):[p];
 const nextId='draft:'+kind+':'+(crypto.randomUUID?.()??Date.now().toString(36));
 let ops:Operation[];
 if(redrawId&&byId.has(redrawId)){ops=[{type:'update',id:redrawId,patch:{geometry:geom,points:batch[0],width:strokeWidth}}]}
 else{ops=batch.map((pts,i)=>{const f:Feature={id:nextId+':'+i,kind,geometry:geom,points:pts,label:tool==='curb'?'Lối xe vào · hạ vỉa':labels[kind]+' · mới',...(geom==='polygon'?{height:6}:{width:strokeWidth})};if(tool==='curb')(f as Feature&{curbCut?:boolean}).curbCut=true;return {type:'add',feature:f}})}
 if(mutate(ops)){const id=redrawId??nextId+':0';points=[];pointer=undefined;redrawId=undefined;if(tool==='crosswalk')setTool('select');setSelection(id);syncHelp();showToast('Đã cập nhật bản nháp.');}
}
type Drag={kind:'pan'|'move';sx:number;sy:number;initialX:number;initialZ:number;dx:number;dz:number;revision:number;pointerId:number};
let drag:Drag|undefined;
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 const x=e.offsetX,y=e.offsetY,p=world(x,y);
 canvas.focus({preventScroll:true});
 if(e.button===2||e.button===1||heldSpace){e.preventDefault();canvas.setPointerCapture(e.pointerId);drag={kind:'pan',sx:x,sy:y,initialX:cx,initialZ:cz,dx:0,dz:0,revision:selectionRevision,pointerId:e.pointerId};return;}
 if(e.button!==0)return;
 if(tool!=='select'){
  const existing=inCatalog()?hitAt(p):null;
  if(existing?.kind==='building'){setTool('select');}
  else{addPoint(p);return;}
 }
 const f=hitAt(p);if(!selected.has(f?.id??'')||e.shiftKey)setSelection(f?.id??null,e.shiftKey);
 if(f&&editable(f)&&selected.has(f.id)){canvas.setPointerCapture(e.pointerId);drag={kind:'move',sx:x,sy:y,initialX:cx,initialZ:cz,dx:0,dz:0,revision:selectionRevision,pointerId:e.pointerId}}
 else if(!f&&!e.shiftKey){canvas.setPointerCapture(e.pointerId);drag={kind:'pan',sx:x,sy:y,initialX:cx,initialZ:cz,dx:0,dz:0,revision:selectionRevision,pointerId:e.pointerId};}
});
canvas.addEventListener('pointermove',e=>{
 const x=e.offsetX,y=e.offsetY,p=world(x,y);el('coords').textContent='X '+p[0].toFixed(1)+' · Z '+p[1].toFixed(1);
 if(drag?.pointerId===e.pointerId){if(drag.kind==='pan'){cx=drag.initialX-(x-drag.sx)/scale;cz=drag.initialZ-(y-drag.sy)/scale}else{drag.dx=(x-drag.sx)/scale;drag.dz=(y-drag.sy)/scale;}redraw();return}
 if(inCatalog()){housePoint=p;redraw();return;}
 if(tool!=='select'&&points.length){pointer=p;redraw()}
});
canvas.addEventListener('pointerleave',()=>{housePoint=undefined;redraw()});
canvas.addEventListener('pointerup',e=>{if(drag?.pointerId!==e.pointerId)return;const p=drag;drag=undefined;if(p.kind==='move'&&p.revision===selectionRevision)moveIds([...selected],p.dx,p.dz);redraw()});
canvas.addEventListener('pointercancel',()=>{drag=undefined;redraw()});
canvas.addEventListener('dblclick',()=>{if(tool!=='select')finish()});
function coordsFromClient(x:number,y:number):Point{
 const r=canvas.getBoundingClientRect();
 return [x-r.left,y-r.top];
}
function pointerAfterViewChange(p:Point){
 const w=world(...p);
 el('coords').textContent='X '+w[0].toFixed(1)+' · Z '+w[1].toFixed(1);
 if(inCatalog())housePoint=w;
 else if(tool!=='select'&&points.length)pointer=w;
}
bindTrackpadZoom(window,(factor,x,y)=>{
 if(drag||gripDrag||endDrag||referenceView.open)return;
 if(mode==='3d'){view3d?.pinchZoom(factor);return;}
 const p=typeof x==='number'&&typeof y==='number'?coordsFromClient(x,y):undefined;
 const anchor:Point=p&&p[0]>=0&&p[0]<=cssW&&p[1]>=0&&p[1]<=cssH?p:[cssW/2,cssH/2];
 zoom(factor,anchor);pointerAfterViewChange(anchor);
});
canvas.addEventListener('wheel',e=>{
 if(mode!=='2d')return;
 e.preventDefault();
 if(drag||gripDrag||endDrag)return;
 const anchor=coordsFromClient(e.clientX,e.clientY);
 const unit=e.deltaMode===1?16:e.deltaMode===2?cssH:1;
 const x=e.shiftKey&&e.deltaX===0?e.deltaY:e.deltaX;
 const y=e.shiftKey&&e.deltaX===0?0:e.deltaY;
 cx+=x*unit/scale;cz+=y*unit/scale;redraw();
 pointerAfterViewChange(anchor);
},{passive:false});
window.addEventListener('keydown',e=>{
 if((e.target as HTMLElement)?.matches('input,select,textarea,[contenteditable]'))return;
 if(e.code==='Space'&&mode==='2d'){e.preventDefault();heldSpace=true}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();history(e.shiftKey);return}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save();return}
 if(e.key.toLowerCase()==='f'&&inCatalog()&&!e.metaKey&&!e.ctrlKey){e.preventDefault();angleHouse();return;}
 if(e.key==='Enter')finish();
 if(e.key==='Escape'&&(gripDrag||endDrag)){gripDrag=undefined;endDrag=undefined;redraw();return;}
 if(e.key==='Escape'&&inCatalog()){setTool('select');return;}
 if(e.key==='Escape'){points=[];pointer=undefined;redrawId=undefined;syncHelp();sync3D();redraw();}
 if(['Delete','Backspace'].includes(e.key)){e.preventDefault();deleteSelected();}
 if(mode==='2d'){const t=toolList.find(t=>t.short.toLowerCase()===e.key.toLowerCase());if(t&&!e.metaKey&&!e.ctrlKey){redrawId=undefined;setTool(t.key);}}
});
window.addEventListener('keyup',e=>{if(e.code==='Space')heldSpace=false});
window.addEventListener('blur',()=>{heldSpace=false;drag=undefined;gripDrag=undefined;endDrag=undefined;redraw()});
function history(redo=false){const done=run(()=>redo?editor?.redo():editor?.undo());if(done)updatePrepared()}
function save(){if(!editor)return;run(()=>{editor!.save();showToast('Đã lưu nháp trên trình duyệt này.')});}
function exportJson(){if(!editor)return;run(()=>{const link=document.createElement('a');const href=URL.createObjectURL(new Blob([editor!.exportDraft()],{type:'application/json'}));link.href=href;link.download='SCAMMAZE-v2-ban-nhap.json';link.click();window.setTimeout(()=>URL.revokeObjectURL(href),1000);showToast('Đã xuất dữ liệu thay đổi, không đổi repo.');});}
el('save').onclick=save;el('export').onclick=exportJson;el('import').onclick=()=>el<HTMLInputElement>('infile').click();
el<HTMLInputElement>('infile').addEventListener('change',async e=>{const input=e.currentTarget as HTMLInputElement;const file=input.files?.[0];if(!file||!editor)return;if(file.size>3_000_000){showToast('Bản nháp vượt quá 3 MB.',true);input.value='';return}const txt=await file.text();const ok=run(()=>editor?.importDraft(txt));if(ok!==undefined){updatePrepared();showToast(editor.protectedImportCount?'Đã mở nháp và giữ nguyên nhà trọ Alex.':'Đã mở bản nháp cùng phiên bản v2.');}input.value='';});
el('panel').onclick=()=>shell.classList.toggle('fold');
el('reset').onclick=()=>{if(editor?.isDirty&&window.confirm('Xóa toàn bộ thay đổi của bản nháp?')){editor.reset();updatePrepared();save();}};
el('undo').onclick=()=>history();el('redo').onclick=()=>history(true);
el('mode2d').onclick=()=>void modeSet('2d');el('mode3d').onclick=()=>void modeSet('3d');
el('finish').onclick=finish;el('cancel').onclick=()=>{points=[];pointer=undefined;redrawId=undefined;syncHelp();redraw()};
const referenceView=el<HTMLDialogElement>('referenceView');
el('inspectBuildings').onclick=()=>inspecting?closeBuildingInspection():void openBuildingInspection();
el('leaveInspection').onclick=closeBuildingInspection;
el('inspectSolo').onclick=()=>{isolateHouse=!isolateHouse;view3d?.setHouseIsolation(isolateHouse);updateInspectionControls()};
el('inspectLeft').onclick=()=>view3d?.rotateBuildingInspection('left');
el('inspectRight').onclick=()=>view3d?.rotateBuildingInspection('right');
el('inspectCloser').onclick=()=>view3d?.zoomBuildingInspection(.84);
el('inspectFarther').onclick=()=>view3d?.zoomBuildingInspection(1.19);
el<HTMLSelectElement>('inspectionTarget').onchange=e=>setSelection((e.currentTarget as HTMLSelectElement).value||null);
el('gameRef').onclick=()=>{el<HTMLImageElement>('referenceImage').src=new URL('./game-reference/pasteur.jpg',document.baseURI).href;referenceView.showModal();};
el('referenceClose').onclick=()=>referenceView.close();
el('home').onclick=fit;el('pasteur').onclick=()=>focus(6,112,26,5.5);el('market').onclick=()=>focus(-53,-105,38,3.4);
el('zoomIn').onclick=()=>zoom(1.35);el('zoomOut').onclick=()=>zoom(1/1.35);el('eye').onclick=()=>focus(cx,cz,1.7);el('fly').onclick=()=>focus(cx,cz,32);
document.querySelectorAll<HTMLButtonElement>('.tool').forEach(b=>b.onclick=()=>{redrawId=undefined;setTool(b.dataset.tool as Tool)});
document.querySelectorAll<HTMLInputElement>('[data-layer]').forEach(a=>a.onchange=()=>{const l=a.dataset.layer as FeatureKind;if(a.checked)visible.add(l);else visible.delete(l);updatePrepared()});
el<HTMLInputElement>('placeNames').onchange=e=>{showPlaceNames=(e.currentTarget as HTMLInputElement).checked;redraw();};
const search=el<HTMLInputElement>('search'), results=el('results');
const norm=(x:string)=>x.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/đ/g,'d');
search.oninput=()=>{results.replaceChildren();const q=norm(search.value.trim());results.hidden=q.length<2;if(results.hidden)return;
 const named=places.filter(p=>norm(p.name).includes(q)).slice(0,5);
 for(const p of named){
  const b=document.createElement('button');const s=document.createElement('small');b.textContent=p.name;s.textContent=p.area?'Khu vực':'Địa điểm';b.append(s);
  b.onclick=()=>{setSelection(p.featureId??null);focus(...p.at,26,p.area?1.7:4.8);results.hidden=true;search.value=p.name;};results.append(b);
 }
 const placeNames=new Set(named.map(p=>p.name));
 const matches=raw.filter(f=>!f.owner&&!placeNames.has(f.label)&&(norm(f.label).includes(q)||norm(f.id).includes(q))).sort((a,b)=>Number(a.locked)-Number(b.locked)).slice(0,12-named.length);
 if(!matches.length&&!named.length){const p=document.createElement('small');p.textContent='Không tìm thấy';p.style.padding='8px';results.append(p)}
 for(const f of matches){const b=document.createElement('button');const s=document.createElement('small');b.textContent=f.label||f.id;s.textContent=labels[f.kind]+' · '+f.id;b.append(s);b.onclick=()=>{const p=bbox(f);setSelection(f.id);focus((p[0]+p[2])/2,(p[1]+p[3])/2,26,Math.max(.4,Math.min(12,cssW/(p[2]-p[0]+28))));results.hidden=true;search.value=f.label;};results.append(b);}
};
search.onkeydown=e=>{if(e.key==='Enter'){results.querySelector('button')?.click();}if(e.key==='Escape'){results.hidden=true;search.blur();}};
document.addEventListener('click',e=>{if(!(e.target as HTMLElement).closest('.search'))results.hidden=true});
if(innerWidth<661)shell.classList.add('fold');
setTool('select');
void(async()=>{
 try {
  const response=await fetch(new URL('./map-editor/saigon-v2.json',document.baseURI));if(!response.ok)throw Error('Không tải được dữ liệu hình học v2.');
  snapshot=await response.json() as Snapshot;editor=new DraftEditor(withNativePropHandles(snapshot));places=mapPlaces(snapshot.features);gameHouseLooks=supportedGameLooks(snapshot.features);
  try {
    // Even an intentionally cleared local draft takes precedence. Never
    // replace browser storage on boot, or write to the hashed base.
    if (localStorage.getItem(editor.storageKey) === null && snapshot.base === approvedCityPlan.base)
      editor.importDraft(approvedEditorDraft());
    else editor.load();
    if(editor.protectedImportCount)showToast('Đã giữ các chỉnh sửa khác và trả nhà trọ Alex về gốc.');
  } catch {showToast('Bản nháp cũ không khớp nền này; giữ nguyên file cũ.',true)}
  el('boot').hidden=true;el('base').textContent='v2 · '+snapshot.base.slice(0,7)+' · '+snapshot.features.length+' đối tượng';updatePrepared();
 }catch(error){const boot=el('boot');boot.textContent=error instanceof Error?error.message:'Không mở được bộ dữ liệu.';boot.dataset.error='true'}
})();
