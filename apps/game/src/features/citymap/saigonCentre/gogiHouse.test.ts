import { Box3, Group, Mesh, ShaderMaterial } from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch, Finish } from './atelier';
import type { Joinery } from './casework';
import { diningCeiling, restaurantHead, restaurantSoffit } from './diningFront';
import { diningRoom } from './diningRoom';
import { floorPlan, furnish, furnishingAt } from './fit';
import { point, project, type Point } from './geometry';
import { gogiExhaust, gogiHouseScheme, gogiHouseUnit } from './gogiHouse';
import { gogiLightField, gogiSpots } from './gogiLighting';
import { sharingTable } from './gogiPlan';
import { gogiBench } from './gogiSeats';
import { gogiGrill } from './gogiTable';
import { gogiUtensils } from './gogiUtensils';
import { gogiTongs } from './gogiTongs';
import { coolerDrink, gogiBeverages, napkinBox, sauceBottle } from './gogiServiceProps';
import furniture from './art/gogi-dining-mesh.json';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck = LEVELS.find(d => d.label === 'L5')!;
const room = floorPlan(deck).rooms.find(r => r.s.id === gogiHouseUnit)!;
const { s, items } = room, st = interiorScheme(s);
const grills = items.filter(i => i.kind === 'booth' || i.kind === 'table');

it('keeps the original lease, opening, approved sign and 3.356 m ceiling', () => {
  expect(s).toMatchObject({ name: 'KHÓI', displayName: 'GOGÌ HOUSE', use: 'grill', entry: 5.2 });
  expect(s.width).toBeCloseTo(15.94);
  expect(s.depth).toBeCloseTo(13.73);
  expect(room.walls).toEqual(furnish({ ...s, id: 'L5-generic' }).walls);
  expect(furnish({ ...s, displayName: s.name }).items).toEqual(items);
  expect(st).toEqual(gogiHouseScheme(interiorScheme({ ...s, id: 'L5-generic' })));
  const a = new Atelier(), block = vi.spyOn(a, 'block');
  const print = { suppliedSign: vi.fn<Mill['print']['suppliedSign']>(() => true), sign: vi.fn<Mill['print']['sign']>() };
  restaurantHead(a, deck, s, { print } as unknown as Mill, st, true);
  expect(print.suppliedSign.mock.calls[0]?.slice(0, 4)).toEqual([s.id, a, s.front, 0]);
  // The two small cuisine labels are separate from the approved logo.
  expect(print.sign.mock.calls.map(args => args[7])).toEqual(['QUÁN THỊT NƯỚNG', 'HÀN QUỐC']);
  expect(diningCeiling).toBe(3.356);
  block.mockClear();
  restaurantSoffit(a, deck, s, st);
  expect(block.mock.calls.some(([, , y, , , h]) => Math.abs(y - h / 2 - deck.y - diningCeiling) < 1e-9)).toBe(true);
});

it('leaves a continuous player route through the door, along the booths and around the runner', () => {
  const motion = createCentreMotion(furnishingAt);
  const route = (path: Point[]) => {
    for (let j = 1; j < path.length; ++j) {
      const [u, v] = path[j - 1], [toU, toV] = path[j];
      const steps = Math.ceil(Math.hypot(toU - u, toV - v) / .08);
      for (let n = 0; n <= steps; n++) {
        const [x, z] = point(s.front, u + (toU - u) * n / steps, v + (toV - v) * n / steps);
        expect(motion.canStand(deck, x, z, deck.y, .32, true), 'blocked at ' + project(s.front, x, z)).toBe(true);
      }
    }
  };
  try {
    route([[0, -1], [0, 8.89], [-2.12, 8.89], [-2.12, 11.08]]);
    route([[0, 1.83], [-5.21, 1.83], [-5.21, 8.34], [0, 8.34]]);
    route([[0, 9.08], [5.05, 9.08], [5.05, 1.14]]);
    for (const { b } of items) expect(motion.canStand(deck, b.x, b.z, deck.y, .32, true)).toBe(false);
  } finally { motion.dispose(); }
});

