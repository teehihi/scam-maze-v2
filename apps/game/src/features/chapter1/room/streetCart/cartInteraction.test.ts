import { describe, expect, it } from "vitest";
import { chapterReducer, createInitialState } from "../../../../game/narrative/reducer";
import { CART_LEDGER_ID, CART_PRICE, cartPaymentState } from "../../../../game/narrative/streetCartLedger";
import { CART_REPEAT_LEDGER_ID, cartRepeatOrder, repeatAwareCartPaymentState } from "../../../../game/narrative/streetCartRepeatLedger";
import { ROUTE } from "../../../testbus/openworld/simulation/transit";
import { CART_BODY, CART_SIGN, CART_SITE, cartRange, cartReturnLook, createCartInteraction } from "./cartInteraction";

const viewerX = 1.76;
const startPose = {
  x: viewerX, y: CART_SITE.y, z: CART_SIGN.z, yaw: -Math.PI / 2,
  pitch: Math.atan2(CART_SIGN.y - (CART_SITE.y + 1.62), CART_SIGN.x - viewerX),
};
const counter = cartRange(startPose);

function play() {
  let state = chapterReducer(createInitialState(), { type: "START_CHAPTER" }).state;
  const dispatchPayment = (method: "cash" | "transfer", orderNumber?: number) => {
    const applied = chapterReducer(state, { type: "PAY_STREET_CART", method, orderNumber });
    state = applied.state;
    return applied.accepted;
  };
  const create = () => createCartInteraction({
    payment: () => repeatAwareCartPaymentState(state),
    repeatOrder: () => cartRepeatOrder(state),
    pay: dispatchPayment,
  });
  const cart = create();
  expect(cart.view(counter)).toMatchObject({ bank: false, canScan: false });
  expect(cart.view({ ...counter, near: false }).bank).toBe(false);
  expect(cart.onScan(counter)).toBe(false);
  expect(cart.interact(counter)).toBe(true);
  expect(cart.view(counter).turn).toBe("order");
  cart.choose("order");
  expect(cart.view(counter).turn).toBe("order");
  cart.choose("order", "black");
  expect(cart.view(counter).drink).toBe("black");
  expect(cart.view(counter).turn).toBe("serve");
  cart.choose("order");
  expect(cart.view(counter).turn).toBe("serve");
  expect(cart.onScan(counter)).toBe(false);
  cart.choose("serve");
  cart.close();
  expect(cart.view(counter).turn).toBe("serve");
  cart.finishHandoff();
  expect(cart.view(counter)).toMatchObject({ bank: true, canScan: true });
  return { cart, create, dispatchPayment, state: () => state, startingCash: state.resources.cash };
}

