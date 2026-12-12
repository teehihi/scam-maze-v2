// Mission 03, scene 06. The diner is optional and remains open after the rendezvous.
// Replay persists discrete actions only. Animation frames, wall time and audio are never saved.
export const riceMenu = {
  pork: { vi: 'Cơm sườn nướng', en: 'Grilled pork chop with rice', price: 35000, line: 'm03.s06.alex.01' },
  chicken: { vi: 'Cơm gà chiên', en: 'Fried chicken with rice', price: 30000, line: 'm03.s06.alex.02' },
  braised: { vi: 'Cơm thịt kho trứng', en: 'Braised pork and egg with rice', price: 30000, line: 'm03.s06.alex.03' },
  egg: { vi: 'Cơm trứng ốp la', en: 'Fried egg with rice', price: 20000, line: 'm03.s06.alex.04' },
} as const;
export type RiceDish = keyof typeof riceMenu;
// Named, separate parts of the served dish, in the order picked up. Never scale the plate.
export const mouthfuls = [
  ['rice1', 'main1'], ['rice2', 'greens1'], ['rice3', 'main2'],
  ['rice4', 'greens2'], ['rice5', 'main3'], ['rice6', 'main4'],
] as const;
export interface RiceOrder {
  id: number;
  dish: RiceDish;
  seat: number | null;
  served: boolean;
  bites: number;
  paid: boolean;
}
export interface RiceMeal {
  metVendor: true;
  ateHere?: true;
  order?: RiceOrder;
}
export type RiceAction = { type: 'RICE_MEAL' } & (
  | { step: 'greet' }
  | { step: 'order'; dish: RiceDish; id: number }
  | { step: 'sit'; id: number; seat: number }
  | { step: 'serve' | 'pay'; id: number }
  | { step: 'bite'; id: number; bite: number }
);

function positive(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function validRiceAction(value: Record<string, unknown>): boolean {
  if (value.step === 'greet') return true;
  if (!positive(value.id)) return false;
  switch (value.step) {
    case 'order': return typeof value.dish === 'string' && Object.hasOwn(riceMenu, value.dish);
    case 'sit': return positive(value.seat) && value.seat <= 4;
    case 'serve':
    case 'pay': return true;
    case 'bite': return positive(value.bite) && value.bite <= mouthfuls.length;
    default: return false;
  }
}

// Order IDs and bite ordinals disarm repeated or delayed callbacks, including across visits.
export function progressRiceMeal(meal: RiceMeal | undefined, action: RiceAction, cash: number): RiceMeal | null {
  const order = meal?.order;
  if (action.step === 'greet') return meal ? null : { metVendor: true };
  if (action.step === 'order') {
    if (order && !order.paid || action.id !== (order?.id ?? 0) + 1 || cash < riceMenu[action.dish].price) return null;
    return { ...meal, metVendor: true, order: {
      id: action.id, dish: action.dish, seat: null, served: false, bites: 0, paid: false,
    } };
  }
  if (!order || order.paid || order.id !== action.id) return null;
  const update = (change: Partial<RiceOrder>): RiceMeal => ({ ...meal, metVendor: true, order: { ...order, ...change } });
  switch (action.step) {
    case 'sit': return order.seat === null ? update({ seat: action.seat }) : null;
    case 'serve': return order.seat !== null && !order.served ? update({ served: true }) : null;
    case 'bite': return order.served && action.bite === order.bites + 1 && action.bite <= mouthfuls.length
      ? { ...update({ bites: action.bite }), ateHere: true } : null;
    // The player may pay for an unfinished meal. No automatic payment on a call or departure.
    case 'pay': return order.served && cash >= riceMenu[order.dish].price ? update({ paid: true }) : null;
  }
}
