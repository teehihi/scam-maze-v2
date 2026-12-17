import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { facesVoid, floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck = LEVELS.find((d) => d.label === 'L3')!;
const rooms = floorPlan(deck).rooms;

function trace(id: string, options: { alias?: boolean; art?: boolean } = {}) {
  const room = rooms.find(({ s }) => s.id === id)!;
  const s = options.alias === false ? { ...room.s, id: 'L3-00' } : room.s;
  const a = new Atelier();
  const suppliedSign = vi.fn<Mill['print']['suppliedSign']>().mockReturnValue(options.art ?? true);
  const sign = vi.fn<Mill['print']['sign']>();
  const poster = vi.fn<Mill['print']['poster']>();
  const print = { suppliedSign, sign, poster, hasSuppliedSign: () => options.art ?? true };
  const mill = { print } as unknown as Mill;
  const stock = vi.fn<Joinery['put']>();
  const face = vi.spyOn(a, 'face');
  const block = vi.spyOn(a, 'block');
  const ctx: Joinery = { a, s, y: deck.y, soffit: deck.soffit, st: interiorScheme(room.s), put: stock, mill };
  const items = room.items.filter((i) => i.kind === 'wall' && facesVoid(i.b));
  for (const item of items) familyCase(ctx, { ...room, s }, item);
  return { block, face, items, stock, ...print };
}

it.each([['L3-36', 'GIORDANOVA LADIES'], ['L3-37', 'FIVA']] as const)(
  'changes only the two tenant-owned window posters for %s, not the mannequin layout or portrait envelope',
  (id, name) => {
    const legacy = trace(id, { alias: false });
    const refreshed = trace(id);
    const posters = legacy.poster.mock.calls.filter(([, , , , , , h, art]) => h === 2.37 && art === 4);
    expect(posters).toHaveLength(2);
    expect(refreshed.items).toEqual(legacy.items);
    expect(refreshed.poster.mock.calls).toEqual(legacy.poster.mock.calls.filter(p => !posters.includes(p)));
    expect(refreshed.block.mock.calls.slice().map(args => args.slice(0, 7))).toEqual(legacy.block.mock.calls.map(args => args.slice(0, 7)));
    expect(refreshed.stock.mock.calls.map(([tag, , ...rest]) => [tag, ...rest]))
      .toEqual(legacy.stock.mock.calls.map(([tag, , ...rest]) => [tag, ...rest]));
    const faces = refreshed.face.mock.calls.filter(([, , , , , h]) => h === 2.37);
    expect(faces.map(args => args.slice(0, 6))).toEqual(posters.map(args => args.slice(1, 7)));
    expect(refreshed.suppliedSign.mock.calls.map(([id, , , , y]) => [id, y])).toEqual(
      posters.map(([, , , y]) => [id, y + 0.045]),
    );
    const fallback = trace(id, { art: false });
    expect(fallback.sign.mock.calls.map((args) => args[7])).toEqual([name, name]);
  },
);

it('leaves a neighboring store’s void-wall posters on its existing global template', () => {
  const neighbor = trace('L3-38');
  const control = trace('L3-38', { alias: false });
  expect(neighbor.poster.mock.calls.map(args => args.slice(1))).toEqual(control.poster.mock.calls.map(args => args.slice(1)));
  expect(neighbor.suppliedSign).not.toHaveBeenCalled();
});
