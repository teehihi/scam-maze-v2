import {expect,it} from 'vitest';
import {Vector3} from 'three';
import {movedAlexSun,wantsAlexSunPass} from './draftAlexSun';

it('keeps the lighting pass in the near street and above dusk',()=>{
 expect(wantsAlexSunPass(-5,-15,.4)).toBe(true);
 expect(wantsAlexSunPass(-5,-15,.05)).toBe(false);
 expect(wantsAlexSunPass(200,-15,.65)).toBe(false);
 expect(wantsAlexSunPass(-5,-150,.65)).toBe(false);
});
it('only refreshes moving sunlight when it crosses the angular threshold',()=>{
 const look=(a:number)=>new Vector3(Math.sin(a*Math.PI/180),Math.cos(a*Math.PI/180),0);
 expect(movedAlexSun(look(20),look(22))).toBe(false);
 expect(movedAlexSun(look(20),look(24))).toBe(true);
});
