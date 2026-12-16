import { leLoiBeautySign } from './tenantIdentity';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Atelier, axis, black, brass, clear, Finish, glass, light, locate, nickel, paint, steel, type Skin } from './atelier';
import { panel, point, project, side, sides, type Bay, type Ring } from './geometry';
import { gardenFixed, gardenGate } from './gardenPlan';
import { ENTRANCES, GROUND, LEVELS, localLot, PAVING_Y, PODIUM, ROOF, TOWERS, type Entrance } from './plan';
import { programme } from './programme';
import type { Mill } from './studio';
import type { CentreMotion } from './motion';

const silver=steel(0xc2c5c5,.37),anodized=steel(0x464752,.29);
const curtain=paint(0x6187a0,Finish.tower,.21,.74);
const screen=paint(0xcde3e2,Finish.lattice,.39,.15,.73);
const bronze=steel(0x926855,.34);
const gold=light(0xffcf77,1.7);

/** The distant city holds only one mesh and no interior textures. */
export function skyline(parent:T.Object3D) {
  const pieces:T.BufferGeometry[]=[];
  function solid(outline:Ring,y:number,top:number,rgb:number) {
    const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
    const g=new T.ExtrudeGeometry(shape,{depth:top-y,bevelEnabled:false});
    g.rotateX(-Math.PI/2);g.translate(0,y,0);
    const col=new T.Color(rgb),values=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<values.length;i+=3)col.toArray(values,i);
    g.setAttribute('color',new T.BufferAttribute(values,3));pieces.push(g);
  }
  solid(localLot,-.25,PAVING_Y,0x908774);
  solid(PODIUM,PAVING_Y,16.9,0x82888b);
  solid(LEVELS[6].outline,16.9,ROOF,0xa4a7a9);
  for(const tower of TOWERS) {
    solid(tower.base,tower.bottom,tower.top,0x56748e);
    const rim=tower.base.map(([x,z],i)=>tower.id==='pasteur'
      ? [x+(x+55)*.014,z+(z-31)*.018] as [number,number]
      : [x+(i===0||i===3?-.21:.21),z+(i<=1?-.21:.21)] as [number,number]);
    for(let y=tower.bottom+3.6;y<tower.top;y+=3.6)solid(rim,y-.18,y,0x8097a0);
  }
  const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.23}));
  mesh.name='Saigon Centre skyline';
  for(const part of pieces)part.dispose();
  parent.add(mesh);return mesh;
}
function towerBlock(a:Atelier,base:Ring,y:number,top:number,bay:number,colour:number,trim:Skin,vertical:boolean){
  const curtainGlass=paint(colour,Finish.tower,.16,.71);
  for(const b of sides(base)){
    const n=Math.max(1,Math.round(b.width/bay)),w=b.width/n,h=top-y;
    a.face(b,0,y+h*.5,0,b.width,h,curtainGlass,[0,0,n*1.58,h]);
    for(let j=0;j<=n;j++){
      const u=(j-n/2)*w;
      const major=j===0||j===n||vertical&&j%3===0;
      if(!major&&!vertical)continue;
      a.block(b,u,y+h*.5,-.09,major?.175:.065,h+.04,major?.34:.13,trim);
    }
    const floors=Math.round(h/3.63);
    for(let i=1;i<=floors;i++){
      const edge=y+h*i/floors;
      if(vertical&&i<floors&&i%8!==0)continue;
      a.block(b,0,edge-.125,-.086,b.width,.21,.17,trim);
      a.block(b,0,edge+.013,-.11,b.width,.052,.2,silver);
    }
    a.block(b,0,top+.26,0,b.width,.64,.32,trim);
  }
  a.plane(base,top,0x979b9e);
}
export function towers(a:Atelier){
  const [old,office,suites,crown]=TOWERS;
  towerBlock(a,old.base,old.bottom,old.top,1.42,0x668398,silver,true);
  towerBlock(a,[[-61,20.6],[-43.8,20.6],[-43.8,40.3],[-66.4,40.3],[-68.6,38.61],[-68.6,37.1]],old.top,old.top+2.1,1.1,0x758896,silver,false);
  const spine=sides(old.base).at(-1)!;
  a.block(spine,0,(old.bottom+old.top)/2,-.118,spine.width*.682,old.top-old.bottom,.234,curtain);
  for(const k of [-1,1])a.block(spine,k*spine.width*.341,(old.bottom+old.top)/2,-.189,.064,old.top-old.bottom,.162,anodized);
  towerBlock(a,office.base,office.bottom,office.top,1.6,0x4696b8,steel(0x849ea9),false);
  towerBlock(a,crown.base,crown.bottom,164,1.24,0x83a8ba,silver,true);
  towerBlock(a,suites.base,suites.bottom,suites.top,1.28,0x608196,steel(0xacbec9),true);
  towerBlock(a,[[-18,-38],[10.5,-38],[10.5,-12.8],[-18,-12.8]],164,168,1.1,0x7597b5,silver,true);
  for(let z=-39;z<=-11;z+=2.3)a.box(-5.9,96,z,.51,135,.27,anodized);
  for(const s of [-1,1])for(let x=-35.5;x<=-20;x+=1.1)a.oval(x,office.top+.59,s<0?-38:-12.4,.96,.86,.72,0x4c6642,6,3);
  for(let i=0;i<7;i++)a.box(-20+i*.75,96.3,-39.6,.15,136.2,.53,silver);
}

