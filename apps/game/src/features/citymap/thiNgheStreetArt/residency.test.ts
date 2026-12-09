import {describe, expect,it} from 'vitest';
import {readThiNgheFrontageOverride,selectDetailedFrontages as choose,useThiNgheFrontage} from './residency';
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

describe('normal Saigon frontage policy',()=>{
 it('uses the shared hardware render budget by default',()=>{
  expect(useThiNgheFrontage(false)).toBe(true);
  expect(useThiNgheFrontage(true)).toBe(false);
 });
 it('supports matched development views but ignores overrides in production',()=>{
  for(const value of ['0','1']){
   const params=new URLSearchParams({thiNgheArt:value});
   expect(readThiNgheFrontageOverride(params,true)).toBe(value==='1');
   expect(readThiNgheFrontageOverride(params,false)).toBeUndefined();
  }
  expect(readThiNgheFrontageOverride(new URLSearchParams(),true)).toBeUndefined();
  expect(readThiNgheFrontageOverride(new URLSearchParams({thiNgheArt:'other'}),true)).toBeUndefined();
  expect(useThiNgheFrontage(false,false)).toBe(false);
  expect(useThiNgheFrontage(true,true)).toBe(true);
 });
});
