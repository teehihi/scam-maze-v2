import { expect, it, vi } from 'vitest';
import { leLoiWindow } from './arcade';
import { Atelier } from './atelier';
import { beautyCounter } from './cosmetics';
import { pedestal } from './facade';
import { floorPlan } from './fit';
import { GROUND } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const rooms = floorPlan(GROUND).rooms;
const at = (id: string) => rooms.find((r) => r.s.id === id)!;
function studio(hasArt = true) {
  const a = new Atelier();
  const print = {
    sign: vi.fn<Mill['print']['sign']>(),
    suppliedSign: vi.fn<Mill['print']['suppliedSign']>().mockReturnValue(hasArt),
    vuituoiWord: vi.fn<Mill['print']['vuituoiWord']>(),
    hourGlancePoster: vi.fn<Mill['print']['hourGlancePoster']>(),
    hermoose: vi.fn<Mill['print']['hermoose']>(),
    bearberryWord: vi.fn<Mill['print']['bearberryWord']>(),
    poster: vi.fn<Mill['print']['poster']>(),
  };
  return { a, print, mill: { print } as unknown as Mill };
}

it('displays the correct first four street fascia identities on the existing lease-aligned strip', () => {
  const { a, print, mill } = studio();
  pedestal(a, mill);
  const art = print.suppliedSign.mock.calls.filter(([, , , , y]) => y === GROUND.y + 4.88);
  const title = print.sign.mock.calls.filter(([, , , y]) => y === GROUND.y + 4.88);
  expect(art.map(([id]) => id)).toContain('L1-01');
  expect(art.map(([id]) => id)).toContain('L1-02');
  expect(art.map(([id]) => id)).toContain('L1-04');
  expect(art.map(([id]) => id)).not.toContain('L1-03');
  for (const [id, , , , , , h] of art.filter(([id]) => ['L1-01', 'L1-02', 'L1-04'].includes(id))) {
    expect(h * 3).toBeLessThanOrEqual(Math.min(6.64, at(id).s.width * 0.81));
  }
  expect(title.map((args) => args[7])).toContain('LOUIS VUITUOI');
  for (const old of ['CHÉRIE', 'ESTELLE', 'MAISON LÉ', 'MÉRIDIEN']) expect(title.map((args) => args[7])).not.toContain(old);

  const fallback = studio(false);
  pedestal(fallback.a, fallback.mill);
  const fallbackTitles = fallback.print.sign.mock.calls
    .filter(([, , , y]) => y === GROUND.y + 4.88).map((args) => args[7]);
  for (const name of ['Chloué', 'Christian Louboots', 'LOUIS VUITUOI', 'THE HOUR GLANCE']) expect(fallbackTitles).toContain(name);
});

it.each([false, true])('corrects the street-window hero names without replacing the approved watch treatment (fine %s)', (fine) => {
  for (const id of ['L1-01', 'L1-02', 'L1-03', 'L1-04']) {
    const { a, print, mill } = studio(), { s } = at(id);
    leLoiWindow(a, s, s.front, mill, fine);
    expect(print.sign.mock.calls.map((args) => args[7])).not.toContain(s.name);
    if (id === 'L1-03') expect(print.vuituoiWord).toHaveBeenCalledTimes(1);
    else expect(print.suppliedSign.mock.calls.map(([id]) => id)).toContain(id);
    if (id === 'L1-04') expect(print.hourGlancePoster).toHaveBeenCalledTimes(1);
  }
});

it('updates all 6 HERMOOSE and 9 BEARBERRY small tester plaques without replacing the large case marks', () => {
  for (const [id, count] of [['L1-32', 6], ['L1-35', 9]] as const) {
    const { a, print, mill } = studio(), { s, items } = at(id);
    const sales = items.filter((i) => i.kind === 'sales');
    for (const item of sales) beautyCounter({ a, s, y: GROUND.y, soffit: GROUND.soffit, st: interiorScheme(s), put: vi.fn(), mill }, item);
    const labels = print.sign.mock.calls.map((x) => x[7]);
    expect(labels).not.toContain(s.name);
    if (id === 'L1-32') {
      expect(print.hermoose).toHaveBeenCalledTimes(sales.length * 2);
      expect(labels.filter((v) => v === 'HERMOOSE')).toHaveLength(count);
    } else {
      const wordmarks = print.bearberryWord.mock.calls;
      expect(wordmarks.filter((args) => args[3] > GROUND.y + 0.95)).toHaveLength(count);
      expect(wordmarks.filter((args) => args[3] < GROUND.y + 0.95)).toHaveLength(sales.length * 2);
      expect(wordmarks.filter((args) => args[3] > GROUND.y + 0.95).every((args) => args[5] <= 0.105)).toBe(true);
    }
  }
});