function glazed(a:Atelier,b:Bay,lo:number,hi:number,material:Skin,width=1.65,mullion:Skin=black){
  if(b.width<.04)return;
  const count=Math.max(1,Math.round(b.width/width));
  a.face(b,0,(lo+hi)/2,.018,b.width,hi-lo,material);
  for(let i=0;i<=count;i++)a.block(b,b.width*(i/count-.5),(lo+hi)/2,-.014,.066,hi-lo,.14,mullion);
  for(const y of [lo+.044,hi-.057])a.block(b,0,y,-.03,b.width,.09,.18,mullion);
}
/** Glazed end panels between the Lê Lợi leases. Stay inside the glazing
 * rail. The two wall pieces supplied here already exclude the entrance. */
function streetPier(a:Atelier,b:Bay,mill:Mill,start:number,end:number){
  const span=end-start;
  if(span<.21)return;
  const u=(start+end)/2,y=GROUND.y+2.11;
  a.block(b,u,y,.138,span,4.13,.105,paint(0x302426,Finish.slats,.4));
  for(const s of [-1,1]){
    a.block(b,u+s*(span/2-.089),y,.071,.033,3.96,.044,brass);
    a.block(b,u+s*(span/2-.142),y,.066,.022,3.88,.02,gold);
  }
  if(span<1.32)return;
  const w=Math.min(1.35,span-.37);
  a.block(b,u,y,.066,w+.093,3.41,.033,brass);
  mill.print.poster(a,b,u,y,.043,w,3.32,span>3?5:6);
}

