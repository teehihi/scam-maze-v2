import { expect, it, vi } from 'vitest';
import { Atelier, Finish, axis } from './atelier';
import { brandAtlasCapacity, brandAtlasCell, campaignAtlasCapacity, campaignAtlasCell, brandAtlasHeight, brandAtlasWidth } from './brandAtlas';
import { casework, type Joinery } from './casework';
import { drawCampaign, mallCampaign, surfaceBrand, tenantCampaign } from './campaignArtwork';
import { floorPlan } from './fit';
import { GROUND, LEVELS } from './plan';
import { makePrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

it('renders both owned COUCH wall ads as handbags, with its real public title', () => {
  const room = floorPlan(GROUND).rooms.find(r => r.s.id === 'L1-08')!;
  const a = new Atelier(), poster = vi.fn<Mill['print']['poster']>();
  const mill = {print:{poster, sign:vi.fn(), suppliedSign:vi.fn()}} as unknown as Mill;
  const c: Joinery = {a, s:room.s, y:GROUND.y, soffit:GROUND.soffit, st:interiorScheme(room.s), mill, put:vi.fn()};
  for (const item of room.items.filter(i => i.kind === 'wall')) casework(c,room,item);
  expect(poster.mock.calls.length).toBeGreaterThanOrEqual(2);
  for (const args of poster.mock.calls) expect(args[10]).toEqual({title:'COUCH',use:'bags'});
  expect(room.s.name).not.toBe('COUCH');
});

it('prints exactly one approved title, not the old text baked into a product', () => {
  const context = document.createElement('canvas').getContext('2d')!;
  const letters = vi.spyOn(context,'fillText');
  drawCampaign(context,{title:'COUCH',use:'bags'},0,0,69,106);
  expect(letters.mock.calls.map(([s])=>s)).toEqual(['COUCH']);
  expect(surfaceBrand({id:'L4-10',name:'NẾP'})).toBe('UNICOOL');
  expect(surfaceBrand({id:'L1-41',name:'ÉTÉ'})).toBe('ÉTÉ ROSELLE');
});

it('keeps bounded, non-overlapping campaign tiles separate from existing logos', () => {
  const room = makePrintRoom(), mount = new Atelier(), face = vi.spyOn(mount,'face'), bay = axis(0,0);
  const all = LEVELS.flatMap(d => floorPlan(d).rooms.filter(r=>r.s.displayName !== undefined).map(r=>tenantCampaign(r.s)));
  const distinct = new Set([...all,mallCampaign].map(({title,use})=>title+'|'+use));
  expect(distinct.size).toBeLessThanOrEqual(campaignAtlasCapacity);
  const limit = brandAtlasCell(brandAtlasCapacity-1);
  const start = campaignAtlasCell(0), end = campaignAtlasCell(campaignAtlasCapacity-1);
  expect(start[1]).toBeGreaterThan(limit[1]+limit[3]);
  expect(end[0]+end[2]).toBeLessThan(brandAtlasWidth);
  expect(end[1]+end[3]).toBeLessThan(brandAtlasHeight);
  try {
    const own = {title:'COUCH',use:'bags'} as const;
    room.poster(mount,bay,0,1,0,1,2,5,false,false,own);
    const first = face.mock.calls.at(-1);
    expect(first?.[6]).toMatchObject({finish:Finish.tenantArtwork});
    room.poster(mount,bay,1,1,0,1,2,0,true,false,own);
    expect(face.mock.calls.at(-1)?.[7]).toEqual(first?.[7]);
    expect(face.mock.calls.at(-1)?.[8]).toBe(true);
    room.poster(mount,bay,0,1,0,1,2,5,false,false,mallCampaign);
    expect(face.mock.calls.at(-1)?.[7]).not.toEqual(first?.[7]);
  } finally { room.dispose(); }
});
