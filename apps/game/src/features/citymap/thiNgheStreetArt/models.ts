import * as T from 'three';
import {planters} from './plants';
import {cafeFinishes,cafeShades,paintLight,revealGlass} from './cafeMaterials';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const std=(color:string,roughness=.84,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const maroon=std("#62413a"), offwhite=std("#aeaa9d"), moss=std("#6d7662"), darkWood=std("#50443c"), leafAlt=std("#69724b");
const paint=std('#aaa396'), ivory=std('#c4baaa'), grey=std('#83847e'), brick=std('#855748'), iron=std('#444744',.59,.33), alu=std('#89857c',.45,.45), cement=std('#8f8b81'), lintel=std('#6d645a'), timber=std('#8a6750'), floor=std('#a0907e'), inside=std('#66675e'), plant=std('#525d39'), clay=std('#846858'), paper=std('#d3c4a5'), cloth=std('#a79573'), shelfware=std('#aba99a',.6,.3);
const glass=(color:string,opacity:number)=>new T.MeshPhysicalMaterial({color,opacity,transparent:true,depthWrite:false,roughness:.19,metalness:.1,clearcoat:.48,clearcoatRoughness:.22,side:T.FrontSide,envMapIntensity:.62});
const clear=glass('#b4c5ba',.16), smoke=glass('#a1afa4',.23);
export function frontage(kind:number,dusk=false,polish=false,plantPolish=false){
 const mats=new Map<T.Material,T.BufferGeometry[]>(), group=new T.Group();
 const lamp=new T.MeshStandardMaterial({color:'#e1d9c9',emissive:'#ffe0a7',emissiveIntensity:dusk?1.7:.1});
 const finishes=polish&&kind===0?cafeFinishes():null;
 lamp.userData.rowOwned=true;
 const lights=new Map<T.Material,T.BufferGeometry[]>();
 const w=[4.65,3.85,5.05,4.35,4.2,4.65][kind],h=[7.15,10.45,8.42,11.20,7.95,9.88][kind],d=7;
 lamp.name="thi-nghe-street-lamp";
 const add=(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,rot=0)=>{
  g.rotateY(rot);g.translate(x,y,z);
  if([ivory,paint,grey].some(v=>v===m)){const pos=g.getAttribute("position"),norm=g.getAttribute("normal"),uv=g.getAttribute("uv");for(let i=0;i<uv.count;i++){ const horiz=Math.abs(norm.getX(i))>.5?pos.getZ(i):pos.getX(i);uv.setXY(i,horiz/4.2,(Math.abs(norm.getY(i))>.5?pos.getZ(i):pos.getY(i))/4.2);}}
  if(finishes&&[finishes.wood,finishes.tile,finishes.painted].includes(m as T.MeshStandardMaterial)){
   if(m===finishes.tile){
    const pos=g.getAttribute('position'),uv=g.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/.92,pos.getZ(i)/.92);
   }
   paintLight(g,true,m===finishes.tile);
   g.setAttribute('aCafeNight',g.getAttribute('color'));
   paintLight(g,false,m===finishes.tile);
  }
  const map=m===lamp?lights:mats; if(!map.has(m))map.set(m,[]);map.get(m)!.push(g);
 };
 const b=(m:T.Material,x:number,y:number,z:number,a:number,c:number,e:number,r=0)=>add(new T.BoxGeometry(a,c,e),m,x,y,z,r);
 const cyl=(m:T.Material,x:number,y:number,z:number,r:number,h:number,r2=r)=>add(new T.CylinderGeometry(r,r2,h,8),m,x,y,z);
 const face=[ivory,paint,grey,paint,ivory,grey][kind], frame=kind===0?alu:iron;
 const f=3.50, edge=kind===0?.27:kind===1?.33:.22, inner=w-2*edge;
 b(face,-w/2+edge/2,h/2,0,edge,h,d);b(face,w/2-edge/2,h/2,0,edge,h,d);
 b(inside,0,h/2,-3.38,inner,h,.24);b(cement,0,.09,0,w,.18,d);
 b(face,0,h-.16,0,w,.32,d);
 const window=(l:number,r:number,y:number,top:number,z:number,panes:number,m:T.Material,door=-1)=>{
  const ww=(r-l)/panes;
  b(frame,(l+r)/2,y,z,r-l,.05,.055);b(frame,(l+r)/2,top,z,r-l,.055,.06);
  for(let j=0;j<=panes;j++) b(frame,l+j*ww,(y+top)/2,z,.041,top-y,.067);
  for(let j=0;j<panes;j++){
   const xx=l+(j+.5)*ww;
   add(new T.PlaneGeometry(ww-.043,top-y-.055),m,xx,(y+top)/2,z+.002);
   if(j===door){b(frame,xx+ww*.28,y+1.02,z+.05,.02,.26,.045);b(frame,xx,top-.16,z,.65*ww,.028,.04);}
  }
 };
 const rail=(x:number,y:number,z:number,w:number)=>{
  b(iron,x,y+.91,z,w,.035,.047);b(iron,x,y+.13,z,w,.032,.031);
  for(let j=0;j<=12;j++) b(iron,x-w/2+w*j/12,y+.50,z,.018,.81,.025);
 };
 const pot=(x:number,y:number,z:number,s=1)=>{
  if(plantPolish){
   const design=y<.5?'upright':kind===1?'trailing':'broad';
   const model=planters(design,s,kind*2+x*.33);
   const lift=design==='trailing'?.33:kind===0&&y>2?.19:0;
   if(lift){
    const foot=.14*s;
    b(iron,x,y+lift-.014,z,2*foot+.055,.028,2*foot+.055);
    for(const dx of [-foot,foot])for(const dz of [-foot,foot])b(iron,x+dx,y+lift/2,z+dz,.017,lift,.017);
   }
   model.position.set(x,y+.004+lift,z);group.add(model);return;
  }
  cyl(clay,x,y+.16*s,z,.18*s,.32*s,.13*s);
  for(let j=0;j<15;j++){
   const a=j*2.4;
   add(new T.IcosahedronGeometry(.12*s,0).scale(.48,1.2,.63),j%3?plant:leafAlt,x+Math.cos(a)*(.09+j%4*.047)*s,y+(.37+j%5*.079)*s,z+Math.sin(a)*(.09+j%4*.047)*s,a);
  }
 };
 const tables=(x:number,y:number,z:number,r=.31)=>{
  cyl(timber,x,y+.67,z,r,.046);cyl(iron,x,y+.33,z,.029,.66);cyl(iron,x,y+.037,z,.19,.03);
  for(const off of [-.45,.45]){b(timber,x+off,y+.42,z,.27,.046,.30);for(const dx of [-.107,.107])for(const dz of [-.12,.12])b(iron,x+off+dx,y+.205,z+dz,.02,.41,.02);}
 };
 const level=(y:number)=>{b(floor,0,y,0,inner,.14,d);b(face,0,y,f-.09,inner,.25,.17);};
 const rearLamp=(x:number,y:number,z:number)=>{b(iron,x,y+.08,z,.011,.46,.011);cyl(lamp,x,y-.16,z,.118,.067,.145);};
 const awning=(y:number,dep:number,m:T.Material)=>{
  b(m,0,y,f+dep*.42,w-.07,.12,dep);b(lintel,0,y-.069,f+dep*.44,w-.09,.023,dep-.06);
  for(const k of [-1,1])b(iron,k*(w/2-.2),y-.10,f+.36,.031,.09,.94);
 };
 // Small amount of lived-in depth behind each glazed front, not a second playable room.
 if(kind===0){
  level(3.65);awning(3.39,1.10,maroon);
  window(-inner/2,inner/2,.18,3.23,f-.57,3,finishes?revealGlass(clear):clear,1);
  window(-1.25,1.23,4.27,6.06,f-.51,2,clear,1);
  b(ivory,0,6.49,f-.24,inner,.82,.27);
  for(const v of [-1,1]) b(ivory,v*(inner/2+1.25)/2,5.17,f-.27,inner/2-1.25,1.89,.3);
  b(face,0,3.88,f-.22,inner,.36,.22);rail(0,3.73,f-.11,inner-.1);
  b(ivory,0,6.88,f-.06,inner,.23,.28);
  pot(-1.66,.18,3.18);pot(plantPolish ? .89 : 1.7,3.73,plantPolish ? 3.24 : 3.13);
  if(finishes){
    const {tile,wood,painted}=finishes;
    for(const m of [tile,wood,painted])m.userData.rowOwned=true;
    const tiled=new T.PlaneGeometry(inner-.035,5.04,24,29);
    tiled.rotateX(-Math.PI/2);add(tiled,tile,0,.184,.385);
    b(painted,0,1.76,-1.98,inner-.025,3.15,.11);
    b(brick,0,1.37,-1.89,inner-.08,.55,.058);
    b(wood,-.91,.60,.88,1.68,.86,.87);
    b(wood,-.91,1.06,.88,1.76,.055,.97);
    for(let j=0;j<21;j++)b(darkWood,-1.69+j*.077,.58,1.324,.021,.77,.016);
    b(iron,-1.23,1.23,.80,.37,.28,.31);b(alu,-1.23,1.23,.97,.36,.17,.023);
    b(iron,-1.28,1.15,1.00,.19,.018,.12);
    for(const [x,y,z,r,h] of [[-.79,1.14,1.10,.043,.09],[-.49,1.14,1.08,.039,.11],[-.29,1.14,.96,.043,.097],[.51,.96,2.29,.035,.08]]){
      cyl(offwhite,x,y,z,r,h,r*.81);cyl(timber,x,y+h*.47,z,r*.82,.005);
    }
    b(wood,1.63,.32,1.25,.48,.27,2.14);
    b(cloth,1.64,.51,1.25,.47,.08,2.07);
    b(cloth,1.86,.75,1.25,.078,.35,2.07);
    for(const [i,z] of [2.18,1.05].entries()){
     const x=i?.87:.95;
     b(wood,x,.85,z,.65,.046,.51,i?.035:-.075);
     b(iron,x,.52,z,.041,.63,.043);
     b(iron,x,.217,z,.36,.032,.31);
     const angle=i?.24:-.17;
     b(wood,.36,.557,z+.04,.32,.045,.32,angle);
     for(const dx of [-.126,.126])for(const dz of [-.126,.126]){
      const xx=.36+Math.cos(angle)*dx+Math.sin(angle)*dz, zz=z+.04+Math.cos(angle)*dz-Math.sin(angle)*dx;
      b(iron,xx,.365,zz,.023,.35,.023);
     }
     b(iron,.23,.725,z+.095,.028,.337,.24,angle);
    }
    b(painted,-1.85,1.23,-.71,.25,1.7,.23);
    for(const v of [.66,1.26,1.97]){
     b(wood,-.84,v,-1.74,1.76,.044,.34);
     for(let j=0;j<5;j++)cyl(j%3?offwhite:darkWood,-1.5+j*.19,v+.079,-1.74,.044,.11+j%2*.03,.037);
    }
    b(darkWood,.79,2.17,-1.85,1.32,.87,.066);
    const menu=document.createElement('canvas');menu.width=512;menu.height=320;
    const c=menu.getContext('2d')!;
    c.fillStyle='#393933';c.fillRect(0,0,512,320);
    c.strokeStyle='#96917f';c.lineWidth=2;c.strokeRect(15,15,482,290);
    c.fillStyle='#dbca9d';c.font='600 34px sans-serif';c.fillText('Cà phê Hiên',44,72);
    c.fillStyle='#c3bbab';c.font='25px sans-serif';
    for(const [j,label] of ['Cà phê sữa đá','Bạc xỉu','Trà tắc'].entries()){
      c.fillText(label,44,131+j*52);c.fillText(['25k','29k','22k'][j],399,131+j*52);
    }
    const menuTex=new T.CanvasTexture(menu);menuTex.colorSpace=T.SRGBColorSpace;
    const board=new T.Mesh(new T.PlaneGeometry(1.27,.80),new T.MeshStandardMaterial({map:menuTex,roughness:1}));
    board.material.userData.rowOwned=true;board.position.set(.79,2.17,-1.814);group.add(board);
    for(const [x,y,z] of cafeShades){
     b(iron,x,y+.20,z,.014,.53,.014);
     cyl(darkWood,x,y+.027,z,.103,.114,.23);
     cyl(lamp,x,y-.037,z,.164,.013);
    }
    b(maroon,0,3.40,f+1.014,w-.11,.128,.030);

  }else{
   b(timber,-.96,.59,.7,1.43,.91,1.17);b(lintel,-.96,1.07,.7,1.56,.055,1.3);
   b(inside,-.99,1.28,.94,.43,.32,.32);cyl(alu,-.63,1.15,1.15,.065,.13);
   tables(.86,.16,2.01);tables(.85,.16,.61);
   b(maroon,0,3.52,f-.033,w-.07,.23,.036);
   for(let j=0;j<3;j++)rearLamp(-.7+j*.67,2.73,1.63);
  }
  tables(.51,3.73,1.73);
 }
 if(kind===1){
  level(3.44);level(6.71);awning(3.16,.91,lintel);
  window(-inner/2,inner/2,.19,3.05,f-.27,3,clear,1);
  for(const v of [-1,1])b(brick,v*inner*.335,.25,f-.05,inner*.327,.16,.09);
  for(const y of [3.44,6.71]){
   const z=y<4?f-.73:f-.43;
   window(-inner/2+.10,inner/2-.13,y+.21,y+2.59,z,3,clear,1);
   b(cement,0,y+.073,f+.12,w-.22,.18,.78);rail(0,y+.17,f+.48,w-.33);
   b(cloth,.87,y+1.37,z-.36,.49,2.35,.10);b(cloth,1.14,y+1.43,z-.41,.15,2.46,.17);
   b(darkWood,-.64,y+.41,z-1.27,.88,.60,.42);pot(-1.15,y+.18,f+.16,.78);
  }
  b(paint,0,10.06,f-.12,inner,.34,.20);
  for(let j=0;j<7;j++) b(moss,-1.47+j*.12,8.01,f+.09,.026,2.28,.16);
  const acx=w/2+.10;b(grey,acx,7.65,1.9,.35,.49,.71);b(iron,acx+.185,7.62,1.9,.017,.33,.49);
  b(iron,w/2+.031,8.16,1.94,.035,1.77,.03);
  b(cement,-1.02,.64,2.07,.75,.87,.6);b(shelfware,-1.04,1.13,2.06,.39,.11,.31);
  b(paper,.91,.45,1.91,.61,.55,.62);b(timber,.91,.74,1.91,.65,.05,.63);
  rearLamp(0,2.69,1.90);
 }
 if(kind===2){
  level(3.84);awning(3.56,.72,grey);
  window(-inner/2,inner/2,.19,3.44,f-.16,4,smoke,1);
  window(-inner/2+.09,inner/2-.12,3.99,7.54,f-.19,4,clear,1);
  b(offwhite,0,3.81,f-.08,w-.08,.25,.24);
  b(offwhite,0,7.74,f-.07,w-.08,.16,.23);b(iron,0,5.5,f-.181,inner,.05,.06);
  b(grey,0,7.90,f-.09,inner,.45,.20);
  for(let i=0;i<3;i++){
   const x=(i-1)*1.43;
   b(cement,x,.31,1.95,1.06,.25,1.05);b(shelfware,x,.51,1.95,.72,.16,.61);
   b(frame,x,.66,1.95,.46,.13,.37);rearLamp(x,2.92,2.06);
  }
  b(inside,0,1.22,-.26,inner-.31,2.26,.16);
  for(const y of [.66,1.18,1.72]){b(timber,0,y,-.01,inner-.42,.047,.39);
   for(let j=0;j<8;j++)b(j%3===0?paper:shelfware,(j-3.5)*.44,y+.14,.014,.18+j%3*.035,.22,.24);}
  for(const x of [-1.63,1.45])pot(x,3.94,2.59,.88);
  tables(.68,3.92,1.95,.44);b(timber,-.80,4.66,1.33,1.1,.055,.52);
 }
 const emit=(source:Map<T.Material,T.BufferGeometry[]>)=>{
  for(const [m,list] of source){
   const merged=mergeGeometries(list,false);
   list.forEach(g=>g.dispose());if(!merged)throw Error('failed to batch facade');
   const mesh=new T.Mesh(merged,m);mesh.castShadow=!m.transparent&&m!==lamp;mesh.receiveShadow=!m.transparent;
   group.add(mesh);
  }
 };
 if(kind===3){
   // Dense residential bay, ribbed grille and offset window, no glass storefront.
   b(paint,0,h/2,f-.17,inner,h,.30);
   const steel=iron;
   b(steel,-.78,1.35,f+.002,1.29,2.46,.05);
   for(let i=0;i<10;i++)b(offwhite,-1.36+i*.125,1.35,f+.033,.017,2.28,.034);
   b(cement,.68,.54,f+.02,1.31,.79,.073);
   b(steel,.68,1.68,f+.019,1.31,1.20,.066);
   for(let i=0;i<6;i++)b(alu,.10+i*.23,1.67,f+.063,.019,1.15,.028);
   for(const [y,x] of [[4.75,.53],[7.75,-.34],[9.29,.33]]){
     b(steel,x,y,f+.008,1.69,1.40,.061);
     b(moss,x,y,f+.045,1.57,1.31,.028);
     b(steel,x,y,f+.067,.026,1.31,.034);
     b(cement,x,y-.72,f+.074,1.77,.121,.23);
   }
   b(cement,0,3.12,f+.11,w-.12,.18,.50);
   b(cement,-.76,10.37,f+.08,1.03,.13,.34);
   b(grey,-.82,10.06,f+.115,.62,.49,.23);
   for(let i=0;i<5;i++)b(steel,-1.02+i*.097,10.08,f+.24,.014,.31,.021);
 }
 if(kind===4){
   // Older two-storey shop with rolled zinc door, painted bands and fixed vent.
   b(ivory,0,h/2,f-.17,inner,h,.30);
   b(cement,0,.19,f+.008,inner,.38,.06);
   b(darkWood,0,1.49,f+.015,inner-.21,2.57,.072);
   b(alu,0,1.51,f+.065,inner-.31,2.43,.028);
   for(let i=0;i<24;i++)b(iron,0,.36+i*.100,f+.084,inner-.39,.012,.018);
   awning(3.21,.67,maroon);
   b(maroon,0,3.49,f+.014,inner-.04,.41,.047);
   b(darkWood,-.58,5.49,f+.006,1.83,1.38,.078);
   for(let i=0;i<8;i++)b(timber,-1.31+i*.207,5.49,f+.056,.137,1.25,.027);
   b(cement,-.58,4.77,f+.101,1.98,.126,.24);
   b(iron,1.02,6.02,f+.019,.66,.43,.057);
   for(let i=0;i<5;i++)b(alu,1.02,5.85+i*.076,f+.053,.60,.012,.028);
   b(brick,0,7.61,f+.001,inner,.30,.102);
 }
 if(kind===5){
   // Ventilated family house: narrow screen over part of the upper storey,
   // staggered solid sill and a short end balcony rather than a wall of glass.
   b(grey,0,h/2,f-.17,inner,h,.30);
   b(iron,-.24,1.23,f+.015,2.07,2.17,.069);
   for(let j=0;j<5;j++)b(moss,-1.13+j*.44,1.25,f+.059,.32,2.03,.031);
   b(cement,.99,1.38,f+.01,.59,1.13,.067);
   for(let j=0;j<4;j++)b(iron,.99,1.02+j*.246,f+.066,.51,.026,.023);
   for(const y of [4.28,7.53]){
     b(iron,-.19,y+.7,f+.017,1.93,1.70,.082);
     b(moss,-.19,y+.7,f+.064,1.82,1.56,.033);
     b(cement,-.72,y-.26,f+.21,2.36,.15,.55);
     rail(-.72,y-.18,f+.42,2.26);
     for(let i=0;i<8;i++)b(iron,.89+i*.118,y+.62,f+.09,.033,1.65,.115);
   }
   b(offwhite,0,9.39,f+.015,inner,.21,.077);
 }
 emit(mats);emit(lights);
 if(kind===0||kind===2||kind===4){
  const c=document.createElement('canvas');c.width=1024;c.height=128;
  const ctx=c.getContext('2d')!;ctx.clearRect(0,0,1024,128);
  ctx.fillStyle=kind===0?'#eadfc7':'#c6c2b3';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='600 52px sans-serif';ctx.fillText(kind===0?'C À  P H Ê   H I Ê N':kind===4?'S Ử A  K H Ó A':'T H I Ế T  B Ị   G I A  D Ụ N G',512,67);
  const font=new T.CanvasTexture(c);font.colorSpace=T.SRGBColorSpace;font.anisotropy=4;
  const decal=new T.Mesh(new T.PlaneGeometry(kind===0?w-.13:3.35,.37),new T.MeshStandardMaterial({map:font,transparent:true,alphaTest:.38,roughness:1}));
  decal.position.set(0,kind===0?(finishes?3.40:3.52):kind===4?3.49:3.73,f+(kind===0?(finishes?1.036:-.012):.055));
  if(finishes)decal.scale.y=.57;
  decal.material.userData.rowOwned=true;group.add(decal);
 }
 return {group,width:w,height:h};
}
export async function preparePlaster(){
 const loader=new T.TextureLoader();
 for(const [filename,m] of [['cream-plaster.jpg',ivory],['stone-plaster.jpg',paint],['stone-plaster.jpg',grey]] as const){
  const tex=await loader.loadAsync(filename==="cream-plaster.jpg"?new URL("./cream-plaster.jpg",import.meta.url).href:new URL("./stone-plaster.jpg",import.meta.url).href);
  // Use the same licensed base maps as the previous pilot. Normalize their color so the rows
  // can use different paint factors without an exaggerated two-tone effect.
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  m.map=tex;
 }
}
