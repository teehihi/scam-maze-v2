// The public diner accepts orders outside the Mission 03 rendezvous as well.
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
// This everyday exchange is outside the prescribed V6 scene.
export const casualRiceReply = { id: 'street.rice.alex.yes', vi: 'Dạ.', en: 'Yes.' } as const;
const orderReplies = ['m03.s06.rice_vendor.04', 'm03.s06.alex.05', 'm03.s06.rice_vendor.05'] as const;
const casualOrderReplies = [orderReplies[0], casualRiceReply.id, orderReplies[2]] as const;
const serveReplies = ['m03.s06.rice_vendor.06', 'm03.s06.rice_vendor.07'] as const;
type RiceCue = typeof riceMenu[RiceDish]['line'] | typeof orderReplies[number] | typeof casualRiceReply.id | typeof serveReplies[number];
const heardLines = new Set<string>([...Object.values(riceMenu).map(item => item.line), ...orderReplies, casualRiceReply.id, ...serveReplies]);

// One discrete unit per ml. A save mid-pour replays the last delivered drop,
// not the pickup animation. Legacy orders have a full bowl and no damp rice.
export const sauceCapacity = 20;
export const riceTeaCapacity = 4;
export interface RiceOrder {
  id: number;
  dish: RiceDish;
  seat: number | null;
  served: boolean;
  bites: number;
  /** Terminal check-out flag kept for older Chapter 1 gates and save logs. */
  paid: boolean;
  /** New orders make the purchase transaction at order acceptance. */
  prepaid?: true;
  clearing?: true;
  cleared?: true;
  teaSips?: number;
  sauceMl?: number;
  sauceByBite?: readonly number[];
  /** Undefined on legacy orders; null once the current original exchange finishes. */
  cue?: RiceCue | null;
  /** An order placed outside the scripted viewing; persisted for deterministic dialogue replay. */
  casual?: true;
}
export interface RiceMeal {
  metVendor: true;
  /** Alex ate here while waiting for the viewing, for the S08 opening line only. */
  ateHere?: true;
  order?: RiceOrder;
}
export type RiceAction = { type: 'RICE_MEAL' } & (
  | { step: 'greet' }
  | { step: 'order'; dish: RiceDish; id: number; dialogue?: true; casual?: true; prepay?: true }
  | { step: 'heard'; id: number; line: string }
  | { step: 'sit'; id: number; seat: number }
  | { step: 'serve' | 'pay' | 'finish' | 'clear'; id: number }
  | { step: 'tea'; id: number; sip: number }
  | { step: 'sauce'; id: number; ml: number; bites: number }
  | { step: 'bite'; id: number; bite: number }
);

function positive(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function validRiceAction(value: Record<string, unknown>): boolean {
  if (value.step === 'greet') return true;
  if (!positive(value.id)) return false;
  switch (value.step) {
    case 'order': return typeof value.dish === 'string' && Object.hasOwn(riceMenu, value.dish) &&
      (value.dialogue === undefined || value.dialogue === true) &&
      (value.prepay === undefined || value.prepay === true) &&
      (value.casual === undefined || (value.casual === true && value.dialogue === true));
    case 'heard': return typeof value.line === 'string' && heardLines.has(value.line);
    case 'sit': return positive(value.seat) && value.seat <= 4;
    case 'serve':
    case 'pay':
    case 'finish':
    case 'clear': return true;
    case 'tea': return positive(value.sip) && value.sip <= riceTeaCapacity;
    case 'sauce': return positive(value.ml) && value.ml <= sauceCapacity &&
      typeof value.bites === 'number' && Number.isInteger(value.bites) && value.bites >= 0 && value.bites < mouthfuls.length;
    case 'bite': return positive(value.bite) && value.bite <= mouthfuls.length;
    default: return false;
  }
}

// Order IDs and bite ordinals disarm repeated or delayed callbacks, including across visits.
export function progressRiceMeal(meal: RiceMeal | undefined, action: RiceAction, cash: number, waitingForViewing: boolean): RiceMeal | null {
  const order = meal?.order;
  if (action.step === 'greet') return meal ? null : { metVendor: true };
  if (action.step === 'order') {
    if (order && (!order.paid || order.clearing) || action.id !== (order?.id ?? 0) + 1 || cash < riceMenu[action.dish].price) return null;
    return { ...meal, metVendor: true, order: {
      id: action.id, dish: action.dish, seat: null, served: false, bites: 0, paid: false,
      ...(action.prepay ? { prepaid: true as const } : {}),
      ...(action.dialogue ? { cue: riceMenu[action.dish].line } : {}),
      ...(action.casual ? { casual: true as const } : {}),
    } };
  }
  if (!order || order.id !== action.id) return null;
  const update = (change: Partial<RiceOrder>): RiceMeal => ({ ...meal, metVendor: true, order: { ...order, ...change } });
  if (action.step === 'clear') return order.clearing ? update({ clearing: undefined, cleared: true }) : null;
  if (order.paid) return null;
  if (action.step === 'heard') {
    if (!order.cue || order.cue !== action.line) return null;
    const sequence: readonly RiceCue[] = order.served ? serveReplies : [riceMenu[order.dish].line, ...(order.casual ? casualOrderReplies : orderReplies)];
    const index = sequence.indexOf(order.cue);
    return index < 0 ? null : update({ cue: sequence[index + 1] ?? null });
  }
  if (order.cue) return null;
  switch (action.step) {
    case 'sit': return order.seat === null ? update({ seat: action.seat }) : null;
    case 'serve': return order.seat !== null && !order.served
      ? update({ served: true, ...(order.cue === null ? { cue: serveReplies[0] } : {}) }) : null;
    case 'finish': return order.served ? update({ paid: true, clearing: true }) : null;
    case 'tea': return order.seat !== null && action.sip === (order.teaSips ?? 0) + 1 && action.sip <= riceTeaCapacity
      ? update({ teaSips: action.sip }) : null;
    case 'sauce': {
      if (!order.served || order.bites >= mouthfuls.length || action.bites !== order.bites ||
          action.ml !== (order.sauceMl ?? 0) + 1 || action.ml > sauceCapacity) return null;
      const portions = [...(order.sauceByBite ?? mouthfuls.map(() => 0))];
      portions[order.bites]++;
      return update({ sauceMl: action.ml, sauceByBite: portions });
    }
    case 'bite': return order.served && action.bite === order.bites + 1 && action.bite <= mouthfuls.length
      ? { ...update({ bites: action.bite }), ...(waitingForViewing ? { ateHere: true } : {}) } : null;
    // The player may pay for an unfinished meal. No automatic payment on a call or departure.
    case 'pay': return !order.prepaid && order.served && cash >= riceMenu[order.dish].price ? update({ paid: true }) : null;
  }
}