describe("Chapter 1 coffee cart", () => {
  it("places the cart by the Chợ Lớn drop-off, before the market crossing and clear of the curb", () => {
    expect(CART_SITE.z).toBeCloseTo(ROUTE.destinationZ - 7.25);
    expect(CART_BODY.z1).toBeLessThan(ROUTE.destinationZ - 5);
    expect(CART_BODY.z0).toBeGreaterThan(-147 + 7);
    expect(CART_BODY.x0).toBeGreaterThan(2.8);
    expect(CART_BODY.x1).toBeLessThan(5);
  });

  it("requires a nearby player at ground level aiming from the customer side", () => {
    expect(counter).toEqual({ near: true, counter: true, scan: true });
    expect(cartRange({ ...startPose, yaw: Math.PI / 2 }).scan).toBe(false);
    expect(cartRange({ ...startPose, pitch: startPose.pitch + .2 }).scan).toBe(false);
    expect(cartRange({ ...startPose, y: 3 }).near).toBe(false);
    expect(cartRange({ ...startPose, x: -.5 }).near).toBe(false);
    expect(cartRange({ ...startPose, x: 5.1 }).near).toBe(false);
  });

  it("asks about the mismatch after scanning and rejects a second charge for the same cup", () => {
    const { cart, state, startingCash } = play();
    expect(cart.transfer(counter)).toBe(false);
    expect(cart.interact(counter)).toBe(false);
    cart.onScan(counter);
    expect(cart.interact(counter)).toBe(true);
    expect(cart.view(counter).turn).toBe("question");
    const before = state();
    cart.choose();
    expect(state().resources.cash).toBe(startingCash - CART_PRICE);
    expect(state().objectives).toBe(before.objectives);
    expect(state().resources.timeMinutes).toBe(before.resources.timeMinutes);
    cart.choose();
    expect(cart.interact(counter)).toBe(false);
    expect(chapterReducer(state(), { type: "PAY_STREET_CART", method: "cash" }).accepted).toBe(false);
  });

  it("does not call back over the bank receipt; holds movement and charges cash a second time", () => {
    const { cart, state, startingCash } = play();
    cart.onScan(counter);
    expect(cart.transfer(counter)).toBe(true);
    expect(cart.transfer(counter)).toBe(false);
    expect(state().resources.cash).toBe(startingCash - CART_PRICE);
    expect(cart.hold(counter, true, true)).toBe(false);
    expect(cart.hold(counter, false, false)).toBe(false);
    expect(cart.hold(counter, true, false)).toBe(true);
    expect(cart.view(counter).turn).toBe("call-back");
    cart.close();
    expect(cart.view(counter).turn).toBe("call-back");
    const offAngle = { ...startPose, yaw: -.1 };
    expect(cartReturnLook(offAngle, .2).yaw).toBeLessThan(offAngle.yaw);
    cart.choose();
    expect(cart.view(counter).turn).toBe("check-payment");
    cart.choose();
    expect(cart.view(counter).turn).toBe("cash-twice");
    expect(state().resources.cash).toBe(startingCash - 2 * CART_PRICE);
    const replayed = state().events.reduce((s, e) => chapterReducer(s, e.action).state, createInitialState());
    expect(replayed.device.ledger).toEqual(state().device.ledger);
    expect(cartPaymentState(replayed)).toBe("settled");
  });
});


