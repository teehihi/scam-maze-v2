import { marlowScreenMarks, marlowUnit } from './marlowJunction';
import { teaBoutiqueItem, teaBoutiqueUnit } from './teaWorthGoldBoutique';
import { traVangBackbar, traVangDisplay, traVangTable, traVangUnit } from './traVang';
import { galleryLife } from './b2Life';
import * as T from 'three';
import { browserFrameWork } from '../../../game/world/streaming/frameWorkQueue';
import { Atelier, discardBatch } from './atelier';
import { apparel, departmentRail } from './apparel';
import { galleryDisplay } from './galleryDisplay';
import type { Library } from './assemblies';
import { b2Dining, b2FoodItem, bakeryReturn } from './b2Dining';
import { starducksUnit } from './starducks';
import { gogiHouseUnit } from './gogiPlan';
import { diningRoom } from './diningRoom';
import { mucOngTamItem, mucOngTamUnit } from './mucOngTam';
import { niospiraItem, niospiraUnit } from './niospira';
import { viveloraItem, viveloraUnit } from './vivelora';
import { hokavenItem, hokavenUnit } from './hokaven';
import { havaterraItem, havaterraUnit } from './havaterra';
import { paulierItem, paulierUnit } from './paulier';
import { moriyuzuItem, moriyuzuUnit } from './moriyuzu';
import { coffeeWall } from './lowerArcade';
import { marketItem } from './diningMarket';
import { waveUnit } from './sushiPlan';
import { waveProxy } from './sushiFront';
import { sushiCase } from './sushiService';
import { familyCase } from './familyFloor';
import { bookItem, distantBooks } from './bookShop';
import { collectorLights } from './collectibles';
import { teaItem } from './teaShop';
import { casework, proxyCase } from './casework';
import { floorPlan, type Item, type Room } from './fit';
import { borderDistance, project, type Bay } from './geometry';
import { hasShowroomLighting } from './hallLighting';
import { shoeArcade, trainers } from './footwear';
import { horology } from './horology';
import { leather } from './leather';
import { optics } from './optics';
import { STREET, type Deck } from './plan';
import { interiorScheme } from './shopStyles';
import { entryReturn } from './arcade';
import { storeFront } from './storeFront';
import { hasVanity, vanityCounter } from './vanity';
import type { Mill } from './studio';

type Fixtures = { room: Room; item: Item };
type Area = { id: number; fronts: Room[]; cases: Fixtures[] };
type Tile = Area & {
  low: T.Group;
  high?: T.Group;
  ready: boolean;
  gap: number;
  lastSeen: number;
  viewable: boolean;
  focus: boolean;
};
type Order = { tile: Tile; priority: number };

function toEdge(x: number, z: number, b: Bay, depth: number) {
  const dx = x - b.x,
    dz = z - b.z;
  return Math.hypot(
    Math.max(0, Math.abs(dx * b.dx + dz * b.dz) - b.width * 0.5),
    Math.max(0, Math.abs(dz * b.dx - dx * b.dz) - depth * 0.5),
  );
}

export function sectors(d: Deck) {
  const map = new Map<number, Area>();
  function sector(b: Bay) {
    const id = Math.floor((b.x + 94) / 17) + Math.floor((b.z + 46) / 15) * 10;
    let area = map.get(id);
    if (!area) {
      area = { id, fronts: [], cases: [] };
      map.set(id, area);
    }
    return area;
  }
  for (const room of floorPlan(d).rooms) {
    const { s } = room;
    sector(s.front).fronts.push(room);
    for (const item of room.items) sector(item.b).cases.push({ room, item });
  }
  return [...map.values()];
}

/** Silhouettes in the opposing gallery are kept with their own slab.
 * They have real backs and open shop doorways, even from three floors away. */
export function galleryRibbon(a: Atelier, d: Deck, mill: Mill) {
  if (d.index < STREET) return;
  for (const room of floorPlan(d).rooms) {
    const { s } = room;
    if (s.form === 'island' || s.use === 'core') continue;
    if (borderDistance(s.front, -6, 21) > 24.8) continue;
    storeFront(a, d, room, mill, false);
    const st = interiorScheme(s);
    for (const i of room.items)
      if (i.kind !== 'plant' && borderDistance(i.b, -6, 21) < 25.4) {
        if (s.id===waveUnit) waveProxy(a,i,d.y);
        else proxyCase(a, i, d.y, st, room);
      }
  }
}

