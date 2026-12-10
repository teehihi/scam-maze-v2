import { readFileSync, writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { compileDraftCity, withDraftCity } from './draftCityPlan';
import type { City } from './cityGen';
import type { Snapshot } from '../map-editor/types';
const snapshot:Snapshot={
 schema:1,base:'draft-city-test',bounds:[-100,-100,100,100],features:[
  {id:'base:sidewalk:808',kind:'sidewalk',geometry:'polygon',label:'Old walk',points:[[20,20],[22,20],[22,25],[20,25]]},
 ],
};
it('preserves draft identities, cuts and typed features; can compile the private local review payload',()=>{
 const geometry=JSON.stringify({schema:1,base:snapshot.base,ops:[
   {type:'delete',id:'base:sidewalk:808'},
   {type:'add',feature:{id:'draft:road:test',points:[[2,0],[15,4]],geometry:'line',kind:'road',label:'Link',width:4}},
 ]});
 const plan=compileDraftCity(snapshot,geometry);
 expect(plan.editCount).toBe(2);
 expect(plan.pavement.some(f=>f.id==='base:sidewalk:808')).toBe(false);
 expect(plan.pavement.some(f=>f.id.startsWith('__road-sidewalk:')&&f.id.includes('draft:road:test'))).toBe(true);
 const city=withDraftCity({streets:[],buildings:[]} as unknown as City,plan).city;
 expect(city.streets.map(x=>x.id)).toEqual(['draft:road:test']);
 const file=process.env.SC_DRAFT;
 if(file){
  const localSnapshot=JSON.parse(readFileSync('public/map-editor/saigon-v2.json','utf8')) as Snapshot;
  const plan=compileDraftCity(localSnapshot,readFileSync(file,'utf8'));
  writeFileSync('/tmp/scammaze-draft-review-plan.json', JSON.stringify(plan));
  console.log('compiled draft',plan.editCount,'edits',plan.conflicts.length,'overlaps',plan.pavement.length,'pavement parts');
 }
});
