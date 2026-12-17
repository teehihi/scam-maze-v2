import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { Atelier, Finish, axis } from './atelier';
import { brandAtlasCapacity, brandAtlasCell, brandAtlasWidth, brandAtlasHeight } from './brandAtlas';
import { makePrintRoom } from './printRoom';

it('leaves eight texels between all stable artwork slots and the edges', () => {
  const slots=Array.from({length:brandAtlasCapacity},(_,index)=>brandAtlasCell(index));
  expect(slots).toHaveLength(300);
  for(let i=0;i<slots.length;i++){
    const [x,y,w,h]=slots[i];
    expect(w/h).toBe(3);
    expect(Math.min(x,y,brandAtlasWidth-x-w,brandAtlasHeight-y-h)).toBeGreaterThanOrEqual(8);
    for(const [u,v,ow,oh] of slots.slice(i+1)){
      if(x<u+ow+8&&x+w+8>u&&y<v+oh+8&&y+h+8>v)
        throw new Error('Brand atlas slot overlaps: '+i);
    }
  }
  for(const invalid of [-1,brandAtlasCapacity,1.5,Infinity,NaN]) expect(()=>brandAtlasCell(invalid)).toThrow(RangeError);
});

it('registers original brand marks in unique slots and still chooses the old page for legacy signs',()=>{
  const source=readFileSync('src/features/citymap/saigonCentre/printRoom.ts','utf8');
  const newMarks=[...source.matchAll(/'([^']+)'\s*:\s*extraLogo\([^,]+,\s*'[^']*',\s*(\d+),/g)];
  expect(newMarks.length).toBeGreaterThanOrEqual(2);
  expect(new Set(newMarks.map(mark=>mark[1])).size).toBe(newMarks.length);
  expect(new Set(newMarks.map(mark=>mark[2])).size).toBe(newMarks.length);
  for(const mark of newMarks) expect(()=>brandAtlasCell(Number(mark[2]))).not.toThrow();
  const room=makePrintRoom(),a=new Atelier(),face=vi.spyOn(a,'face'),front=axis(0,0);
  try{
    expect(room.tenantArtwork.value).toBeNull();
    expect(room.suppliedSign('L3-29',a,front,0,1,0,.3)).toBe(true);
    expect(face.mock.calls.at(-1)?.[6]).toMatchObject({finish:Finish.sign});
    expect(room.tenantArtwork.value).toBeNull();
    for(const mark of newMarks){
      const [x,y,w,h]=brandAtlasCell(Number(mark[2]));
      expect(room.suppliedSign(mark[1],a,front,0,1,0,.3,true)).toBe(true);
      expect(face.mock.calls.at(-1)?.[6]).toMatchObject({finish:Finish.tenantArtwork});
      expect(face.mock.calls.at(-1)?.[7]).toEqual([
        (x+1)/brandAtlasWidth,1-(y+h-1)/brandAtlasHeight,
        (x+w-1)/brandAtlasWidth,1-(y+1)/brandAtlasHeight,
      ]);
    }
    expect(room.tenantArtwork.value?.image).toMatchObject({width:brandAtlasWidth,height:brandAtlasHeight});
    expect(room.sheet.image).toMatchObject({width:2048,height:4096});
  }finally{
    room.dispose();
  }
  expect(room.tenantArtwork.value).toBeNull();
});
