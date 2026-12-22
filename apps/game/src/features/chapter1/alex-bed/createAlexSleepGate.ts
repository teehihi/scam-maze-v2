export interface AlexSleepCallbacks {
  onDone(): void;
  onSkip(): void;
  onCancel(): void;
}
export interface AlexSleepPlayback {
  skip(): void;
  cancel(): void;
}
type Start = (callbacks: AlexSleepCallbacks) => AlexSleepPlayback | null;
interface Active {
  callbacks: AlexSleepCallbacks;
  playback: AlexSleepPlayback | null;
}

/** Bind one loaded actor to one room session. No queued requests or game side effects. */
export function createAlexSleepGate() {
  let start: Start | null = null;
  let active: Active | null = null;

  function finish(token: Active, outcome: keyof AlexSleepCallbacks) {
    if (token !== active || !token.playback) return;
    active = null;
    token.callbacks[outcome]();
  }

  function cancel() {
    const token = active;
    if (!token) return;
    active = null;
    try { token.playback?.cancel(); }
    finally { token.callbacks.onCancel(); }
  }

  function begin(callbacks: AlexSleepCallbacks) {
    if (!start || active) return false;
    const token: Active = { callbacks, playback: null };
    active = token;
    try {
      const playback = start({
        onDone: () => finish(token, "onDone"),
        onSkip: () => finish(token, "onSkip"),
        onCancel: () => finish(token, "onCancel"),
      });
      if (token !== active) {
        playback?.cancel();
        return false;
      }
      if (!playback) {
        active = null;
        return false;
      }
      token.playback = playback;
      return true;
    } catch (error) {
      if (active === token) active = null;
      console.error(error);
      return false;
    }
  }

  return {
    begin,
    cancel,
    get pending() { return active !== null; },
    get ready() { return start !== null; },
    skip() {
      const token = active;
      if (!token?.playback) return;
      try { token.playback.skip(); }
      catch (error) {
        if (active === token) cancel();
        console.error(error);
      }
    },
    mount(render: Start) {
      if (start) throw new Error("Alex already has an active presenter");
      start = render;
      return () => {
        if (start !== render) return;
        start = null;
        cancel();
      };
    },
  };
}
export type AlexSleepGate = ReturnType<typeof createAlexSleepGate>;
