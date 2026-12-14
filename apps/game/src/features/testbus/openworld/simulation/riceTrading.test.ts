import { describe,expect,it } from 'vitest';
import { publicRiceHours,sampleRiceTrading } from './riceTrading';
import { grillGrip } from '../world/riceGrillLife';
import { underVendorCanopy } from '../world/binhTayRainShelter';

describe('Hạnh calendar + stock',()=>{
  const at=(minute:number,day=2)=>sampleRiceTrading(minute/60,day);
  it('opens in stages, drains the hot station before packing and keeps the goods closed overnight',()=>{
    expect(at(354).phase).toBe('closed');
    expect(at(401)).toMatchObject({phase:'preparing',cover:0,heat:0});
    expect(at(405)).toMatchObject({phase:'preparing',cover:1,heat:0});
    expect(at(420)).toMatchObject({phase:'selling',heat:1,cover:1,tarp:0,park:0});
    expect(at(1211).phase).toBe('finishing');
    expect(at(1232)).toMatchObject({phase:'packing',heat:0});
    expect(at(1240.15).cover).toBeGreaterThan(0);
    expect(at(1240.15).cover).toBeLessThan(1);
    expect(at(1248)).toMatchObject({phase:'closed',heat:0,cover:0,tarp:1,park:1,cuts:[]});
    expect(publicRiceHours(6)).toBe(false);
    expect(publicRiceHours(9)).toBe(true);
    expect(publicRiceHours(21)).toBe(false);
  });
  it('models each side separately and replays a shift identically after leaving or saving',()=>{
    for (const day of [1,2,5,7]){
      const before=at(421.55,day);
      const tape=Array.from({length:765},(_,i)=>at(420.45+i*.018,day));
      const states=tape.map(f=>f.cuts[0]).filter(Boolean);
      expect(states.some(f=>f.location==='raw'&&!f.a&&!f.b)).toBe(true);
      expect(states.some(f=>f.location==='grate'&&f.a>.5&&!f.b&&!f.turned)).toBe(true);
      expect(states.some(f=>f.location==='grate'&&f.b>0&&f.turned)).toBe(true);
      expect(states.some(f=>f.location==='cooked'&&f.a>.89&&f.b>.89)).toBe(true);
      expect(states.some(f=>f.location==='sold')).toBe(true);
      expect(tape.some(f=>f.work?.kind==='flip')).toBe(true);
      expect(at(421.55,day)).toEqual(before);
      expect(at(1450,day).cuts).toEqual([]);
    }
  });
  it('only carries cuts across the grill while clamped, lands at the same height without jumps',()=>{
    for (const kind of ['load','plate','flip'] as const){
      const socket=(progress:number)=>grillGrip({kind,slot:1,progress});
      expect(socket(.275).clamped).toBe(false);
      expect(socket(.5).clamped).toBe(true);
      expect(socket(.808).clamped).toBe(false);
      expect(socket(.29).contact.distanceTo(socket(0).contact)).toBeLessThan(0.000001);
      expect(socket(.80).contact.distanceTo(socket(1).contact)).toBeLessThan(0.000001);
      expect(socket(.54).contact.y).toBeGreaterThan(Math.max(socket(0).contact.y,socket(1).contact.y)+.06);
    }
  });
  it('starts and ends each pass at the physical tongs rack, before and after handling food',()=>{
    for(const kind of ['load','plate','flip'] as const){
      for(const slot of [0,1,2]){
        const pose=(progress:number)=>grillGrip({kind,slot,progress});
        const parked=pose(0), returned=pose(1);
        expect(parked.lift).toBe(0);
        expect(returned.lift).toBe(0);
        expect(parked.grip.distanceTo(returned.grip)).toBeLessThan(1e-7);
        expect(parked.toolRotation.angleTo(returned.toolRotation)).toBeLessThan(1e-7);
        expect(pose(.01).grip.distanceTo(parked.grip)).toBeLessThan(1e-7);
        expect(pose(.995).grip.distanceTo(returned.grip)).toBeLessThan(1e-7);
        expect(pose(.28).lift).toBe(1);
        expect(pose(.80).lift).toBe(1);
        for(const edge of [.05,.28,.81,.98]){
          expect(pose(edge-.0001).grip.distanceTo(pose(edge+.0001).grip)).toBeLessThan(.001);
        }
      }
    }
  });
  it('clips rain only inside the open octagon and below the cloth',()=>{
    const cover={x:11,z:-21,y:2.2,radius:1.05,rise:.46};
    expect(underVendorCanopy(cover,11,2.6,-21)).toBe(true);
    expect(underVendorCanopy(cover,11,2.72,-21)).toBe(false);
    expect(underVendorCanopy(cover,11+.99,1,-21+.99)).toBe(false);
    expect(underVendorCanopy({...cover,radius:0},11,0,-21)).toBe(false);
  });
});
