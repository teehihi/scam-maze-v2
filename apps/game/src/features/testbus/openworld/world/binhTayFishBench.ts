import * as T from "three";
import { material, random, batch } from "../simulation/scene-kit";
import { BINH_TAY_ANNEX_DATUM } from "./binhTayExpansionPlan";

export const FISH_SORT_BENCH = { x:-32.08, z:-77.55, w:.57, d:.80, top:.735 } as const;
const GROUND=BINH_TAY_ANNEX_DATUM;

export function buildFishSortingBench(catchGroup = new T.Group()) {
  const f=FISH_SORT_BENCH;
  const group=new T.Group();
  group.name="BinhTay-sort-workbench";
  group.position.set(f.x,f.top,f.z);
  const frame=material(0x515550,.87,.15), top=material(0x747b70,.83,.18);
  const red=material(0x754139,.92), hardware=material(0x97988a,.78,.14);
  const dark=material(0x525c51,.90), seafood=[material(0x857a68,.87),material(0x999383,.84),material(0xb39a84,.87)];
  catchGroup.name="BinhTay-sorting-catch";
  const mesh=(geom:T.BufferGeometry,finish:T.Material,x:number,y:number,z:number,r=0,parent=group)=>{
    const obj=new T.Mesh(geom,finish);
    obj.position.set(x,y,z);
    obj.rotation.y=r;
    obj.receiveShadow=true;
    parent.add(obj);
  };
  const b=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z);
  b(0,-.017,0,f.w,.032,f.d,top);
  for(const x of [-.233,.233])for(const z of [-.35,.35])
    b(x,(GROUND-f.top-.13)/2,z,.028,f.top-GROUND-.05,.029,frame);
  for(const x of [-.25,.25])b(x,-.21,0,.029,.027,.73,frame);
  const plate=new T.LatheGeometry([
    [0,0],[.121,0],[.188,.033],[.195,.064],[.186,.07],[.182,.063],[.176,.045],[.128,.011],[0,.011],
  ].map(([r,h])=>new T.Vector2(r,h)),22);
  for(const [i,z] of [-.194,.215].entries()){
    mesh(plate,i?hardware:red,.005,.003,z,.6+i);
    mesh(new T.CylinderGeometry(.133,.128,.007,18),dark,.005,.022,z);
  }
  const rng=random(2709);
  for(let k=0;k<49;k++){
    const a=k*2.39996,r=.133*Math.sqrt((k+.25)/49),cx=r*Math.cos(a),cz=-.194+r*.87*Math.sin(a);
    const arc=new T.TorusGeometry(.021+rng()*.007,.005+rng()*.002,4,5,2.3);
    arc.rotateX(-Math.PI/2);
    mesh(arc,seafood[k%3],cx,.032+rng()*.019,cz,a*2.51,catchGroup);
  }
  // Worn side rail and blotchy rubber foot covers stay below the tray.
  for(const z of [-.342,.342])for(const x of [-.236,.236])
    b(x,GROUND-f.top+.026,z,.045,.052,.043,dark);
  batch(group);
  batch(catchGroup);
  group.add(catchGroup);
  return group;
}