describe("repeat visits to Phin Nhỏ", () => {
  const farAway = { x: CART_SITE.x, z: CART_SITE.z + 8 };
  function finishFirstCash() {
    const run = play();
    expect(run.cart.onScan(counter)).toBe(true);
    expect(run.cart.interact(counter)).toBe(true);
    run.cart.choose("question");
    run.cart.choose("cash-safe");
    return run;
  }
  function orderAgain(cart: ReturnType<typeof createCartInteraction>) {
    cart.observePosition(farAway);
    expect(cart.canInvite()).toBe(true);
    expect(cart.interact(counter)).toBe(true);
    cart.choose("order", "milk");
    expect(cart.view(counter)).toMatchObject({ turn: "serve", drink: "milk" });
    cart.finishHandoff();
    expect(cart.view(counter)).toMatchObject({ bank: true, canScan: true, scanned: false, paid: false });
    expect(cart.onScan(counter)).toBe(true);
  }

  it("requires a return after each settlement and allows paying the next cup in cash", () => {
    const { cart, state, startingCash } = finishFirstCash();
    expect(cart.canInvite()).toBe(false);
    expect(cart.interact(counter)).toBe(false);
    cart.observePosition(startPose);
    expect(cart.canInvite()).toBe(false);

    orderAgain(cart);
    expect(cart.canInvite()).toBe(false);
    expect(cart.interact(counter)).toBe(true);
    expect(cart.view(counter).turn).toBe("question");
    cart.choose("question");
    cart.choose("question"); // stale repeated input
    expect(cart.view(counter).turn).toBe("cash-safe");
    expect(state().resources.cash).toBe(startingCash - 2 * CART_PRICE);
    expect(state().device.ledger.slice(-2).map(({ itemId, actionId }) => [itemId, actionId]))
      .toEqual([[CART_LEDGER_ID, "cash"], [CART_REPEAT_LEDGER_ID, "1:cash"]]);
    cart.choose("cash-safe");
    expect(cart.interact(counter)).toBe(false);
    cart.observePosition(farAway);
    expect(cart.canInvite()).toBe(true);
  });

  it("can transfer on a repeat, preserves the receipt across Continue, then charges just one cash settlement", () => {
    const { cart, create, dispatchPayment, state, startingCash } = finishFirstCash();
    orderAgain(cart);
    expect(cart.transfer(counter)).toBe(true);
    expect(cart.transfer(counter)).toBe(false);
    expect(dispatchPayment("transfer", 1)).toBe(false);
    expect(dispatchPayment("cash", 2)).toBe(false); // cannot skip a pending order
    expect(dispatchPayment("cash")).toBe(false); // legacy action cannot settle a repeat
    expect(state().resources.cash).toBe(startingCash - 2 * CART_PRICE);

    const resumed = create();
    expect(resumed.view(counter)).toMatchObject({ bank: true, paid: true, canScan: false });
    expect(resumed.hold(counter, true, false)).toBe(true);
    expect(resumed.view(counter).turn).toBe("call-back");
    resumed.choose("call-back");
    resumed.choose("check-payment");
    expect(resumed.view(counter).turn).toBe("cash-twice");
    expect(dispatchPayment("cash", 1)).toBe(false);
    expect(state().resources.cash).toBe(startingCash - 3 * CART_PRICE);
    expect(state().device.ledger.slice(-2).map(({ actionId }) => actionId)).toEqual(["1:transfer", "1:cash"]);
    expect(cartRepeatOrder(state())).toEqual({ next: 2, pending: null });
    const replayed = state().events.reduce((current, { action }) => chapterReducer(current, action).state, createInitialState());
    expect(replayed).toEqual(state());
  });

  it("preserves chronology, the one-time old order ID, and the bus fare reserve", () => {
    const { state, dispatchPayment } = finishFirstCash();
    const paid = state();
    const transfer = { type: "PAY_STREET_CART", method: "transfer", orderNumber: 1 } as const;
    const cash = { type: "PAY_STREET_CART", method: "cash", orderNumber: 1 } as const;
    for (const action of [cash, transfer]) {
      expect(chapterReducer(paid, { ...action, orderNumber: 2 }).accepted).toBe(false);
      expect(chapterReducer(paid, { ...action, orderNumber: 1.5 }).accepted).toBe(false);
      const minCash = ROUTE.fare + (action.method === "transfer" ? CART_PRICE * 2 : CART_PRICE);
      const poorer = { ...paid, resources: { ...paid.resources, cash: minCash - 1 } };
      expect(chapterReducer(poorer, action).accepted).toBe(false);
      const exact = { ...paid, resources: { ...paid.resources, cash: minCash } };
      const afterPay = chapterReducer(exact, action);
      expect(afterPay.accepted).toBe(true);
      expect(afterPay.state.objectives).toBe(paid.objectives);
      expect(afterPay.state.resources.timeMinutes).toBe(paid.resources.timeMinutes);
      const done = action.method === "transfer" ? chapterReducer(afterPay.state, cash).state : afterPay.state;
      expect(done.resources.cash).toBe(ROUTE.fare);
    }
    expect(dispatchPayment("cash", 1)).toBe(true);
    expect(dispatchPayment("cash", 1)).toBe(false);
    expect(dispatchPayment("cash", 2)).toBe(true);
    expect(state().device.ledger.slice(-3).map(({ itemId, actionId }) => [itemId, actionId]))
      .toEqual([[CART_LEDGER_ID, "cash"], [CART_REPEAT_LEDGER_ID, "1:cash"], [CART_REPEAT_LEDGER_ID, "2:cash"]]);
  });
});