export function pedestal(a:Atelier,mill:Mill){
  a.plane(localLot,PAVING_Y,paint(0xb6a596,Finish.granite,.59),[GROUND.outline]);
  for(const b of sides(localLot))a.block(b,0,-.09,.011,b.width,.49,.02,0x887773);
  for(const b of GROUND.walls)a.block(b,0,(GROUND.y+PAVING_Y)/2,.02,b.width,GROUND.y-PAVING_Y,.055,paint(0x564c42,Finish.stone,.41));
  const g=GROUND.y;
  for(const [i,b] of GROUND.walls.entries()){
    const entry=ENTRANCES.find(e=>e.wall===i),front=i===0||i>=17;
    const shop=(p:Bay)=>{
      if(p.width<.05)return;
      if(!front&&i!==8&&i!==3){
        a.face(p,0,g+2.93,0,p.width,5.88,paint(0x948a7b,Finish.stone,.43));
        for(let x=-p.width/2+.63;x<p.width/2;x+=1.4)a.block(p,x,g+2.7,-.045,.035,5.4,.08,anodized);
      }else{
        glazed(a,p,g,g+4.17,glass(0x84a9bb,.25),1.94,bronze);
        a.block(p,0,g+4.95,.025,p.width,1.64,.22,front?anodized:bronze);
        a.block(p,0,g+4.125,-.115,p.width,.037,.16,gold);
        a.block(p,0,g+.11,-.024,p.width,.19,.19,black);
        if(entry?.id==='le-loi'){
          // Register the fascia to the actual leases along this wall.
          let end=-p.width/2;
          for(const s of programme(GROUND)){
            const [u,v]=project(p,...point(s.front,0,s.depth));
            if(Math.abs(v-.39)>.01||Math.abs(u)>p.width/2)continue;
            streetPier(a,p,mill,end,u-s.width*.5);
            end=u+s.width*.5;
            if (leLoiBeautySign(s.id)) {
              mill.print.suppliedSign(s.id,a,p,u,g+4.88,-.105,.72);
            } else {
              const width = Math.min(6.64,s.width*.81);
              const renamed = s.id==='L1-01' || s.id==='L1-02' || s.id==='L1-03' || s.id==='L1-04';
              const mountedArt = (s.id==='L1-01' || s.id==='L1-02' || s.id==='L1-04')
                && mill.print.suppliedSign(s.id,a,p,u,g+4.88,-.105,Math.min(.72,width/3));
              // The approved L1-03 black counter mark has insufficient contrast on the dark street fascia.
              if (!mountedArt)
                mill.print.sign(a,p,u,g+4.88,-.105,width,.87,renamed ? s.displayName ?? s.name : s.name,0xfff3d3,1,1.24);
            }
            for(const k of [-1,1]){
              const x=u+k*(s.width*.5-.053);
              a.block(p,x,g+2.9,-.072,.14,5.8,.35,anodized);
              a.block(p,x,g+2.9,-.257,.021,5.61,.026,brass);
            }
          }
          streetPier(a,p,mill,end,p.width/2);
          return;
        }
        const n=Math.max(1,Math.floor(p.width/11.9));
        for(let j=0;j<n;j++){
          const w=p.width/n,u=-p.width/2+(j+.5)*w;
          const brands=['HELIA','MAISON HÀ','TRESSÉ','ĐAN','KIRI','ORBITE','LOREN','SORAE'];
          if(w>4)mill.print.sign(a,p,u,g+4.88,-.105,Math.min(5.2,w*.72),.74,brands[(i+j*3)%brands.length],0xfff7e6,j%2,1.19);
          const x=u-w*.5;
          a.block(p,x,g+2.9,-.072,.42,5.82,.38,black);
          a.block(p,x+.15,g+2.9,-.28,.024,5.68,.03,light(0xffedca,1));
        }
      }
    };
    if(!entry){shop(b);continue;}
    const {offset,line}=entry;
    const left=b.width*.5+offset-line.width*.5,right=b.width*.5-offset-line.width*.5;
    shop(panel(b,(-b.width+left)/2,0,left));
    shop(panel(b,(b.width-right)/2,0,right));
    gate(a,entry,mill);
  }
}
function gate(a:Atelier,e:Entrance,mill:Mill){
  const b=e.line,y=GROUND.y,dept=e.id==='department',cube=e.id==='cube',w=b.width;
  const clearH=3.18,side=(w-e.opening)*.5;
  const granite=paint(0x686461,Finish.granite,.375);
  for(let j=1;j<=e.steps;j++){
    const d=e.apron-(j-1)*(1.52/e.steps),h=(y-PAVING_Y)*j/e.steps;
    a.block(b,0,PAVING_Y+h/2,-d/2,w,h,d,granite);
    a.block(b,0,PAVING_Y+h-.04,-d-.008,w-.16,e.id==='le-loi'?.018:.034,.018,light(0xffe3ba,cube?2.45:1.12));
    a.block(b,0,PAVING_Y+h+.004,-d+.045,w,.011,.042,0x363332);
  }
  const main=e.id==='le-loi',finish=main?brass:dept?bronze:silver;
  if(main){
    a.rug(b,0,y+.008,1.323,e.opening+.427,2.48,paint(0x352f31,Finish.carpet,.81));
    for(const k of [-1,1]){
      a.block(b,k*(w/2-.18),y+2.79,-.307,.24,5.54,.047,brass);
      a.block(b,k*(w/2-.18),y+2.35,-.337,.051,4.43,.018,light(0xffdd9c,1.69));
      a.block(b,k*(w/2-.63),y+1.986,-.174,.046,3.44,.095,brass);
    }
    for(const v of [-.62,-2.3])
      a.block(b,0,y+3.804,v,w+.625,.069,.289,steel(0x61585a,.38));
    for(let j=-3;j<=3;j++)for(const v of [-.62,-2.3]){
      const pt=locate(b,j*1.47,y+3.763,v);
      a.round(...pt,.122,.018,brass,12);
      a.round(pt[0],pt[1]-.014,pt[2],.098,.011,light(0xffdc9b,2.24),12);
    }
    a.block(b,0,y+3.737,-.317,w-.61,.042,.068,gold);
    a.block(b,0,y+3.58,-.083,e.opening,.278,.193,anodized);
    mill.print.sign(a,b,0,y+3.577,-.19,2.32,.25,'LÊ LỢI',0xfff5db,3,1.31);
  }
  for(const s of [-1,1]){
    const u=(w-side)/2*s;
    glazed(a,panel(b,u,0,side),y,y+clearH,glass(0x9dbbc4,.18),1.52,finish);
    a.block(b,s*(w/2-.18),y+2.79,-.068,.39,5.61,.45,anodized);
    a.block(b,s*(e.opening/2+.012),y+clearH/2,-.075,.074,clearH,.122,nickel);
  }
  a.block(b,0,y+clearH+.128,-.065,w,.26,.26,nickel);
  a.block(b,0,y+clearH+.11,-.215,.37,.091,.042,black);
  a.block(b,0,y+clearH+.112,-.24,.048,.03,.01,light(0x93ffca,.9));
  glazed(a,b,y+clearH+.24,y+5.78,dept?bronze:glass(0x7695ab,.23),1.61,finish);
  const canopy=dept?1.8:cube?3.5:2.8;
  if(!cube){
    if(main){
      // Single optical skin and a solid green exposed laminate edge. The
      // seam sits on the carrier and only the outer bead catches the sun.
      const panels=[-(w+.62)/2,-.46*w,-.23*w,0,.23*w,.46*w,(w+.62)/2];
      const gasket=paint(0x1d2425,Finish.enamel,.83);
      for(let i=1;i<panels.length;i++){
        const l=panels[i-1],r=panels[i],span=r-l,u=(l+r)*.5;
        a.rug(b,u,y+3.986,-canopy/2,span-.016,canopy+.144,glass(0x6fbaae,.39));
        a.block(b,u,y+3.986,-canopy-.072,span-.012,.024,.009,steel(0x539984,.42));
        a.block(b,l,y+3.982,-canopy/2,.016,.024,canopy+.15,gasket);
      }
      for(const u of [-.46,-.23,0,.23,.46])for(const v of [-.39,-canopy+.24]){
        a.block(b,u*w,y+4.002,v,.19,.014,.146,gasket);
        a.block(b,u*w,y+4.018,v,.163,.018,.12,nickel);
        a.block(b,u*w,y+3.799,v,.104,.076,.165,anodized);
      }
    }else a.block(b,0,y+3.99,-canopy/2,w+.62,.22,canopy+.16,dept?bronze:clear);
    for(const u of [-.46,-.23,0,.23,.46]){
      a.block(b,u*w,y+3.87,-canopy/2,.075,.19,canopy,nickel);
      if(!dept)a.tube(locate(b,u*w,y+3.99,-canopy*.92),locate(b,u*w,y+5.41,-.12),.024,steel(0x6a767c));
    }
    a.block(b,0,y+4,-canopy-.12,w+.65,.25,.19,finish);
    a.block(b,0,y+3.912,-canopy-.219,w+.53,.032,.032,light(0xffedd0));
    // At Lê Lợi the nameboard sits on the OUTER lip. A second solid
    // sign box at the tie rods used to black out the glazed fanlight.
    if(main)a.block(b,0,y+5.41,-.137,w,.092,.153,nickel);
    else a.block(b,0,y+4.75,-.19,w,1.22,.23,dept?bronze:anodized);
    if(main){
      a.block(b,0,y+4.65,-canopy-.096,7.08,1.076,.145,paint(0x17232a,Finish.enamel,.29,.16));
      a.block(b,0,y+5.191,-canopy-.092,7.12,.043,.162,brass);
      mill.print.sign(a,b,0,y+4.645,-canopy-.188,6.71,1.021,'SAIGON CENTRE',0xfff2d7,1,1.61);
    }else{
      mill.print.sign(a,b,0,y+4.72,-.323,Math.min(6.8,b.width*.9),1.03,dept?'MIZUHANA':'SAIGON CENTRE',0xfffcf0,1,1.56);
    }
  }
  mill.print.sign(a,b,0,y+3.48,.118,3.4,.46,dept?'NAM KỲ KHỞI NGHĨA':e.id==='le-loi'?'LÊ LỢI':e.id==='drop-off'?'HUỲNH THÚC KHÁNG':'PASTEUR',0xfffbdf,3,1,true);
}
export function gateLeaves(parent:T.Object3D,mill:Mill,motion:CentreMotion){
  const doors=motion.doors.flatMap(door=>[-1,1].map(s=>{
    const a=new Atelier(),b=door.line,width=door.opening*.5;
    const u=s*width/2,y=GROUND.y;
    a.face(b,u,y+1.58,-.10,width,3.16,clear);
    if(door.id==='le-loi'){
      // Glazing channels and meeting seals ride with the two door leaves.
      const seal=paint(0x222527,Finish.enamel,.78);
      for(const side of [-1,1]){
        a.block(b,u+side*(width/2-.059),y+1.58,-.108,.014,2.92,.029,seal);
        a.block(b,u+side*(width/2-.072),y+1.58,-.106,.012,2.92,.018,0x77aba5);
      }
      a.block(b,u-s*(width/2-.007),y+1.58,-.115,.014,3.12,.078,seal);
      for(const h of [.151,3.03])a.block(b,u,y+h,-.113,width-.092,.019,.027,seal);
    }
    for(const i of [-1,1])a.block(b,u+i*(width/2-.026),y+1.58,-.114,.052,3.16,.071,nickel);
    for(const h of [.08,3.1])a.block(b,u,y+h,-.12,width,.12,.094,silver);
    for(const h of [.985,1.085])a.block(b,u,y+h,-.112,width,.032,.01,0xe5dfcf);
    const leaf=a.emit(parent,mill.exterior,'automatic '+door.id);
    return ()=>{
      const d=door.amount*s*width;
      leaf.position.set(d*b.dx,0,d*b.dz);
    };
  }));
  return ()=>doors.forEach(d=>d());
}

