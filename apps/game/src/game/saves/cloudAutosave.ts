import { cloudSaveConfig, hasCloudSession, writeCloudSave, type CloudSaveConfig } from "./cloudSaveClient";
import type { SavedGameV3 } from "./saveGame";

export type SyncStatus = "off" | "ready" | "queued" | "saving" | "saved" | "retry" | "conflict" | "invalid" | "login";
const delay = 1800;

export function createCloudAutosave(write = writeCloudSave) {
  let status: SyncStatus = "off";
  let session: { config: CloudSaveConfig; revision: string | null } | undefined;
  let pending: SavedGameV3 | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let flight: Promise<void> | undefined;
  const listeners = new Set<() => void>();
  const publish = (next: SyncStatus) => {
    if (status === next) return;
    status = next;
    listeners.forEach((update) => update());
  };
  const clear = () => { clearTimeout(timer); timer = undefined; };
  const schedule = () => { clear(); timer = setTimeout(() => void flush(), delay); };

  const stop = () => {
    clear();
    session = undefined;
    pending = undefined;
    publish("off");
  };
  function flush(): Promise<void> {
    clear();
    if (flight) return flight;
    if (!session || !pending || status === "conflict" || status === "login") return Promise.resolve();
    const active = session;
    const save = pending;
    publish("saving");
    flight = (async () => {
      try {
        const result = await write(active.config, active.revision, save);
        if (active !== session) return;
        active.revision = result.revision;
        if (pending === save) pending = undefined;
        publish(pending ? "queued" : "saved");
      } catch (error) {
        if (active !== session) return;
        const code = error instanceof Error ? error.message : "";
        publish(code === "conflict" ? "conflict" : code === "login" ? "login" :
          code === "invalid" || code === "too-large" ? "invalid" : "retry");
      } finally {
        flight = undefined;
        if (session && pending && status === "queued") schedule();
      }
    })();
    return flight;
  }

  return {
    getStatus: () => status,
    subscribe(update: () => void) {
      listeners.add(update);
      return () => { listeners.delete(update); };
    },
    arm(config: CloudSaveConfig, revision: string | null) {
      stop();
      session = { config, revision };
      publish("ready");
    },
    stop,
    enqueue(save: SavedGameV3) {
      if (!session || status === "conflict" || status === "login") return;
      pending = save;
      if (!flight) { publish("queued"); schedule(); }
    },
    hasPending: () => pending !== undefined,
    flush,
  };
}

export const cloudAutosave = createCloudAutosave();

export function attachCloudAutosaveLifecycle() {
  if (!cloudSaveConfig()) return;
  const warn = (event: BeforeUnloadEvent) => {
    if (!cloudAutosave.hasPending()) return;
    event.preventDefault();
    event.returnValue = true;
  };
  const updateWarning = () => {
    if (cloudAutosave.hasPending()) window.addEventListener("beforeunload", warn);
    else window.removeEventListener("beforeunload", warn);
  };
  const whenHidden = () => {
    // Send already queued checkpoints early. Never rely on an asynchronous unload request.
    if (document.visibilityState === "hidden" && hasCloudSession()) void cloudAutosave.flush();
  };
  const unsubscribe = cloudAutosave.subscribe(updateWarning);
  updateWarning();
  document.addEventListener("visibilitychange", whenHidden);
  return () => {
    unsubscribe();
    window.removeEventListener("beforeunload", warn);
    document.removeEventListener("visibilitychange", whenHidden);
  };
}
