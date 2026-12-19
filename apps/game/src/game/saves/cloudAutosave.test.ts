import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachCloudAutosaveLifecycle, cloudAutosave, createCloudAutosave } from "./cloudAutosave";
import type { SavedGameV3 } from "./saveGame";

const config = { api: "api", cognito: "login", client: "client", callback: "callback" };
const save = (label: string) => ({ savedAt: label }) as SavedGameV3;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("opt-in cloud autosave", () => {
  it("never writes until armed, then coalesces checkpoints and chains revision", async () => {
    const write = vi.fn().mockResolvedValue({ revision: "r1" });
    const sync = createCloudAutosave(write);
    sync.enqueue(save("guest"));
    await vi.advanceTimersByTimeAsync(3000);
    expect(write).not.toHaveBeenCalled();
    sync.arm(config, null);
    sync.enqueue(save("first"));
    sync.enqueue(save("second"));
    expect(sync.hasPending()).toBe(true);
    await vi.advanceTimersByTimeAsync(2000);
    expect(write).toHaveBeenCalledExactlyOnceWith(config, null, save("second"));
    expect(sync.hasPending()).toBe(false);
    sync.enqueue(save("third"));
    await sync.flush();
    expect(write).toHaveBeenLastCalledWith(config, "r1", save("third"));
    expect(sync.getStatus()).toBe("saved");
  });

  it("does not start a parallel write, and uploads the newer checkpoint afterwards", async () => {
    let finish!: (result: { revision: string }) => void;
    const write = vi.fn().mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }))
      .mockResolvedValue({ revision: "r2" });
    const sync = createCloudAutosave(write);
    sync.arm(config, "r0");
    sync.enqueue(save("old"));
    const first = sync.flush();
    sync.enqueue(save("new"));
    expect(sync.flush()).toBe(first);
    expect(write).toHaveBeenCalledTimes(1);
    finish({ revision: "r1" });
    await first;
    await vi.advanceTimersByTimeAsync(2000);
    expect(write).toHaveBeenLastCalledWith(config, "r1", save("new"));
  });

  it("keeps dirty local progress on conflict and never retries against a new revision", async () => {
    const write = vi.fn().mockRejectedValue(new Error("conflict"));
    const sync = createCloudAutosave(write);
    sync.arm(config, "from-this-device");
    sync.enqueue(save("unsynced"));
    await sync.flush();
    expect(sync.getStatus()).toBe("conflict");
    expect(sync.hasPending()).toBe(true);
    sync.enqueue(save("still-local-only"));
    await sync.flush();
    await vi.advanceTimersByTimeAsync(4000);
    expect(write).toHaveBeenCalledTimes(1);
    sync.stop();
    expect(sync.hasPending()).toBe(false);
  });

  it("lets the player retry an unavailable request and clears unsynced state only on success", async () => {
    const write = vi.fn().mockRejectedValueOnce(new Error("unavailable")).mockResolvedValue({ revision: "r1" });
    const sync = createCloudAutosave(write);
    sync.arm(config, null);
    sync.enqueue(save("offline"));
    await sync.flush();
    expect(sync.getStatus()).toBe("retry");
    expect(sync.hasPending()).toBe(true);
    await sync.flush();
    expect(sync.getStatus()).toBe("saved");
    expect(sync.hasPending()).toBe(false);
  });
});

it("only asks the browser to warn while unsynced progress is queued", () => {
  vi.stubEnv("VITE_CLOUD_SAVE_API", "https://demo.execute-api.ap-southeast-1.amazonaws.com");
  vi.stubEnv("VITE_COGNITO_DOMAIN", "https://demo.auth.ap-southeast-1.amazoncognito.com");
  vi.stubEnv("VITE_COGNITO_CLIENT_ID", "demo");
  const detach = attachCloudAutosaveLifecycle();
  const attemptClose = () => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  try {
    expect(attemptClose()).toBe(false);
    cloudAutosave.arm(config, null);
    expect(attemptClose()).toBe(false);
    cloudAutosave.enqueue(save("local-save"));
    expect(attemptClose()).toBe(true);
    cloudAutosave.stop();
    expect(attemptClose()).toBe(false);
  } finally {
    cloudAutosave.stop();
    detach?.();
    vi.unstubAllEnvs();
  }
});