function flowerWall(a:Atelier,b:Bay,window:boolean) {
  const base=6.28,n=Math.max(1,Math.round(b.width/2.53)),w=b.width/n;
  for(let j=0;j<n;j++){
    const u=(j+.5)*w-b.width/2;
    const strip=panel(b,u,-.205,w-.037);
    for(let i=0;i<6;i++){
      const y=base+i*2.72;
      if(window&&i<2&&j>=1&&j<n-1){
        glazed(a,strip,y,y+2.72,glass(0xcbae72,.17),1.31,brass);
        for(const k of [-.43,0,.43])a.block(strip,k,y+2.18,.28,.04,1.04,.041,gold);
      }else{
        a.face(strip,0,y+1.36,0,w-.025,2.704,screen);
        a.block(strip,0,y+.038,-.042,w,.028,.048,light(0xeaffff,1.21));
      }
    }
    a.block(b,u-w/2,14.43,-.2,.056,16.41,.175,anodized);
  }
  for(const h of [6.28,22.6])a.block(b,0,h,-.17,b.width,.184,.56,black);
}
function fluted(a:Atelier,b:Bay,lo:number,hi:number) {
  if(b.width<.05)return;
  const n=Math.max(1,Math.round(b.width/1.63));
  // Keep the optical module aligned with the mullions instead of beating
  // two pitches against each other as the player walks along the street.
  a.face(b,0,(hi+lo)/2,0,b.width,hi-lo,curtain,[0,-.18,n*1.58,(hi-lo)*3.63/3.67-.18]);
  for(let j=0;j<=n;j++){
    const u=b.width*(j/n-.5);
    a.block(b,u,(hi+lo)/2,-.142,.123,hi-lo,.31,silver);
    a.block(b,u,(hi+lo)/2,-.305,.039,hi-lo,.022,light(0xff7160,.84));
    a.block(b,u+.099,(hi+lo)/2,-.143,.034,hi-lo,.19,bronze);
  }
  for(let y=lo+.18;y<hi;y+=3.67)a.block(b,0,y,-.06,b.width,.075,.16,anodized);
}

