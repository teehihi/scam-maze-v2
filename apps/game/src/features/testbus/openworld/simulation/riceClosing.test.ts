import { expect,it } from 'vitest';
import { riceClosingCue, ricePushAnchor,ricePushTurn } from './riceClosing';
import { sampleRiceTrading } from './riceTrading';

const frame=(minute:number)=>{
  const state=sampleRiceTrading(minute/60,2);
  return {...state, cue:riceClosingCue(minute,state.park)};
};
it('gets to each work point before folding, rolling or covering the stall',()=>{
  expect(frame(1239.5).cue).toMatchObject({travelling:true,action:'idle'});
  expect(frame(1240.07).cue).toMatchObject({travelling:false,action:'fold',contact:1});
  expect(frame(1243.2).cue).toMatchObject({travelling:true,action:'push',contact:1});
  expect(frame(1246.6).cue).toMatchObject({travelling:false,action:'tarp',contact:1});
  expect(frame(1247.1).tarp).toBe(1);
  expect(frame(1248).phase).toBe('closed');
});
it('walks around the stall, never through its cabinet or the umbrella base',()=>{
  for(let i=0;i<=1600;i++){
    const {cue,park}=frame(1232+i*.01);
    const centre=.615-.56*park;
    expect(Math.abs(cue.x-centre)>.36||Math.abs(cue.z-2.05)>.86).toBe(true);
    expect(Math.hypot(cue.x-.245,cue.z-1.65)).toBeGreaterThan(.27);
  }
});
it('moves the hands and stance with the cart, not independently of the wheels',()=>{
  const start=frame(1243);
  for(let i=0;i<=40;i++){
    const {cue,park}=frame(1243+i*.01);
    expect(cue.contact).toBeCloseTo(1,6);
    expect(cue.x-(.615+ricePushAnchor.z-.56*park)).toBeCloseTo(start.cue.x-(.615+ricePushAnchor.z),6);
    expect(cue.z).toBeCloseTo(2.05-ricePushAnchor.x,6);
  }
  const sample=frame(1246.65);
  frame(917);
  expect(frame(1246.65)).toEqual(sample);
});

it('squares the shoulders into the push across different baked yaw angles',()=>{
  const f=[-.12,.02,.58,2.9,-3.08];
  for(const angle of f){
    const turn=ricePushTurn(Math.cos(angle),Math.sin(angle),-1,0);
    expect(Math.cos(angle-turn)).toBeCloseTo(-1,6);
    expect(Math.sin(angle-turn)).toBeCloseTo(0,6);
  }
});
