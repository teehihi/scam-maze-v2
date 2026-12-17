import { describe, expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan } from './fit';
import { includes } from './geometry';
import { leLoiPerfumePanel } from './leLoiPerfumePanels';
import { cuts,LEVELS,ORIGIN_X,ORIGIN_Z } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const floor=LEVELS.find(d=>d.label==='L1')!;
const plan=floorPlan(floor);
function sample(unit:string,i:number){
  const room=plan.rooms.find(r=>r.s.id===unit)!;
  const item=room.items[i],s=room.s,a=new Atelier();
  const block=vi.spyOn(a,'block'),face=vi.spyOn(a,'face');
  const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>((id)=>id===unit),
    poster:vi.fn<Mill['print']['poster']>(), sign:vi.fn<Mill['print']['sign']>()};
  const mill={print} as unknown as Mill;
  const c:Joinery={a,s,y:floor.y,soffit:floor.soffit,mill,put:vi.fn<Joinery['put']>(),st:interiorScheme(s)};
  casework(c,room,item);
  return {c,block,face,print,item};
}
describe('Lê Lợi perfume campaign boards',()=>{
  it.each([['L1-05',0],['L1-06',1]] as const)(
    '%s wall %d retains its portrait frame but shows only its own approved art',(unit,num)=>{
      const {item,print,block,face}=sample(unit,num);
      expect(item.kind).toBe('wall');
      expect(item.depth).toBe(.711);
      expect(print.poster).not.toHaveBeenCalled();
      expect(print.suppliedSign).toHaveBeenCalledTimes(1);
      const [id,, ,x,y,v,h]=print.suppliedSign.mock.calls[0];
      expect(id).toBe(unit);
      expect(x).toBe(0);
      expect(y).toBeCloseTo(2.3777+2.249*.307,4);
      expect(v).toBeCloseTo(.105,4);
      expect(h*3).toBeCloseTo(1.218*.915,4);
      expect(face.mock.calls.some(([, ,cy,faceV,w,h])=>
        Math.abs(cy-2.3777)<.00001&&faceV===.109&&w===1.218&&Math.abs(h-2.249)<.00001)).toBe(true);
      expect(block.mock.calls.some(([, ,cy,place,w,h,d])=>
        Math.abs(cy-2.3777)<.00001&&place===.148&&w===1.27&&Math.abs(h-2.324)<.00001&&d===.073)).toBe(true);
    });
  it('does not replace neighboring campaigns, other fixtures or the standalone shop signs',()=>{
    const {c,item,print}=sample('L1-08',2);
    expect(print.suppliedSign).not.toHaveBeenCalled();
    expect(print.poster).toHaveBeenCalledTimes(1);
    expect(print.poster.mock.calls[0][7]).toBe(5); // COUCH control still uses its existing atlas row.
    expect(leLoiPerfumePanel(c,item.b,0,1.6,.11,1.22,2.2)).toBe(false);
    for(const [id,i] of [['L1-05',1],['L1-06',0],['L1-07',0]] as const){
      const x=sample(id,i);
      expect(leLoiPerfumePanel(x.c,x.item.b,i,1.6,.11,1.22,2.2)).toBe(false);
    }
  });
  it('keeps both native capture positions and their close alternates off authored barriers',()=>{
    for(const [x,z] of [[449.422,-51.581],[449.57,-50.356],[451.285,-54.046],[452.149,-54.016]]){
      const u=x-ORIGIN_X,v=z-ORIGIN_Z;
      expect(includes(floor.outline,u,v)).toBe(true);
      expect(cuts(floor).some(poly=>includes(poly,u,v))).toBe(false);
      expect(plan.blocked(u,v,.22)).toBe(false);
    }
  });
});