const cubeGate=ENTRANCES.find(e=>e.id==='cube')!.line;
export const cubeFront=panel(cubeGate,0,-3.39,12.86);
/** Nine glazed bays, a projecting light box and suspended strands at the
 * Lê Lợi / Pasteur corner. The chamfer follows the approved street grid. */
function glassBox(a:Atelier,mill:Mill){
  const b=cubeFront,w=b.width,lo=4.77,hi=14.42;
  const frame=steel(0x27272d,.29),white=light(0xc2d4e2,.55);
  glazed(a,b,lo,hi,glass(0x91b1ba,.114),w/9,frame);
  for(let j=0;j<=9;j++){
    const u=(j/9-.5)*w;
    a.block(b,u,(lo+hi)/2,.126,.082,hi-lo,.215,silver);
    a.block(b,u,hi-.161,2.48,.09,.24,5.03,white);
  }
  for(const f of [.038,.29,.397,.648,.756,.98])a.block(b,0,lo+(hi-lo)*f,-.024,w,.071,.139,frame);
  for(const s of [-1,1]){
    const u=s*(w*.5-.102);
    const cheek=side(point(b,u,0),point(b,u,5.28));
    glazed(a,cheek,lo,hi,glass(0x8dabc2,.18),1.32,frame);
    for(const h of [lo,hi])a.block(b,u,h,2.63,.179,.22,5.28,frame);
    a.block(b,u,(lo+hi)/2,.188,.15,hi-lo,.19,white);
    a.block(b,s*4.74,(lo+hi)/2,3.526,.13,hi-lo,.23,silver);
  }
  a.block(b,0,lo-.084,2.43,w+.09,.245,5.04,frame);
  for(let i=0;i<42;i++)a.block(b,0,lo-.224,i*.111,w,.061,.04,i%11===0?gold:bronze);
  // Segmented strands hang clear of the pedestrian passage.
  for(let i=0;i<103;i++){
    const h=.25+.37*Math.sin(i*5)**2,u=(i-51)*w/104;
    a.block(b,u,lo-.23-h*.5,.014,.011,h,.012,brass);
    for(let j=0;j<h/.088;j++)a.face(b,u,lo-.23-.088*j,-.004,.029,.049,gold);
  }
  for(let j=0;j<=6;j++){
    const v=j/6*4.98;
    a.block(b,0,hi-.159,v,w,.085,.078,silver);
  }
  a.rug(b,0,hi,2.51,w,5.03,glass(0x5c7e92,.27));
  a.block(b,0,hi,.14,w,.184,.32,frame);
  mill.print.sign(a,b,2.19,hi+.636,-.05,4.89,1.29,'SAIGON',0xdce7ff,1,2.35);
  mill.print.sign(a,b,-2.538,hi+.636,-.05,5.03,1.29,'CENTRE',0x56caff,1,2.56);
  for(let j=0;j<13;j++){
    const u=(j-6)*.75;
    a.block(b,u,hi+.51,.131,.036,.947,.046,black);
  }
}
export function envelope(a:Atelier,mill:Mill) {
  const w=sides(PODIUM),roof=ROOF+.35;
  for(const [i,b]of w.entries()){
    const high=i<=4?roof:16.89;
    if(i===0){
      flowerWall(a,b,true);fluted(a,b,22.64,roof);
      mill.print.sign(a,b,0,24.93,-.42,11.3,1.67,'SAIGON CENTRE',0xe5fffc,1,1.76);
      mill.print.sign(a,b,0,15.96,-.36,8.97,1.59,'MIZUHANA',0x54252f,1,.25);
    }else if(i===1||i===w.length-1){
      const k=i===1?-1:1,size=i===1?19.25:21.8;
      const pattern=panel(b,k*(b.width-size)/2,0,size);
      flowerWall(a,pattern,false);fluted(a,pattern,22.64,roof);
      if(i===1)fluted(a,panel(b,size/2,0,b.width-size),6.35,roof);
      else{
        const cubeW=13.8;
        const central=panel(b,(cubeW-size)/2,0,b.width-size-cubeW);
        fluted(a,central,6.35,high);
        const upper=LEVELS[6].walls.at(-1)!;
        fluted(a,panel(upper,-size/2,0,upper.width-size),high,roof);
        const cube=panel(b,-(b.width-cubeW)/2,0,cubeW);
        glazed(a,cube,6.32,high,glass(0x6391a9,.28),1.75,anodized);
        for(let y=6.39;y<high;y+=2.15)a.block(cube,0,y,0,cube.width,.063,.185,anodized);
      }
    }else if(i===7||i===8){
      glazed(a,b,6.28,high,glass(0x799fb5,.17),1.84,anodized);
      for(let y=6.4;y<high;y+=2.12)a.block(b,0,y,-.04,b.width,.088,.158,anodized);
    }else{
      fluted(a,b,6.31,high);
      if(i===5)fluted(a,panel(b,-(b.width-47.4)/2,0,47.4),high,roof);
    }
    a.block(b,0,6.354,0,b.width,.26,.57,silver);
    a.block(b,0,6.236,-.199,b.width,.05,.18,light(0xffecce,1.2));
    a.block(b,0,high,0,b.width,.25,.59,steel(0xa0a7a6));
  }
  const top=LEVELS[6];
  a.plane(top.outline,ROOF,paint(0x9c9c90,Finish.granite));
  for(const [i,b]of top.walls.entries()){
    if(i>=6&&i<=8){
      const panels=glass(0x74a5bc,.33);
      if(i===7) {
        for(const fixed of gardenFixed.slice(0,2))glazed(a,fixed,LEVELS[5].y,roof,panels,1.7,anodized);
        glazed(a,gardenGate,LEVELS[5].y+3.272,roof,panels,1.7,anodized);
      }else glazed(a,b,LEVELS[5].y,roof,panels,1.7,anodized);
      a.block(b,0,22.24,0,b.width,.31,.47,silver);
    }
    a.block(b,0,roof+.41,0,b.width,.84,.21,silver);
  }
  glassBox(a,mill);
  for(const b of [axis(7.8,-33),axis(12,31)])for(let k=-3;k<=3;k++){
    const [x,z]=point(b,0,k*2.4);
    a.box(x,5.31,z,5.3,.043,.064,light(0xffeac0,1.48));
  }
}
