import { Finish, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

// Visual reference: Saigon Centre’s GoGi House directory and branch photos.
// https://shopping.saigoncentre.com.vn/vi/thuong-hieu/gogi-house
// https://pasgo.vn/nha-hang/nha-hang-gogi-house-saigon-centre-2396
export const gogiHouseUnit = 'L5-11';
// The supplied video shows honey-toned booth dividers and a dark ceiling grid.
// https://www.tiktok.com/@motminhthoi148/video/7551793910356528392
export const gogiTimber = veneer(0xb27848);
export const gogiCloth = paint(0x57514b, Finish.textile, .77);
const iron = steel(0x242526, .34), rim = steel(0x858280, .35);
const lamp = light(0xffce89, 1.25);
const charcoal = paint(0x514d48, Finish.brick, .79);
const grey = paint(0xb8ad9e, Finish.stone, .78);

export function gogiHouseScheme(s: Scheme): Scheme {
  return {...s, fascia:paint(0x2e2721,Finish.slats,.61), lining:charcoal, ceiling:0x272726,
    cabinetry:gogiTimber, top:paint(0xa8a6a1,Finish.stone,.72), fabric:gogiCloth, trim:iron,
    floor:paint(0x797672,Finish.stone,.89), backing:charcoal, end:grey, lamp};
}

// Black telescopic exhausts are aligned with existing table centers and never
// extend into an aisle. The existing 3.356m restaurant ceiling is unchanged.
export function gogiExhaust(a: Atelier, b: Bay, floor: number, ceiling: number) {
  const base = floor + 2.19;
  const at = (h: number) => locate(b,0,h,0);
  const shaftStart = base+.27;
  a.tube(at(shaftStart),at(ceiling-.025),.084,iron,12);
  a.tube(at(shaftStart+.23),at(shaftStart+.28),.089,rim,12);
  a.round(...at(ceiling-.034),.143,.058,iron,12);
  form(a,b,0,base,0,[[0,.225,.225],[.038,.238,.238],[.092,.232,.232],
    [.149,.194,.194],[.211,.119,.119],[.25,.088,.088]],iron,16);
  a.round(...at(base+.023),.226,.020,iron,16);
  a.round(...at(base+.014),.188,.017,iron,16);
}

// Reuse each cast-in table ring and chairs. Add the grill grate and distinct
// tabletop panchan rather than placing new furniture or collision objects.
export function gogiTabletop(a: Atelier, b: Bay, top: number, variant: number) {
  a.round(...locate(b,0,top+.009,0),.203,.018,rim,18);
  a.round(...locate(b,0,top+.019,0),.184,.012,iron,18);
  for(let j=-4;j<=4;j++){
    const u=j*.031, run=2*Math.sqrt(.177**2-u**2);
    a.block(b,u,top+.027,0,.008,.009,run,rim);
  }
  for(let i=0;i<3;i++){
    const x=.33+i*.108, s=variant%2?1:-1;
    a.round(...locate(b,x,top+.012,s*.034),.048,.025,0xebe0cd,12,.034);
    a.round(...locate(b,x,top+.030,s*.034),.034,.012,[0x9e3623,0x566047,0xa77739][i],10);
  }
}

// Original monochrome hanok-line panels, proportioned to the previous mural
// frame. No copied branch photo or real-world marks are shipped.
export function gogiWall(a:Atelier,b:Bay,y:number,len:number) {
  a.block(b,0,y,0,len,1.453,.052,iron);
  a.face(b,0,y,-.028,len-.061,1.389,grey);
  const N=Math.max(2,Math.round(len/2.17)), panel=len/N;
  for(let i=0;i<N;i++){
    const u=(i-(N-1)/2)*panel;
    const line=(x:number,t:number,v:number,k:number,thick=.014)=>
      a.beam(locate(b,u+x,y+t,-.035),locate(b,u+v,y+k,-.035),thick,thick,iron);
    const w=panel*.357;
    line(-w,-.39,w,-.39,.028); line(-w,.02,w,.02,.027);
    line(-w-.135,.19,-w*.65,.083,.039); line(-w*.65,.083,w*.65,.083,.031); line(w*.65,.083,w+.135,.19,.039);
    line(-w+.06,.12,-w*.36,.328,.027); line(-w*.36,.328,w*.36,.328,.027); line(w*.36,.328,w-.06,.12,.027);
    for(const k of [-.86,-.49,.0,.49,.86]) line(k*w,-.37,k*w,.011,.023);
    line(-w+.065,-.19,w-.065,-.19,.009);
    a.block(b,u-panel*.5,y,-.054,.032,1.381,.023,gogiTimber);
  }
  for(const s of [-1,1])a.block(b,0,y+s*.683,-.041,len-.061,.029,.046,gogiTimber);
}

// Keep the booth envelope and aisle clearance. Only replace the visual back.
export function gogiBoothBack(a: Atelier) {
  for (const x of [-.855, -.292, .292, .855])
    a.box(x,.743,.241,.058,.476,.064,gogiTimber);
  // Broad staggered boards with quiet grain contrast, not an open railing.
  const cuts = [[-.88,-.42,.12,.88],[-.88,-.19,.50,.88],[-.88,-.59,.28,.88]];
  for (const [i,y] of [.59,.69,.79].entries())
    for(let j=0;j<3;j++){
      const l=cuts[i][j], r=cuts[i][j+1];
      a.box((l+r)/2,y,.244,r-l-.003,.097,.052,
        veneer([0x995d31,0xb37844,0xad6c38,0xb9814c][(i*3+j)%4]));
    }
  a.box(0,.936,.238,1.804,.081,.086,gogiTimber);
}

// Dark recessed grid and warm square downlights above the existing room.
export function gogiCeilingGrid(a: Atelier, b: Bay, width: number, depth: number, h: number) {
  const columns = Math.max(2, Math.round((width-.55)/1.76));
  const rows = Math.max(2, Math.round((depth-.55)/1.74));
  const spanW=width-.44, spanD=depth-.44;
  for(let i=0;i<=columns;i++)
    a.block(b,spanW*(i/columns-.5),h-.026,depth/2,.088,.067,spanD,iron);
  for(let j=0;j<=rows;j++)
    a.block(b,0,h-.026,.22+spanD*j/rows,spanW,.067,.09,iron);
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    const x=spanW*((i+.5)/columns-.5), z=.22+spanD*(j+.5)/rows;
    if((i+j)%3===1){
      const w=Math.min(spanW/columns-.10,1.63), d=Math.min(spanD/rows-.10,1.41);
      a.block(b,x,h-.033,z,w,.049,d,grey);
    }
    a.block(b,x,h-.067,z,.167,.048,.167,iron);
    a.block(b,x,h-.093,z,.104,.012,.104,lamp);
  }
}

