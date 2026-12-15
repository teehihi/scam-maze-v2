import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { draftWallImages } from './draftWallImages';
import { HOUSES, isHouseType } from '../map-editor/houses';
import { crosswalkStripes } from '../map-editor/crosswalk';
import type { City, CityRect } from './cityGen';
import approvedLayoutJson from './saigonMap741.json?raw';
import { isAlexDraftStreetFrontage, makeDraftStreetFinish } from './draftStreetFinish';
import { draftHouseVisual } from './draftHouseSet';
import type { AlexSun } from './draftAlexSun';
import { footprintBounds, type DraftCityPlan } from './draftCityPlan';

/** The approved v2 city is built in. Only a flagged dev review can override it. */
const approvedMap = JSON.parse(approvedLayoutJson) as DraftCityPlan;
const payloads = import.meta.glob<DraftCityPlan>('./draftCityPayload.local.json', { eager: true, import: 'default' });
const currentSearch = () => typeof location === 'undefined' ? '' : location.search;

/** Editor house selections are authoritative. Alternate models are review-only. */
export const previewStreetHouseVariants = (search = currentSearch()) =>
 new URLSearchParams(search).get('hy3dStreets') === '1';

export function activeSaigonMap(search = currentSearch()): DraftCityPlan | undefined {
 const params = new URLSearchParams(search);
 if (params.get('map') === 'base') return undefined;
 const canReview = import.meta.env.VITE_SCAMMAZE_DRAFT_REVIEW === '1' && params.get('draftReview') === '1';
 return (canReview ? payloads['./draftCityPayload.local.json'] : undefined) ?? approvedMap;
}

/** A moved/deleted authored crossing supersedes the original paint, not neighboring road markings. */
export function replacesNativeCrosswalkPaint(id: string, search = currentSearch()): boolean {
 return activeSaigonMap(search)?.edits.some(e=>e.id===`crosswalk:${id}`&&e.before?.kind==='crosswalk') ?? false;
}

// This annex is intentionally independent of the approved city: it overlaps old district scenery.
export function showBinhTayAnnexTest(search = currentSearch()): boolean {
 const params = new URLSearchParams(search);
 return import.meta.env.VITE_SCAMMAZE_DRAFT_REVIEW === '1' &&
   params.get('map') !== 'base' && params.get('draftReview') === '1' && params.get('marketAnnex') === '1';
}

export const rectMatches=(a:CityRect,b:CityRect,t=.05)=>Math.max(
 Math.abs(a.x0-b.x0),Math.abs(a.x1-b.x1),Math.abs(a.z0-b.z0),Math.abs(a.z1-b.z1))<t;

const nativePlotCache = new WeakMap<DraftCityPlan, { edit:DraftCityPlan['edits'][number]; rect:CityRect }[]>();
export function findDraftNativePlot(rect:CityRect){
 const plan=activeSaigonMap();
 if(!plan)return undefined;
 let targets=nativePlotCache.get(plan);
 if(!targets){
  targets=plan.edits.flatMap(edit=>edit.before?.kind==='building'&&edit.id.startsWith('base:building:')
    ?[{edit,rect:footprintBounds(edit.before.points)}]:[]);
  nativePlotCache.set(plan,targets);
 }
 return targets.find(target=>rectMatches(target.rect,rect))?.edit;
}
export function flagDraftNativePlot(group:T.Group,id:string){group.userData.draftNativePlot=id;}

