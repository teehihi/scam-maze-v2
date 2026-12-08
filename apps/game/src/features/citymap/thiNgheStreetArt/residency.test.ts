import {describe, expect,it} from 'vitest';
import {selectDetailedFrontages as choose} from './residency';
const rows=Array.from({length:12},(_,i)=>({id:String(i).padStart(2,'0'),x:i*8,z:0}));
describe('Thị Nghè rollout residency',()=>{
 it('uses at most four of twelve rows and is deterministic across repeated camera positions',()=>{
  expect(choose(rows,20,0,new Set()).map(s=>s.id)).toEqual(['02','03','01','04']);
  expect(choose(rows.toReversed(),20,0,new Set()).map(s=>s.id)).toEqual(['02','03','01','04']);
 });
 it('holds a warm row past acquisition distance, then restores its legacy view',()=>{
  expect(choose([rows[0]],56,0,new Set())).toEqual([]);
  expect(choose([rows[0]],56,0,new Set(['00']))).toEqual([rows[0]]);
  expect(choose([rows[0]],64,0,new Set(['00']))).toEqual([]);
 });
});