it('keeps the host left and seating right, with a flue and inset well at each grill', () => {
  const side = (kind: string) => {
    const { b } = items.find(i => i.kind === kind)!;
    return project(s.front, b.x, b.z)[0];
  };
  expect(side('host')).toBeGreaterThan(0);
  expect(side('seat')).toBeLessThan(0);
  expect(side('directory')).toBeLessThan(side('seat'));
  expect(Math.max(...items.filter(i => i.kind === 'counter').map(i => i.b.width))).toBeLessThan(4);
  expect(items.filter(i => i.kind === 'cart')).toHaveLength(1);
  expect(grills.some(i => i.kind === 'table')).toBe(true);
  expect(grills.filter(i => i.kind === 'booth').length).toBeGreaterThan(8);
  const put = vi.fn<Joinery['put']>();
  let covered = 0;
  for (const i of grills) {
    put.mockClear();
    diningRoom({ a: new Atelier(), s, y: deck.y, soffit: deck.soffit, st, mill: {} as Mill, put }, room, i);
    const calls = put.mock.calls;
    if (calls.some(([key]) => key.includes('grill cover'))) {
      ++covered;
      expect(calls.some(([key]) => key.includes('exhaust -'))).toBe(true);
    }
    const backs = calls.filter(([key]) => key.includes('timber booth'));
    expect(backs.map(([, , at, u, , v]) => [at, u, v])).toEqual(i.kind === 'booth' ? [[i.b, 0, .709]] : []);
    expect(calls.filter(([key]) => key.includes('oak chair'))).toHaveLength(i.kind === 'booth' ? 2 : 4);
    for (const kind of ['exhaust', 'inset charcoal grill']) {
      const pair = calls.filter(([key]) => key.includes(kind));
      expect(pair).toHaveLength(1);
      expect(pair[0][2]).toBe(i.b);
      expect([pair[0][3], pair[0][5]]).toEqual([0, 0]);
    }
  }
  expect(covered).toBe(2);
});

it('fits the modelled bench, grill and lowered inlet into their furniture envelopes', () => {
  const mat = new ShaderMaterial();
  const bounds = (make: (a: Atelier) => void) => {
    const a = new Atelier();
    make(a);
    const g = a.emit(new Group(), { solid: mat, clear: mat, shadow: mat }, 'GoGi fixture');
    // Floor shadows intentionally extend past the furniture footprint.
    try { return new Box3().setFromObject(g.children.find(o => o.name.endsWith('-solid'))!, true); }
    finally { discardBatch(g); }
  };
  try {
    const bench = bounds(gogiBench);
    expect(bench.max.x).toBeCloseTo(.91, 3);
    expect(bench.max.z + .709).toBeLessThan(1);
    expect(bench.max.y).toBeLessThan(1.01);
    const table = bounds(a => gogiGrill(a, st.top));
    expect(table.max.y).toBeLessThan(.8);
    expect(table.max.z).toBeLessThan(.44);
    const flue = bounds(a => gogiExhaust(a, axis(0, 0), 0, diningCeiling, .078));
    expect(flue.min.y).toBeGreaterThan(1.25);
    expect(flue.min.y).toBeLessThan(1.45);
    expect(flue.max.y).toBeLessThan(diningCeiling);
    expect(flue.max.x).toBeLessThan(.24);
  } finally { mat.dispose(); }
});

it('fits the complete dining installation inside the lease and ceiling', () => {
  const a = new Atelier(), root = new Group(), library = sampleLibrary();
  const studio = { solid: new ShaderMaterial(), shadow: new ShaderMaterial(), clear: new ShaderMaterial() };
  const batch = library.batch(studio);
  const mill = { print: { sign: vi.fn(), suppliedSign: vi.fn(() => true) } } as unknown as Mill;
  const c: Joinery = { a, s, y: deck.y, soffit: deck.soffit, st, mill, put: batch.put };
  try {
    restaurantSoffit(a, deck, s, st);
    for (const item of items) diningRoom(c, room, item);
    a.emit(root, studio, 'GoGi interior');
    batch.emit(root);
    root.updateMatrixWorld();
    const bounds = new Box3();
    root.traverse(o => {
      if (o instanceof Mesh && o.material !== studio.shadow)
        bounds.union(new Box3().setFromObject(o, true));
    });
    for (const x of [bounds.min.x, bounds.max.x]) for (const z of [bounds.min.z, bounds.max.z]) {
      const [u, v] = project(s.front, x, z);
      expect(Math.abs(u)).toBeLessThan(s.width / 2);
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThan(s.depth);
    }
    expect(bounds.min.y).toBeGreaterThanOrEqual(deck.y - .001);
    // The slab extends 168 mm above its unchanged clear height.
    expect(bounds.max.y).toBeLessThan(deck.y + diningCeiling + .169);
  } finally {
    discardBatch(root);
    for (const mat of Object.values(studio)) mat.dispose();
  }
  expect(library.size).toBe(0);
});

