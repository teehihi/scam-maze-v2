import { describe, expect, it, vi } from "vitest";
import type { RoomStoryCommands } from "../../roomv2/game/outside";
import { RoomStoryBridge } from "../room/roomStoryBridge";
import { alexBedController } from "./alexBedController";
import { createAlexSleepGate, type AlexSleepCallbacks } from "./createAlexSleepGate";

function fixture() {
  const bridge = new RoomStoryBridge();
  const closeInspect = vi.fn();
  bridge.commands = { closeInspect } as unknown as RoomStoryCommands;
  const gate = createAlexSleepGate();
  const owner = { mode: "sleep" as const, overnight: true, onComplete: vi.fn(), onSkip: vi.fn(), onCancel: vi.fn() };
  const controller = alexBedController(bridge, gate, () => true);
  const calls: AlexSleepCallbacks[] = [];
  const cancel = vi.fn();
  const mount = () => gate.mount(callbacks => {
    calls.push(callbacks);
    return { cancel, skip: callbacks.onSkip };
  });
  return { bridge, gate, controller, owner, closeInspect, cancel, calls, mount };
}

describe("Room 607 physical bed handoff", () => {
  it("ignores a stale completion after leaving the bed and starting a new take", () => {
    const { gate, controller, mount, calls, owner, cancel, closeInspect } = fixture();
    mount();
    const release = controller.start(owner);
    controller.cancel?.();
    expect(cancel).toHaveBeenCalledOnce();
    expect(owner.onCancel).toHaveBeenCalledOnce();
    controller.start(owner);
    release();
    calls[0].onDone();
    calls[0].onSkip();
    expect(owner.onComplete).not.toHaveBeenCalled();
    expect(owner.onSkip).not.toHaveBeenCalled();
    expect(gate.pending).toBe(true);
    calls[1].onDone();
    expect(owner.onComplete).toHaveBeenCalledOnce();
    expect(closeInspect).toHaveBeenCalledTimes(2);
  });

  it("releases an unavailable, refused or detached presenter without confirming anything", () => {
    const { gate, controller, owner, closeInspect, mount, calls } = fixture();
    controller.start(owner);
    expect(gate.pending).toBe(false);
    const stop = gate.mount(() => null);
    controller.start(owner);
    stop();
    const detach = mount();
    controller.start(owner);
    detach();
    calls[0].onDone();
    expect(gate.pending).toBe(false);
    expect(gate.ready).toBe(false);
    expect(closeInspect).toHaveBeenCalledTimes(3);
    expect(owner.onCancel).toHaveBeenCalledTimes(3);
    expect(owner.onComplete).not.toHaveBeenCalled();
    expect(owner.onSkip).not.toHaveBeenCalled();
  });

  it("does not forward completion into a different engine", () => {
    const { bridge, controller, mount, owner, calls, closeInspect } = fixture();
    mount();
    controller.start(owner);
    bridge.commands = null;
    calls[0].onDone();
    expect(owner.onComplete).not.toHaveBeenCalled();
    expect(owner.onCancel).toHaveBeenCalledOnce();
    expect(closeInspect).not.toHaveBeenCalled();
  });

  it("keeps cancellation independent after a renderer error, even with re-entrant callbacks", () => {
    const gate = createAlexSleepGate();
    const callbacks = { onDone: vi.fn(), onSkip: vi.fn(), onCancel: vi.fn() };
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const fail = gate.mount(() => { throw new Error("GPU unavailable"); });
      expect(gate.begin(callbacks)).toBe(false);
      fail();
      gate.mount(cb => ({ cancel: cb.onDone, skip: () => { throw new Error("Context lost"); } }));
      expect(gate.begin(callbacks)).toBe(true);
      gate.skip();
      gate.cancel();
      expect(gate.pending).toBe(false);
      expect(callbacks.onCancel).toHaveBeenCalledOnce();
      expect(callbacks.onDone).not.toHaveBeenCalled();
      expect(callbacks.onSkip).not.toHaveBeenCalled();
    } finally { error.mockRestore(); }
  });
});