export type RetailStats = { buildMs: number; peakJobMs: number; built: number; dropped: number };
export function createRetail(parent: T.Group, d: Deck, mill: Mill, library: Library, stats: RetailStats) {
  const releaseGrillArt = d.label === 'L5' ? mill.grillArt.acquire() : undefined;
  const releasePrints =
    d.label === 'L5'
      ? mill.dining.acquire()
      : d.label === 'L4'
      ? mill.folio.acquire()
      : d.label === 'L3'
        ? mill.sport.acquire()
        : hasShowroomLighting(d)
          ? mill.campaigns.acquire()
          : undefined;
  const studio = mill.floor(d),
    visitors = galleryLife(parent,d,studio),
    tiles: Tile[] = [];
  let clock = 0,
    disposed = false,
    pending: (() => void) | undefined,
    wanted: Order[] = [];
  function kit(t: Area, close: boolean) {
    const start = performance.now();
    const a = new Atelier(),
      batch = library.batch(studio);
    for (const room of t.fronts) {
      storeFront(a, d, room, mill, close);
      if (close && room.s.id === 'L4-13') collectorLights(a, room.s, d.soffit);
      if (room.s.id === 'B2-29') {
        bakeryReturn(a, room, d.y, mill, close);
        if(close) coffeeWall(a, room, d.y, mill);
      }
    }
    for (const { room, item } of t.cases) {
      const s = room.s,
        st = interiorScheme(s);
      if (!close) {
        if(s.id===waveUnit) waveProxy(a,item,d.y);
        else if (s.id === 'L4-14' && (item.kind === 'wall' || item.kind === 'cabinet'))
          distantBooks(a, item, d.y);
        else {
          proxyCase(a, item, d.y, st, room);
          if (s.id === marlowUnit && item.kind === 'screen') marlowScreenMarks(a, item, d.y, mill.print);
        }
        continue;
      }
      // The GoGi light field includes shadows cast by the individual chairs.
      if (s.id !== gogiHouseUnit || (item.kind !== 'table' && item.kind !== 'booth'))
        a.shade(item.b, 0, d.y + 0.016, 0, item.b.width + 0.84, item.depth + 0.76, 0.38);
      const ctx = { a, y: d.y, soffit: d.soffit, s, st, put: batch.put, mill };
      if (galleryDisplay(ctx,item)) continue;
      if(s.id===traVangUnit && item.kind==='kitchen') traVangBackbar(ctx,item);
      else if(s.id===traVangUnit && item.kind==='counter') traVangDisplay(ctx,item);
      else if(s.id===traVangUnit && item.kind==='table'){
        casework(ctx,room,item);
        traVangTable(ctx,item);
      }
      else if (s.id===teaBoutiqueUnit && teaBoutiqueItem(ctx,item)) continue;
      else if (s.id===niospiraUnit && niospiraItem(ctx,item)) continue;
      else if (s.id===mucOngTamUnit && mucOngTamItem(ctx,item)) continue;
      else if (b2FoodItem(d,item)) b2Dining(ctx,item);
      else if (s.id === starducksUnit && (item.kind === 'kitchen' || item.kind === 'counter' || item.kind === 'table')) b2Dining(ctx,item);
      else if(s.id===waveUnit) sushiCase(ctx,item);
      else if(d.label==='L5' && s.form==='island') marketItem(ctx,item);
      else if(d.label==='L5' && s.use!=='wc') diningRoom(ctx,room,item);
      else if (s.id === 'B1-27') optics(ctx, item);
      else if (s.id === 'B1-28') leather(ctx, item);
      else if (s.id === 'B1-29' && (item.kind === 'wall' || item.kind === 'plinth')) trainers(ctx, item);
      else if (s.id === 'L2-25' && item.kind === 'wall') shoeArcade(a, item, d.y, ctx);
      else if (hasVanity(s)) vanityCounter(ctx, item);
      else if (s.id === 'L2-50') horology(ctx, item);
      else if (s.id === 'L2-49' || s.id === 'L2-51') apparel(ctx, item);
      else if (s.id === paulierUnit && paulierItem(ctx,item)) continue;
      else if (s.id === moriyuzuUnit && moriyuzuItem(ctx,item)) continue;
      else if (s.id === viveloraUnit && viveloraItem(ctx,item)) continue;
      else if (s.id === hokavenUnit && hokavenItem(ctx,item)) continue;
      else if (s.id === havaterraUnit && havaterraItem(ctx,item)) continue;
      else if (d.label === 'L3' || (s.id === 'L4-23' && (item.kind === 'wall' || item.kind === 'plinth'))) familyCase(ctx, room, item);
      else if(d.label==='L4' && s.form==='portal' && item.kind==='rail') departmentRail(ctx,item);
      else if (s.id === 'L4-14') bookItem(ctx, item);
      else if (s.id === 'L4-15' || s.id === 'L4-16') teaItem(ctx, item);
      else casework(ctx, room, item);
    }
    const g = a.emit(parent, studio, d.label + ' ' + (close ? 'fit-out ' : 'concourse ') + t.id);
    batch.emit(g);
    const elapsed = performance.now() - start;
    stats.buildMs += elapsed;
    stats.peakJobMs = Math.max(stats.peakJobMs, elapsed);
    return g;
  }
  for (const area of sectors(d)) {
    const low = kit(area, false);
    tiles.push({ ...area, low, ready: false, gap: Infinity, lastSeen: 0, viewable: true, focus: false });
  }
  function build() {
    if (disposed || pending || !wanted.length) return;
    pending = browserFrameWork.enqueue(
      'hydrate',
      () => {
        pending = undefined;
        if (disposed) return;
        const next = wanted.find((o) => !o.tile.high && o.tile.focus);
        if (!next) return;
        const t = next.tile;
        t.high = kit(t, true);
        t.low.visible = false;
        t.high.visible = t.viewable;
        stats.built++;
        t.ready = true;
        t.lastSeen = clock;
        if (wanted.some((o) => o.tile.focus && !o.tile.high)) build();
      },
      true,
    );
  }
  function retire(t: Tile) {
    if (!t.high) return;
    discardBatch(t.high);
    t.high = undefined;
    t.ready = false;
    stats.dropped++;
  }
  function update(
    dt: number,
    x: number,
    z: number,
    current: boolean,
    outside: boolean,
    lookX: number,
    lookZ: number,
    compact: boolean,
    hour = 13,
  ) {
    visitors.update(dt, x, z, current && !outside, compact, hour);
    clock += Math.min(0.2, dt);
    wanted = [];
    const detailRange = outside ? 12.5 : compact ? 19 : 26;
    const maxTiles = outside ? (compact ? 2 : 4) : compact ? 6 : 10;
    for (const t of tiles) {
      let nearest = Infinity,
        score = Infinity;
      t.focus = false;
      const rank = (b: Bay, gap: number, visible: boolean) => {
        nearest = Math.min(nearest, gap);
        if (!visible || gap > detailRange) return;
        const forward = (b.x - x) * lookX + (b.z - z) * lookZ;
        score = Math.min(score, gap + (forward < -2 ? 4.5 : 0));
      };
      for (const { s } of t.fronts) {
        const [u, v] = project(s.front, x, z);
        const inside = Math.abs(u) <= s.width / 2 && v > 0 && v < s.depth;
        rank(s.front, inside ? 0 : borderDistance(s.front, x, z), true);
      }
      for (const {
        item,
        room: { s },
      } of t.cases) {
        const [u, v] = project(s.front, x, z);
        const directlyVisible =
          (item.kind === 'wall' && (entryReturn(s, item.b) || s.id === 'L1-21' || s.id === 'L2-25')) ||
          v < 0.12 ||
          s.form === 'island' ||
          s.form === 'open' ||
          s.form === 'portal' ||
          (v < s.depth + 0.1 && Math.abs(u) <= s.width * 0.5 + 0.08);
        rank(item.b, toEdge(x, z, item.b, item.depth), directlyVisible);
      }
      t.gap = nearest;
      t.viewable = nearest < (outside ? 56 : current ? 70 : 43);
      if (current && score < detailRange) wanted.push({ tile: t, priority: score - (t.high ? 0.72 : 0) });
    }
    wanted.sort((a, b) => a.priority - b.priority);
    wanted = wanted.filter((o, i) => o.priority < 4.2 || i < maxTiles);
    for (const o of wanted) o.tile.focus = true;
    for (const t of tiles) {
      if (t.focus) t.lastSeen = clock;
      else if (t.high && (clock - t.lastSeen > 3.5 || t.gap > detailRange + 9)) retire(t);
      const detailed = !!t.high && t.viewable && (t.focus || t.gap < detailRange + 4);
      t.low.visible = t.viewable && !detailed;
      if (t.high) t.high.visible = detailed;
    }
    if (!wanted.length) {
      pending?.();
      pending = undefined;
    } else if (wanted.some((o) => !o.tile.high)) build();
  }
  function dispose() {
    visitors.dispose();
    releaseGrillArt?.();
    releasePrints?.();
    disposed = true;
    pending?.();
    pending = undefined;
    wanted = [];
    for (const t of tiles) retire(t);
    tiles.length = 0;
  }
  return {
    update,
    dispose,
    previewFrame: visitors.previewFrame,
    occupied: visitors.blocked,
    crowd: visitors.count,
    visibleGuests: visitors.visible,
    get count() {
      return tiles.filter((t) => t.ready).length;
    },
    get waiting() {
      return wanted.filter((o) => !o.tile.ready).length;
    },
  };
}
export type Retail = ReturnType<typeof createRetail>;
