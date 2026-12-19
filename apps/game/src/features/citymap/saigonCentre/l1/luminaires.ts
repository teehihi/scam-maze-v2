import { Atelier, light, paint, steel, type V3 } from '../atelier';
import { turn } from './turned';
import bezel from './bezel.json';

const graphite=paint(0x252528,0,.63);
const satin=steel(0xc9beb0,.33);
const nickel=steel(0xacaaa6,.24);
const plaster=paint(0xeae6df,0,.73);
const reflector=steel(0xb7a789,.226);
const opal=light(0xffefda,3.1);

/** The metric GLB uses smooth normals along its cutouts. Split the planar
 * surfaces from the bore at exactly 90 degrees, including each tapped hole. */
function retainingPlate(a:Atelier) {
  const vertices:V3[]=[],normals:V3[]=[],indices:number[]=[];
  const split=new Map<number,number>();
  const point=(i:number):V3=>[bezel.xyz[3*i]*.000005,bezel.xyz[3*i+1]*.000005,bezel.xyz[3*i+2]*.000005];
  for(let f=0;f<bezel.ix.length;f+=3){
    const face=bezel.ix.slice(f,f+3);
    const [p,q,r]=face.map(point);
    const flat=p[1]===q[1]&&q[1]===r[1];
    const cross:V3=flat?[0,Math.sign(p[1]),0]:[
      (q[1]-p[1])*(r[2]-p[2])-(q[2]-p[2])*(r[1]-p[1]),0,
      (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]),
    ];
    const d=Math.hypot(...cross);
    for(const id of face){
      const key=id*2+Number(flat);
      if(!split.has(key)){
        split.set(key,vertices.length);
        vertices.push(point(id));
        normals.push([0,0,0]);
      }
      const i=split.get(key)!;
      indices.push(i);
      for(let j=0;j<3;j++)normals[i][j]+=cross[j]/d;
    }
  }
  for(const n of normals){
    const length=Math.hypot(...n);
    for(let j=0;j<3;j++)n[j]/=length;
  }
  a.retailMesh(vertices,normals,indices,satin,[0,-.019,0],0,vertices.map(([x,,z])=>[x,z]));
}

/** Flush 70 mm gimbal for the three elliptical lobby coves. All dimensions
 * relative to the underside of the plaster. A single instanced fitment. */
export function adjustable() {
  const a=new Atelier();
  retainingPlate(a);
  turn(a,[0,0,0],[[.035,-.021],[.036,-.023],[.058,-.023],[.060,-.021],
    [.065,-.004],[.072,-.004],[.073,-.001],[.072,.004]],plaster,32);
  turn(a,[0,0,0],[[.056,-.0232],[.057,-.024],[.059,-.024],[.06,-.023]],nickel,32);
  turn(a,[0,0,0],[[.017,-.003],[.017,-.006],[.021,-.009],[.0278,-.0231]],graphite,32);
  turn(a,[0,0,0],[[.018,-.0064],[.024,-.018],[.0245,-.019]],reflector,32);
  turn(a,[0,0,0],[[0,-.011],[.009,-.0104],[.0179,-.008],[.018,-.003]],opal,24);
  for(let j=0;j<4;j++){
    const angle=Math.PI*.5*j, x=Math.cos(angle)*.0315,z=Math.sin(angle)*.0315;
    a.round(x,-.0225,z,.00103,.0027,nickel,8);
    a.box(x,-.0239,z,.00167,.00022,.00032,graphite,angle+.16);
  }
  return a;
}

/** A deep annular baffle. The underside and the dark cutoff hide the
 * emitter at grazing angles as on the route along the display glass. */
export function downlight(a:Atelier,temperature:number){
  const origin:V3=[0,0,0];
  turn(a,origin,[[.059,-.033],[.064,-.035],[.089,-.035],[.093,-.032],[.115,.012]],plaster,24);
  turn(a,origin,[[.057,-.031],[.059,-.0355],[.066,-.0355],[.068,-.034]],satin,24);
  turn(a,origin,[[.035,.003],[.046,-.008],[.057,-.0355],[.059,-.0355]],graphite,24);
  turn(a,origin,[[.032,-.004],[.037,-.005],[.048,-.021]],reflector,20);
  turn(a,origin,[[0,-.011],[.018,-.01],[.0355,-.006],[.036,-.001]],light(temperature,3.46),20);
}

/** A slot diffuser with two scoops and clips, in the original opening. */
export function airReturn(a:Atelier,x:number,y:number,z:number){
  a.box(x,y-.013,z,.158,.031,2.25,plaster);
  a.box(x,y-.03,z,.129,.006,2.236,graphite);
  for(const side of [-1,1]){
    a.box(x+side*.076,y-.023,z,.011,.032,2.26,satin);
    a.box(x+side*.041,y-.034,z,.006,.014,2.239,nickel);
    a.box(x+side*.028,y-.04,z,.023,.003,2.239,plaster);
    a.box(x,y-.032,z+side*1.121,.15,.013,.011,satin);
  }
  a.box(x,y-.034,z,.015,.009,2.24,plaster);
  for(let i=-2;i<=2;i++)a.box(x,y-.034,z+.447*i,.13,.003,.006,graphite);
}

/** Access hatch, sprinkler escutcheon and fusible link on service rows. */
export function inspection(a:Atelier,x:number,y:number,z:number){
  a.box(x,y-.003,z,.591,.009,.591,steel(0x75716b,.5));
  a.box(x,y-.008,z,.579,.007,.579,plaster);
  a.box(x+.215,y-.013,z,.042,.004,.067,satin);
  a.round(x+.215,y-.016,z,.0095,.004,graphite,10);
  for(const sign of [-1,1])a.box(x-.281,y-.012,z+.184*sign,.015,.009,.068,nickel);
  const at:V3=[x+.484,y,z];
  turn(a,at,[[0,-.014],[.026,-.013],[.037,-.010],[.04,0]],satin,16);
  a.round(at[0],y-.021,z,.016,.016,nickel,12);
  a.round(at[0],y-.043,z,.005,.031,0xa43320,10);
  for(const sign of [-1,1])a.beam([at[0]+sign*.014,y-.025,z],[at[0]+sign*.009,y-.061,z],.005,.005,reflector);
  a.round(at[0],y-.061,z,.023,.005,satin,14);
}

/** Recessed transverse lighting in a shallow plaster pocket. */
export function lightSlot(a:Atelier,x:number,y:number,z:number,temperature:number){
  a.box(x,y-.014,z,2.801,.035,.207,plaster);
  a.box(x,y-.033,z,2.797,.008,.124,satin);
  for(const sign of [-1,1]){
    a.box(x,y-.052,z+sign*.086,2.8,.043,.044,plaster);
    a.box(x,y-.055,z+sign*.061,2.8,.021,.008,nickel);
  }
  a.box(x,y-.039,z,2.791,.008,.104,light(temperature,1.94));
  a.box(x+1.394,y-.04,z,.011,.012,.117,satin);
}