/** Match native objects conservatively; unresolved authored assets are reported rather than hiding a whole block. */
export function editDraftNativeHouses(roots:T.Object3D[],plan:DraftCityPlan){
 const targets=plan.edits.filter(e=>e.before?.kind==='building'&&e.id.startsWith('base:building:'))
  .map(e=>({e,rect:footprintBounds(e.before!.points)}));
 const tagged=new Map<string,T.Object3D[]>();
 const choices=new Map<string,{object:T.Object3D;box:T.Box3;error:number}>();
 for(const root of roots){
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
   const tag=o.userData.draftNativePlot;
   if(typeof tag==='string'){const list=tagged.get(tag)??[];list.push(o);tagged.set(tag,list);return;}
   if(o===root||(!(o instanceof T.Mesh)&&!(o instanceof T.Group))||o instanceof T.InstancedMesh)return;
   const box=new T.Box3().setFromObject(o);
   if(!Number.isFinite(box.min.x)||box.min.y<-.5||box.min.y>1||box.max.y-box.min.y<2.6)return;
   const r={x0:box.min.x,x1:box.max.x,z0:box.min.z,z1:box.max.z};
   if(r.x1-r.x0<2.4||r.z1-r.z0<2.4)return;
   for(const {e,rect} of targets){
    if(!rectMatches(rect,r,.36))continue;
    const error=Math.abs(rect.x0-r.x0)+Math.abs(rect.x1-r.x1)+Math.abs(rect.z0-r.z0)+Math.abs(rect.z1-r.z1)
      +(o instanceof T.Mesh ? .12 : 0);
    if(error<(choices.get(e.id)?.error??Infinity))choices.set(e.id,{object:o,box,error});
   }
  });
 }
 const restore:(()=>void)[]=[], matched=new Set<string>();
 const used=new Set<T.Object3D>();
 const patches:{old:CityRect;next?:CityRect}[]=[];
 for(const {e,rect} of targets){
  const match=choices.get(e.id);
  const objects=tagged.get(e.id)??(match?[match.object]:[]);
  const usable=objects.filter(o=>!used.has(o));
  if(!usable.length)continue;
  matched.add(e.id);
  const next=e.after?footprintBounds(e.after.points):undefined;
  for(const o of usable){
   const saved=o.position.clone(), visible=o.visible;
   used.add(o);
   if(next&&o.parent){
    const dx=(next.x0+next.x1-rect.x0-rect.x1)/2,dz=(next.z0+next.z1-rect.z0-rect.z1)/2;
    const world=o.getWorldPosition(new T.Vector3()).add(new T.Vector3(dx,0,dz));
    o.position.copy(o.parent.worldToLocal(world));o.updateMatrix();
   }else{o.visible=false;}
   restore.push(()=>{o.position.copy(saved);o.updateMatrix();o.visible=visible;});
  }
  patches.push({old:rect,next});
 }
 return {matched,patches,dispose:()=>restore.reverse().forEach(fn=>fn())};
}

const markMaterial=()=>new T.MeshStandardMaterial({color:'#dccda5',roughness:.86,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});