it('lights each inset well from the same plan and leaves the walking lane clear', () => {
  const map = gogiLightField(s);
  const { data, width, height } = map.image;
  if (!(data instanceof Uint8Array)) throw new Error('Expected a byte-per-channel light map');
  const at = (u: number, v: number, channel: number) => {
    const x = Math.floor(width * (.5 + u / s.width)), z = Math.floor(height * v / s.depth);
    return data[4 * (width * z + x) + channel];
  };
  try {
    for (const { b } of grills) {
      const [u, v] = project(s.front, b.x, b.z);
      const lamp = at(u, v, 0);
      if (sharingTable(u, v)) {
        expect(lamp).toBeGreaterThan(120);
        expect(lamp).toBeLessThan(145);
      } else expect(lamp).toBeGreaterThan(198);
      expect(at(u, v, 3)).toBeGreaterThan(200);
    }
    expect(at(0, 5, 0)).toBe(0);
    expect(at(0, 5, 3)).toBe(0);
    expect(at(-.798, 9.92, 3)).toBeGreaterThan(185); // runner cart contact
    // Two track heads keep their separate pool strengths rather than
    // flattening into one material-independent stamp across the room.
    expect(at(...gogiSpots[0], 1)).toBeGreaterThan(222);
    expect(at(...gogiSpots[1], 1)).toBeLessThan(169);
  } finally { map.dispose(); }
});

it('draws thin rounded GoGi steel utensils with a real spoon well and stable rests', () => {
  const a = new Atelier(), mat = new ShaderMaterial();
  gogiUtensils(a);
  const group = a.emit(new Group(), { solid: mat, shadow: mat, clear: mat }, 'GoGi cutlery');
  try {
    const mesh = group.children.find(o => o.name.endsWith('-solid')) as Mesh;
    const pos = mesh.geometry.getAttribute('position');
    const pts = Array.from({ length: pos.count }, (_, i) => ({
      x: pos.getX(i), y: pos.getY(i), z: pos.getZ(i),
    }));
    const narrow = pts.filter(({z}) => z > .058 && z < .092);
    const chop = narrow.filter(({x}) => x > .119 && x < .135);
    const handle = narrow.filter(({x}) => x > .159);
    const extent = (points: typeof pts, axis: 'x' | 'y' | 'z') =>
      Math.max(...points.map(p => p[axis])) - Math.min(...points.map(p => p[axis]));
    expect(extent(chop, 'x')).toBeLessThan(.0065);
    expect(extent(chop, 'x')).toBeGreaterThan(.0042);
    expect(extent(pts.filter(({x})=>x>.155),'z')).toBeCloseTo(.210,2);
    expect(extent(pts.filter(({x})=>x>.12&&x<.134),'z')).toBeCloseTo(.230,2);
    expect(extent(handle, 'x')).toBeLessThan(.014);
    const center = pts.filter(({x,z}) => Math.abs(x-.1771) < .0023 && Math.abs(z+.0965) < .0024);
    const rim = pts.filter(({x,z}) => x > .1931 && Math.abs(z+.0965) < .007);
    expect(Math.min(...rim.map(p => p.y)) - Math.max(...center.map(p => p.y))).toBeGreaterThan(.0043);
    expect(Math.min(...pts.map(p => p.y))).toBeGreaterThan(0);
    expect(Math.min(...pts.filter(({z}) => z > .08).map(p => p.y))).toBeLessThan(.0012);
    const supported = pts.filter(({x,z}) => x < .132 && x > .124 && Math.abs(z+.041) <= .0112);
    expect(supported.some(({y}) => y >= .0147 && y < .017)).toBe(true);
    // Verify the metal carries genuine local texture charts, including the
    // spoon's planar UVs across its draw and the normalized stem length.
    const uv=mesh.geometry.getAttribute('uv');
    const chart=pts.map((p,n)=>({ ...p,u:uv.getX(n),v:uv.getY(n) }));
    const scoop=chart.filter(({x,z})=>x>.157&&z<-.071);
    const handleChart=chart.filter(({x,z})=>x>.16&&z>-.055);
    expect(Math.max(...scoop.map(p=>p.u))-Math.min(...scoop.map(p=>p.u))).toBeGreaterThan(.66);
    expect(Math.max(...scoop.map(p=>p.v))-Math.min(...scoop.map(p=>p.v))).toBeGreaterThan(.76);
    expect(Math.max(...handleChart.map(p=>p.v))-Math.min(...handleChart.map(p=>p.v))).toBeGreaterThan(.63);
  } finally {
    discardBatch(group);
    mat.dispose();
  }
});

