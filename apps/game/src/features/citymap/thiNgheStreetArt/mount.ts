import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {browserFrameWork} from '../../../game/world/streaming/frameWorkQueue';
import {cafeLightMix} from './cafeMaterials';
import {frontage,preparePlaster} from './models';
import {thiNgheFront,type RowSite} from './plan';
import {selectDetailedFrontages,THI_NGHE_FRONTAGE_LOD} from './residency';

const PLASTER_PREFETCH_METERS=THI_NGHE_FRONTAGE_LOD.acquireM+30;

export function mountThiNgheStreetArt(root:T.Group,sites:readonly RowSite[],fallback:ReadonlyMap<string,T.Group>){
 if(!sites.length)return undefined;
 const matte=new T.MeshStandardMaterial({roughness:.88,vertexColors:true});
 const metal=new T.MeshStandardMaterial({roughness:.60,metalness:.27,vertexColors:true});
 const rows=new Map<string,{site:RowSite;art:T.Group;legacy:T.Group;lamps:T.MeshStandardMaterial[]}>();
 const centers=sites.filter(s=>fallback.has(s.lot.id)).map(site=>({site,id:site.id,x:(site.lot.x0+site.lot.x1)/2,z:(site.lot.z0+site.lot.z1)/2}));
 let previous:ReadonlySet<string>=new Set();
 let ready=false,disposed=false,loading=false;
 let cancelBuild:(()=>void)|undefined;
 // Build one material batch per opaque row (not one mesh per window or shop prop).
 // Glass remains split by individual building, so it can sort against its neighbors.
 const mountRow=(site:RowSite)=>{
   const {lot,kinds}=site,legacy=fallback.get(lot.id);
   if(!legacy)return;
   const art=new T.Group();art.name=site.id;
   const langs=lot.facing==='s'||lot.facing==='n';
   const wd=((langs?lot.x1-lot.x0:lot.z1-lot.z0)-.018)/kinds.length;
   const d=(langs?lot.z1-lot.z0:lot.x1-lot.x0);
   const rot=lot.facing==='s'?0:lot.facing==='n'?Math.PI:lot.facing==='e'?Math.PI/2:-Math.PI/2;
   const swapped=lot.facing==='e'||lot.facing==='n';
   const buckets=new Map<T.Material,{geometry:T.BufferGeometry;shadow:boolean}[]>();
   const keyByLamp: T.MeshStandardMaterial[]=[];
   for(const [i,kind] of kinds.entries()){
     const variant=frontage(kind,false,kind===0,kind===0||kind===1||i%2===0);
     const [x,z]=thiNgheFront(lot,lot.facing,((swapped?kinds.length-1-i:i)+.5)/kinds.length,0);
     variant.group.updateMatrixWorld(true);
     const depth=d/7, sx=(wd-.012)/variant.width;
     variant.group.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      const original=o.geometry as T.BufferGeometry, g=original.index?original.toNonIndexed():original.clone();
      if(!g.getAttribute('normal'))g.computeVertexNormals();
      if(!g.getAttribute('uv'))g.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*g.getAttribute('position').count),2));
      g.applyMatrix4(o.matrixWorld);
      const a=g.getAttribute('position'),normal=g.getAttribute('normal'),n=new T.Vector3();
      for(let j=0;j<a.count;j++){
       const lz=a.getZ(j)-3.5;
       a.setXYZ(j,a.getX(j)*sx,a.getY(j),lz<=0?lz*depth:lz*.60);
       n.set(normal.getX(j)/sx,normal.getY(j),normal.getZ(j)/(lz<=0?depth:.60)).normalize();
       normal.setXYZ(j,n.x,n.y,n.z);
      }
      g.rotateY(rot);g.translate(x,0,z);
      const material=o.material as T.MeshStandardMaterial;
      let mat:T.Material=material;
      // Larger population reuses opaque paint and metal batches. Baked UV maps, foliage,
      // signs, glass and lamps keep their authored material properties.
      if(!material.map&&!material.transparent&&material.side===T.FrontSide&&
          material.name!=='thi-nghe-street-lamp'&&!material.vertexColors){
       const colors=new Float32Array(a.count*3), c=material.color;
       for(let j=0;j<a.count;j++)colors.set([c.r,c.g,c.b],j*3);
       g.setAttribute('color',new T.BufferAttribute(colors,3));
       mat=material.metalness>.12?metal:matte;
      }
      // Decorative lights receive no shadows, and alpha panes remain individually sorted.
      if(mat.name==='thi-nghe-street-lamp')keyByLamp.push(mat as T.MeshStandardMaterial);
      if(mat.transparent||mat.name==='thi-nghe-street-lamp'){
       const mesh=new T.Mesh(g,mat);mesh.castShadow=false;mesh.receiveShadow=false;art.add(mesh);
      }else{
       const bucket=buckets.get(mat)??[];bucket.push({geometry:g,shadow:o.castShadow});
       buckets.set(mat,bucket);
      }
      original.dispose();
     });
   }
   for(const [m,items] of buckets){
    const geom=mergeGeometries(items.map(a=>a.geometry),false);items.forEach(a=>a.geometry.dispose());
    if(geom){const mesh=new T.Mesh(geom,m);mesh.castShadow=items.some(a=>a.shadow);mesh.receiveShadow=true;art.add(mesh);}
   }
   art.visible=false;root.add(art);
   rows.set(site.id,{site,art,legacy,lamps:keyByLamp});
 };
 return {
  update(x:number,z:number,nightFactor:number){
   if(disposed)return;
   if(!ready){
    if(!loading&&centers.some(s=>(s.x-x)**2+(s.z-z)**2<PLASTER_PREFETCH_METERS**2)){
     loading=true;
     void preparePlaster().catch(()=>{}).then(()=>{if(!disposed)ready=true;});
    }
    return;
   }
   cafeLightMix.value=T.MathUtils.smoothstep(nightFactor,.12,.76);
   const wanted=selectDetailedFrontages(centers,x,z,previous);
   previous=new Set(wanted.map(s=>s.id));
   // At most one queued row per city. Recheck priority when the shared post-paint
   // queue runs, so movement or a teleport cannot build stale off-screen rows.
   if(!cancelBuild&&wanted.some(s=>!rows.has(s.id))){
    cancelBuild=browserFrameWork.enqueue('hydrate',()=>{
     cancelBuild=undefined;
     if(disposed)return;
     const id=[...previous].find(id=>!rows.has(id));
     const found=centers.find(s=>s.id===id);
     if(found)mountRow(found.site);
    });
   }
   for(const [id,row] of rows){
    const visible=previous.has(id);
    row.art.visible=visible;row.legacy.visible=!visible;
    if(visible)for(const o of row.lamps)o.emissiveIntensity=.10+Math.max(0,nightFactor)*1.45;
   }
  },
  stop(){
   disposed=true;cancelBuild?.();cancelBuild=undefined;for(const row of rows.values()){row.legacy.visible=true;row.art.removeFromParent();
    row.art.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const m=o.material as T.MeshStandardMaterial;if(m.userData.rowOwned){m.map?.dispose();m.dispose();}}});
   }rows.clear();matte.dispose();metal.dispose();
  },
 };
}