export function mountDraftDetails(root:T.Object3D,plan:DraftCityPlan,positions:((x:number,z:number)=>number), localLight?: {city:Pick<City,"buildings"|"props">;night:()=>number;sun?:AlexSun}){
 const group=new T.Group();group.name='saigon-draft-review-details';root.add(group);
 const walls=draftWallImages();
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register(walls.register);
 const templates=new Map<string,Promise<T.Object3D>>();
 const assetUrls=import.meta.glob<string>('../../../map-editor-assets/houses/*.glb',{eager:true,query:'?url',import:'default'});
 const loaded:string[]=[],failed:string[]=[],pending:Promise<void>[]=[];
 const visualModels: Record<string,string> = {};
 const newHouses = previewStreetHouseVariants();
 const loadTemplate=(url:string)=>{
  let pending=templates.get(url);
  if(!pending){pending=loader.loadAsync(url).then(x=>x.scene);templates.set(url,pending);}
  return pending;
 };
 let disposed=false;
 const finish=localLight&&makeDraftStreetFinish(localLight.city.buildings,localLight.city.props,localLight.night,localLight.sun, new URLSearchParams(window.location.search).get('alexReflection')!=='single');
 // Group the original stripe transforms by block. Keep the surveyed height
 // and width of each landing, including grades on the canal approaches.
 const crossings:T.InstancedMesh<T.PlaneGeometry,T.MeshStandardMaterial>[]=[];
 const stripeTiles=new Map<string,T.Matrix4[]>();
 const stripe=new T.Object3D();
 stripe.rotation.order='YXZ';
 const pole=new T.MeshStandardMaterial({color:'#77756c',roughness:.73,metalness:.35});
 const housing=new T.MeshStandardMaterial({color:'#272b25',roughness:.82});
 const lit=new T.MeshStandardMaterial({color:'#bd3430',emissive:'#b10907',emissiveIntensity:.37});
 const shade=new T.MeshStandardMaterial({color:'#36372a',roughness:1});
 const solids:CityRect[]=[];
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material)=>{
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);return m;
 };
 for(const {after:f,before} of plan.edits){
  if(!f)continue;
  if(f.kind==='crosswalk'&&f.geometry==='line'){
   for(const [a,b] of crosswalkStripes(f.points)){
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,dx=b[0]-a[0],dz=b[1]-a[1];
    const tile=Math.floor(x/48)+','+Math.floor(z/48);
    if(!stripeTiles.has(tile))stripeTiles.set(tile,[]);
    stripe.scale.set(Math.hypot(dx,dz),f.width??2.8,1);
    stripe.rotation.set(-Math.PI/2,-Math.atan2(dz,dx),0);
    stripe.position.set(x,.025+positions(x,z),z);
    stripe.updateMatrix();
    stripeTiles.get(tile)!.push(stripe.matrix.clone());
   }
  }
  if(f.kind==='signal'&&f.geometry==='point'&&!before){
   const [x,z]=f.points[0],m=new T.Group();m.name=f.id;
   m.position.set(x,.13+positions(x,z),z);
   const nearby=plan.edits.flatMap(e=>e.after?.kind==='crosswalk'?[e.after]:[]).map(c=>{
    const [a,b]=[c.points[0],c.points.at(-1)!];return {cx:(a[0]+b[0])/2,cz:(a[1]+b[1])/2};
   }).sort((a,b)=>Math.hypot(a.cx-x,a.cz-z)-Math.hypot(b.cx-x,b.cz-z))[0];
   if(nearby)m.rotation.y=Math.atan2(nearby.cx-x,nearby.cz-z);
   m.add(box(0,1.72,0,.13,3.44,.13,pole),box(0,.15,0,.26,.3,.26,pole),
     box(0,3.04,.06,.26,.66,.23,housing),box(0,3.24,.187,.13,.13,.03,lit),
     box(0,3.04,.187,.13,.13,.03,shade),box(0,2.84,.187,.13,.13,.03,shade));
   group.add(m);solids.push({x0:x-.14,x1:x+.14,z0:z-.14,z1:z+.14});
  }
  if(f.kind!=='building'||before||!isHouseType(f.houseType))continue;
  const spec=HOUSES[f.houseType],bounds=footprintBounds(f.points);
  const centerX=f.points.reduce((s,p)=>s+p[0],0)/f.points.length,centerZ=f.points.reduce((s,p)=>s+p[1],0)/f.points.length;
  const template=assetUrls['../../../map-editor-assets/houses/'+f.houseType+'.glb'];
  const choice=draftHouseVisual(f,newHouses);
  const replacement=choice&&assetUrls['../../../map-editor-assets/houses/'+choice.model+'.glb'];
  if(!template){failed.push(f.id);continue;}
  const place=new T.Group();place.name='draft-game-house:'+f.id;
  place.position.set(centerX,.012+positions(centerX,centerZ),centerZ);
  // Match the Map Editor's GLB facing convention, without modifying the saved footprint.
  place.rotation.y=Math.PI-(f.houseAngle??0)*Math.PI/180;
  const fill=box(0,(f.height??spec.h)/2,0,spec.w,f.height??spec.h,spec.d,new T.MeshStandardMaterial({color:spec.color,roughness:.92}));
  place.add(fill);group.add(place);solids.push(bounds);
  const original=()=>loadTemplate(template).then(asset=>({asset,key:f.houseType, height:f.height??spec.h}));
  const load=replacement&&choice
    ? loadTemplate(replacement).then(asset=>({asset,key:choice.model,height:choice.visualHeight??f.height??spec.h}),original)
    : original();
  pending.push(load.then(({asset,key,height})=>{
   if(disposed)return;
   const model=asset.clone(true), a=new T.Box3().setFromObject(model,true), size=a.getSize(new T.Vector3()),center=a.getCenter(new T.Vector3());
   if(Math.min(size.x,size.y,size.z)<.01)throw new Error('empty building');
   model.position.sub(new T.Vector3(center.x,a.min.y,center.z));
   const scale=new T.Group();scale.scale.set(spec.w/size.x,height/size.y,spec.d/size.z);scale.add(model);
   model.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;if(isAlexDraftStreetFrontage(centerX,centerZ))finish?.apply(o,place.position.y,centerZ,key);}});
   fill.removeFromParent();fill.geometry.dispose();(fill.material as T.Material).dispose();place.add(scale);
   loaded.push(f.id);
   if(key)visualModels[f.id]=key;
  }).catch(()=>{failed.push(f.id);}));
 }
 const releaseTemplates=()=>{walls.release();templates.clear();};
 if(stripeTiles.size){
  const geometry=new T.PlaneGeometry(), paint=markMaterial();
  for(const [tile,transforms] of stripeTiles){
   const batch=new T.InstancedMesh(geometry,paint,transforms.length);
   batch.name="approved-crosswalk:"+tile;
   transforms.forEach((matrix,index)=>batch.setMatrixAt(index,matrix));
   batch.receiveShadow=true;
   batch.computeBoundingSphere();
   crossings.push(batch);
   group.add(batch);
  }
 }
 // The editor can render these meshes without the city. In gameplay the
 // street layer lends its paint and shadow field to the loaded details.
 let ownPaint:T.MeshStandardMaterial|undefined=crossings[0]?.material;
 const bindStreet=(layer:{
  streetLighting?: Pick<import("./streetIrradiance").StreetIrradiance,"receiveFacade">;
  crossingPaint?: T.MeshStandardMaterial;
 })=>{
  if(disposed)return;
  finish?.bindStreet(layer.streetLighting);
  if(!layer.crossingPaint)return;
  for(const stripe of crossings)stripe.material=layer.crossingPaint;
  ownPaint?.dispose();
  ownPaint=undefined;
 };
 const ready=Promise.all(pending).finally(releaseTemplates);
 return {solids,loaded,failed,visualModels,ready,bindStreet,stop:()=>{disposed=true;releaseTemplates();finish?.dispose();}};
}