// The exact-branch historical street-side photo shows a charcoal brick plinth
// and black lattice (rather than a timber/glass storefront). Fit it inside the
// already approved window bay and leave the door/corridor envelope alone.
// https://www.tripadvisor.co.uk/Restaurant_Review-g293925-d14888124-Reviews-Gogi_House_Saigon_Centre-Ho_Chi_Minh_City.html
export function gogiWindowLattice(a: Atelier, b: Bay, floor: number, sill: number, count: number) {
  const h=.44, sw=b.width/count;
  for(let j=0;j<count;j++) {
    const cx=sw*(j+.5)-b.width/2, panel=sw-.081;
    for(const k of [-1,1])
      a.block(b,cx,floor+sill+h/2+k*h/2,-.046,panel,.028,.06,iron);
    const pieces=Math.max(2,Math.round(panel/.22)), dx=panel/pieces;
    for(let n=0;n<pieces;n++){
      const x=cx-panel/2+n*dx;
      for(const k of [-1,1]){
        const bottom=floor+sill+.025, top=floor+sill+h-.025;
        a.beam(locate(b,x,bottom+(k>0?0:top-bottom),-.044),
          locate(b,x+dx,top-(k>0?0:top-bottom),-.044),.019,.021,iron);
      }
    }
  }
}

const tray = steel(0x8e8b82,.52), dish = paint(0xd7cdbb,Finish.enamel,.45);
export function gogiPlace(a: Atelier,b: Bay, m: number, k: number, top: number) {
  const x=m*.397,z=k*.224;
  a.block(b,x,top+.009,z,.212,.012,.147,tray);
  a.round(...locate(b,x-m*.015,top+.020,z),.064,.016,dish,12);
  for(const q of [-1,1])
    a.beam(locate(b,x+m*.092+q*.008,top+.017,z-.055),
      locate(b,x+m*.092+q*.008,top+.017,z+.057),.005,.006,tray);
}

// Original low tile-edge silhouette, inspired by the opening photo; remain
// inside the original header projection and clear of the entry sightline.
// https://znews.vn/asian-corner-goc-am-thuc-chau-a-tai-sai-gon-centre-post672091.html
export function gogiEave(a: Atelier, b: Bay, width: number, y: number) {
  const edge=steel(0x555259,.55), span=width-.08, count=Math.max(1,Math.round(span/.3)), pitch=span/count;
  a.block(b,0,y-.037,-.172,span,.055,.134,iron);
  for(let i=0;i<count;i++){
    const u=(i+.5)*pitch-span/2;
    for(let j=0;j<6;j++){
      const x1=u+(j/6-.5)*pitch,x2=u+((j+1)/6-.5)*pitch;
      const profile=(x:number)=>y+.057*Math.cos((x-u)*Math.PI/pitch);
      a.beam(locate(b,x1,profile(x1),-.221),locate(b,x2,profile(x2),-.221),.039,.066,edge);
    }
  }
}
