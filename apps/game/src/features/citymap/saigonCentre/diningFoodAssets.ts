import { Finish, paint, type Atelier, type Pigment, type UV, type V3 } from './atelier';
import source from './art/gogi-food-mesh.json';

type FoodGroup = 'meat' | 'pork' | 'leaf' | 'kimchi' | 'garlic' | 'chili' | 'sauce' | 'cap' | 'gill';
type FlatMesh = { p: number[]; n: number[]; uv: number[]; i: number[] };
export type DiningFood = keyof typeof source;
const pigment: Record<FoodGroup, Pigment> = {
  meat: paint(0x803028, Finish.diningRawBeef, .37),
  pork: paint(0xae5348, Finish.diningRawPork, .42),
  leaf: paint(0x4b7334, Finish.diningLeaf, .56),
  kimchi: paint(0xb2471f, Finish.diningKimchi, .44),
  garlic: paint(0xf2df9e, Finish.enamel, .52),
  chili: paint(0xab351d, Finish.enamel, .42),
  sauce: paint(0x69301b, Finish.enamel, .28),
  cap: paint(0xaf8963, Finish.diningShiitake, .64),
  gill: paint(0xc2a57d, Finish.enamel, .72),
};
function tuples3(a: readonly number[], scale:V3=[1,1,1]): V3[] {
  return Array.from({ length: a.length / 3 }, (_, i) => [a[3*i]*scale[0], a[3*i+1]*scale[1], a[3*i+2]*scale[2]]);
}
function tuples2(a: readonly number[]): UV[] {
  return Array.from({ length: a.length / 2 }, (_, i) => [a[2*i], a[2*i+1]]);
}
const cache = new Map<DiningFood, {p:V3[]; n:V3[]; uv:UV[]; i:number[]; skin:Pigment}[]>();
/** Asset axis is X/Z across the place and Y up, all in dining-scale metres. */
export function drawDiningFood(a:Atelier, food:DiningFood, offset:V3=[0,0,0]) {
  let parts=cache.get(food);
  if(!parts){
    parts=Object.entries(source[food] as Partial<Record<FoodGroup,FlatMesh>>).flatMap(([k,m]) => {
      if(!m?.i.length)return [];
      // Loose leaves occupy the larger serving plate without swallowing its rim.
      const scale:V3=k==='leaf'?[1.31,1.16,1.10]:[1,1,1];
      const n=tuples3(m.n,[1/scale[0],1/scale[1],1/scale[2]]).map(([x,y,z]):V3=>{
        const length=Math.hypot(x,y,z)||1;
        return [x/length,y/length,z/length];
      });
      return [{p:tuples3(m.p,scale),n,uv:tuples2(m.uv),i:m.i,skin:pigment[k as FoodGroup]}];
    });
    cache.set(food,parts);
  }
  for(const v of parts)a.retailMesh(v.p,v.n,v.i,v.skin,offset,0,v.uv);
}
