import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { botanyProduct, botanyUnit } from './botanyRoom';
import type { Joinery } from './casework';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { hasVanity, vanityCounter, vanityFront } from './vanity';

const floor=LEVELS.find(d=>d.label==='L2')!;
const rooms=floorPlan(floor).rooms,room=rooms.find(r=>r.s.id===botanyUnit)!;
describe('THE BOTANY ROOM island',()=>{
  it('retains the MÁT island and original two sales fixture dimensions',()=>{
    const {s,items}=room;
    expect(s).toMatchObject({ name:'MÁT', displayName:'THE BOTANY ROOM', variant:825, form:'island', use:'cosmetics' });
    expect(s.depth).toBeCloseTo(1.64,5);
    expect(s.entry).toBeCloseTo(9.46,5);
    expect(items.map(i=>i.kind)).toEqual(['sales','sales']);
    expect(items.map(i=>[i.b.x,i.b.z]).flat()).toEqual([expect.closeTo(-13.365),expect.closeTo(7.86),expect.closeTo(-8.635),expect.closeTo(7.86)]);
    expect(items[0].b.width).toBeCloseTo(4.51,5);
    expect(items[1].depth).toBeCloseTo(1.52,5);
    expect(hasVanity(s)).toBe(true);
  });
  it('uses only the approved campaign on the real front and vanity paths with distinct stock',()=>{
    const s=room.s,a=new Atelier(),put=vi.fn<Joinery['put']>();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
      sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
    const mill={print} as unknown as Mill;
    const c={a,s,y:floor.y,soffit:floor.soffit,mill,put,st:interiorScheme(s)};
    storeFront(a,floor,room,mill,false);
    storeFront(a,floor,room,mill,true);
    for(const i of room.items)vanityCounter(c,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(10); // two sides at each fascia LOD plus two hero and four sales faces
    expect(print.suppliedSign.mock.calls.every(([id])=>id===botanyUnit)).toBe(true);
    expect(print.poster).not.toHaveBeenCalled();
    expect(print.sign.mock.calls.map(call=>call[7]).includes('M Á T')).toBe(false);
    expect(put.mock.calls.every(([key])=>key.startsWith('BOTANY ROOM '))).toBe(true);
    for(let j=0;j<3;j++)expect(put.mock.calls.some(([key])=>key.startsWith('BOTANY ROOM '+j+' '))).toBe(true);
    expect(put).toHaveBeenCalledTimes(92);
  });
  it('keeps neighboring LUXI LOOP signage separate from THE BOTANY ROOM',()=>{
    const deck=LEVELS.find(d=>d.label==='B1')!;
    const {s}=floorPlan(deck).rooms.find(r=>r.s.id==='B1-31')!;
    const a=new Atelier();
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
      sign:vi.fn<Mill['print']['sign']>()} as unknown as Mill['print'];
    vanityFront(a,deck,s,print,false);
    expect(vi.mocked(print.suppliedSign).mock.calls.map(([id])=>id)).toEqual(['B1-31','B1-31']);
    expect(print.sign).not.toHaveBeenCalled();
  });
  it('grounds the body-wash pump, butter jar and sachet in their existing tray size',()=>{
    const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
    try{
      for(const [kind,lim] of [[0,[.151,.286,.131]],[1,[.173,.141,.173]],[2,[.141,.194,.074]]] as const){
        const a=new Atelier();botanyProduct(a,kind,kind);
        const mesh=a.emit(new Group(),studio,'body product');
        try{
          const q=new Box3().setFromObject(mesh,true);
          expect(q.min.y).toBeCloseTo(0,3);
          [q.max.x-q.min.x,q.max.y-q.min.y,q.max.z-q.min.z].forEach((v,i)=>expect(v).toBeLessThan(lim[i]));
        } finally {discardBatch(mesh);}
      }
    } finally {mat.dispose();}
  });
});