it('forms one 242 mm tabletop spring tong with opposed jaws and real resting contact', () => {
  const a=new Atelier(), mat=new ShaderMaterial();
  gogiTongs(a);
  const group=a.emit(new Group(),{ solid:mat, shadow:mat, clear:mat },'GoGi spring tong');
  try {
    const mesh=group.children.find(o=>o.name.endsWith('-solid')) as Mesh;
    const p=mesh.geometry.getAttribute('position');
    const points=Array.from({length:p.count},(_,i)=>({x:p.getX(i),y:p.getY(i),z:p.getZ(i)}));
    expect(Math.max(...points.map(v=>v.z))-Math.min(...points.map(v=>v.z))).toBeCloseTo(.242,2);
    expect(Math.min(...points.map(v=>v.y))).toBeCloseTo(.00048,5);
    const width=Math.max(...points.map(v=>v.x))-Math.min(...points.map(v=>v.x));
    expect(width).toBeGreaterThan(.03);
    expect(width).toBeLessThan(.045);
    expect(points.some(({x,z})=>Math.abs(x)<.003&&z<.006)).toBe(true);
    const tips=points.filter(v=>v.z>.2422).map(v=>v.x).sort((a,b)=>a-b);
    const opening=Math.max(...tips.slice(1).map((x,i)=>x-tips[i]));
    expect(opening).toBeGreaterThan(.0028);
    // Relative to the grill center the resting tool remains beyond the
    // insert edge (.236 m), on the same side of the existing place mats.
    const angle=-1.34;
    const radial=({x,z}:{x:number;z:number})=>Math.hypot(.122+Math.cos(angle)*x+Math.sin(angle)*z,
      -.345-Math.sin(angle)*x+Math.cos(angle)*z);
    expect(Math.min(...points.map(radial))).toBeGreaterThan(.277);
  } finally {
    discardBatch(group);
    mat.dispose();
  }
});

it('keeps the Blender dining geometry within the GoGi footprint with real slab easing and UVs', () => {
  const tuples=(m:{p:number[]}) => Array.from({length:m.p.length/3},(_,k)=>m.p.slice(k*3,k*3+3));
  const slab=tuples(furniture.slab),wood=tuples(furniture.oak),seat=tuples(furniture.cushion);
  const min=(pts:number[][],axis:number)=>Math.min(...pts.map(p=>p[axis]));
  const max=(pts:number[][],axis:number)=>Math.max(...pts.map(p=>p[axis]));
  expect(max(slab,1)).toBeCloseTo(.759,4);
  expect(max(slab,1)-min(slab,1)).toBeCloseTo(.038,4);
  expect(max(slab,0)).toBeCloseTo(.754,4);
  expect(max(slab,2)).toBeCloseTo(.427,4);
  expect(new Set(slab.map(p=>p[1])).size).toBeGreaterThan(7);
  expect(Math.min(...slab.map(([x,,z])=>Math.hypot(x,z)))).toBeGreaterThan(.214);
  for(let n=0;n<furniture.slab.i.length;n+=3) {
    const [a,b,c]=furniture.slab.i.slice(n,n+3).map(i=>slab[i]);
    expect(Math.hypot((a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3)).toBeGreaterThan(.21);
  }
  expect(max(wood,1)).toBeLessThan(.842);
  expect(max(wood,1)).toBeGreaterThan(.806);
  expect(max(wood,0)).toBeLessThan(.232);
  expect(max(seat,1)).toBeCloseTo(.477,3);
  expect(furniture.oak.uv.length).toBe(wood.length*2);
  expect(Math.max(...furniture.cushion.uv)-Math.min(...furniture.cushion.uv)).toBeGreaterThan(4);
});

it('keeps updated service props seated inside their cart and cooler envelopes', () => {
  const material=new ShaderMaterial();
  const b=axis(0,0);
  const emit=(fn:(a:Atelier)=>void)=>{
    const a=new Atelier();fn(a);
    const group=a.emit(new Group(),{solid:material,shadow:material,clear:material},'GoGi prop');
    const mesh=group.children.find(o=>o.name.endsWith('-solid')) as Mesh;
    return {group,mesh,bounds:new Box3().setFromObject(mesh)};
  };
  try {
    for(let row=0;row<gogiBeverages.length;row++){
      const {group,mesh,bounds}=emit(a=>coolerDrink(a,b,0,0,0,row,2));
      try {
        expect(bounds.min.y).toBeGreaterThanOrEqual(-.00001);
        expect(bounds.max.y).toBeLessThan(.248);
        expect(bounds.max.x-bounds.min.x).toBeLessThan(.071);
        const traits=mesh.geometry.getAttribute('traits');
        const uv=mesh.geometry.getAttribute('uv');
        const labels=Array.from({length:traits.count},(_,i)=>i)
          .filter(i=>traits.getX(i)===Finish.gogiPropPaper);
        expect(labels.length).toBeGreaterThan(40);
        expect(labels.every(i=>uv.getX(i)>0&&uv.getX(i)<1&&uv.getY(i)>0&&uv.getY(i)<1)).toBe(true);
      } finally {discardBatch(group);}
    }
    for(const [fn,maxHeight] of [
      [(a:Atelier)=>sauceBottle(a,b,0,0,0,2),.2],
      [(a:Atelier)=>napkinBox(a,b,0,0,0),.156],
    ] as const) {
      const {group,bounds}=emit(fn);
      try {
        expect(bounds.min.y).toBeGreaterThanOrEqual(-.00001);
        expect(bounds.max.y).toBeLessThan(maxHeight);
      } finally {discardBatch(group);}
    }
  } finally {material.dispose();}
});
