import { Finish, paint, type Atelier, type Pigment, type UV, type V3 } from './atelier';
import source from './art/gogi-dining-mesh.json';

type Data = { p:number[]; n:number[]; uv:number[]; i:number[] };
type Part = keyof typeof source;
function vec3(data:number[]): V3[] {
  return Array.from({length:data.length/3},(_,i)=>[data[3*i],data[3*i+1],data[3*i+2]]);
}
function vec2(data:number[]): UV[] {
  return Array.from({length:data.length/2},(_,i)=>[data[2*i],data[2*i+1]]);
}
const models = new Map<Part,ReturnType<typeof geometry>>();
function geometry(data:Data) {
  return {p:vec3(data.p),n:vec3(data.n),uv:vec2(data.uv),i:data.i};
}
function emit(a:Atelier, part:Part, surface:Pigment) {
  let v=models.get(part);
  if(!v){v=geometry(source[part]);models.set(part,v);}
  a.retailMesh(v.p,v.n,v.i,surface,[0,0,0],0,v.uv);
}
const stone=paint(0xc5bda8,Finish.gogiDiningStone,.61);
const oak=paint(0x966542,Finish.gogiDiningWood,.62);
const woven=paint(0x898482,Finish.gogiDiningWoven,.89);
const welt=paint(0x5b514c,Finish.gogiDiningWoven,.93);
const glides=paint(0x282522,Finish.enamel,.94);
export function gogiBlenderChair(a:Atelier) {
  emit(a,'oak',oak);emit(a,'cushion',woven);emit(a,'welt',welt);emit(a,'glides',glides);
}
export function gogiBlenderSlab(a:Atelier) { emit(a,'slab',stone); }
