import { MISSION_02_CONFIG } from "./chapter1/mission02";
import { CART_PRICE, cartPaymentState, type CartPayment, type CartPaymentState } from "./streetCartLedger";
import type { ChapterState } from "./types";

export const CART_REPEAT_LEDGER_ID = "saigon-coffee-cart-repeat";

// An outstanding transfer survives reloading; the same order cannot be
// charged twice, and a later order cannot bypass its pending cash settlement.
export function cartRepeatOrder(state: Pick<ChapterState, "device">) {
  const entry = state.device.ledger.findLast((row) => row.itemId === CART_REPEAT_LEDGER_ID);
  if (!entry?.actionId) return { next: 1, pending: null };
  const [raw, method] = entry.actionId.split(":");
  const orderNumber = Number(raw);
  return method === "transfer"
    ? { next: orderNumber, pending: orderNumber }
    : { next: orderNumber + 1, pending: null };
}

export function repeatAwareCartPaymentState(state: Pick<ChapterState, "device">): CartPaymentState {
  const first = cartPaymentState(state);
  return first === "settled" && cartRepeatOrder(state).pending !== null ? "cash-owed" : first;
}

export function canPayRepeatStreetCart(state: ChapterState, method: CartPayment, orderNumber: number): boolean {
  if (state.status !== "playing" || state.outcome !== null || state.call.current !== null || state.conversation !== null) return false;
  if (cartPaymentState(state) !== "settled") return false;
  const repeat = cartRepeatOrder(state);
  if (orderNumber !== repeat.next) return false;
  if (repeat.pending !== null) return method === "cash";
  const cost = method === "transfer" ? 2 * CART_PRICE : CART_PRICE;
  return state.resources.cash >= cost + MISSION_02_CONFIG.busFareVnd;
}
