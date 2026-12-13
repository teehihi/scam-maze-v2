import { afterEach, describe, expect, it, vi } from "vitest";
import { Engine } from "./engine";
import { makePlayerPlacement } from "../../../game/saves/playerPlacement";
import { Vector3 } from "three";

function engine(covered = false) {
  return {
    entryCovered: covered,
    checkpointPointerPending: false,
    ui: { started: true, ended: null, locked: false, cursorMode: false },
    lock: vi.fn(),
    emit: vi.fn(),
  };
}
function activation(isActive: boolean) {
  Object.defineProperty(navigator, "userActivation", { configurable: true, value: { isActive } });
}
afterEach(() => { Reflect.deleteProperty(navigator, "userActivation"); });

describe("checkpoint controls", () => {
  it("enables movement immediately when slow loading has expired the menu gesture", () => {
    activation(false);
    const host = engine();
    Engine.prototype.resumeCheckpointControls.call(host as unknown as Engine);
    expect(host.ui.cursorMode).toBe(true);
    expect(host.checkpointPointerPending).toBe(true);
    expect(host.emit).toHaveBeenCalledOnce();
    expect(host.lock).not.toHaveBeenCalled();
  });

  it("requests pointer lock when the original gesture is still active", () => {
    activation(true);
    const host = engine();
    Engine.prototype.resumeCheckpointControls.call(host as unknown as Engine);
    expect(host.ui.cursorMode).toBe(true);
    expect(host.lock).toHaveBeenCalledOnce();
  });

  it("never turns controls on while still loading or when already locked", () => {
    for (const host of [engine(true), engine()]) {
      if (!host.entryCovered) host.ui.locked = true;
      Engine.prototype.resumeCheckpointControls.call(host as unknown as Engine);
      expect(host.ui.cursorMode).toBe(false);
      expect(host.lock).not.toHaveBeenCalled();
      expect(host.emit).not.toHaveBeenCalled();
    }
  });
});

describe("saved standing pose", () => {
  it.each(["room-607", "saigon"] as const)("retains the stored coordinate when %s placement fails validation", (space) => {
    const pose = makePlayerPlacement({x: 1.73, y: space === "saigon" ? .16 : 0, z: -2.41}, space, -.51, .21);
    const host = {disposed:false, checkpointPose:null, checkpointRestorePending:false,
      roomCheckpointClear:()=>false, outside:{restoreCheckpoint:()=>null}} as unknown as Engine;
    expect(Engine.prototype.finishCheckpointRestore.call(host, pose)).toBe(false);
    expect(Engine.prototype.getCheckpointPose.call(host)).toEqual(pose);
  });

  it("continues at the exact valid room feet and standing view", () => {
    const pose = makePlayerPlacement({x: 1.73, y: 0, z: -2.41}, "room-607", -.51, .21);
    const host = {disposed:false, checkpointPose:null, checkpointRestorePending:false,
      roomCheckpointClear:()=>true, pos: new Vector3(), vel:new Vector3(), keys:new Set(),
      ui:{}, updateCamera:vi.fn(), getCheckpointPose:vi.fn(), yaw:0, pitch:0};
    expect(Engine.prototype.finishCheckpointRestore.call(host as unknown as Engine, pose)).toBe(true);
    expect(host.pos.x).toBe(pose.position[0]);
    expect(host.pos.z).toBe(pose.position[2]);
    expect([host.yaw, host.pitch]).toEqual([pose.yaw, pose.placement.pitch]);
  });
});
