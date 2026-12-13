// The player picks Alex's reply as text. Only the NPC can play voice during the street exchange.
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stopLineVoice, lineVoiceKey, setLineAudioFactoryForTests, setLineVoiceHeld, type LineAudio } from "../device/lineVoice";
import type { ActiveStoryNpcDialogue, AmbientStreetBark } from "../../testbus/openworld/simulation/storyNpcs";
import { startInterview, storyTurn } from "../../../game/narrative/chapter1/mission03";
import { useStreetVoice } from "./useOutsideWorld";

// Every voice ID is "recorded" here, so an unwanted request for Alex's reply would be observable.
vi.mock("../voice/mission02Voice", () => ({
  mission02VoiceUrl: (voiceId: string | null | undefined) => (voiceId ? `/clip/${voiceId}.mp3` : null),
}));

class FakeAudio implements LineAudio {
  src = "";
  preload = "";
  currentTime = 0;
  private readonly listeners = new Map<string, Set<() => void>>();
  addEventListener(type: string, listener: () => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)?.add(listener);
  }
  removeEventListener(type: string, listener: () => void) {
    this.listeners.get(type)?.delete(listener);
  }
  fire(type: string) {
    [...(this.listeners.get(type) ?? [])].forEach((listener) => listener());
  }
  play() {
    return Promise.resolve();
  }
  pause() {}
}

const created: FakeAudio[] = [];
const flush = async () => {
  for (let i = 0; i < 6; i += 1) await act(async () => void (await Promise.resolve()));
};
const dialogue = (replyVoiceId: string | null, npcVoiceId: string | null = "npc.answer"): ActiveStoryNpcDialogue =>
  ({ lineKey: 7, currentVoiceId: npcVoiceId, lastPlayerReplyVoiceId: replyVoiceId }) as unknown as ActiveStoryNpcDialogue;
const ready = async (index: number) => {
  await flush();
  await act(async () => created[index].fire("canplay"));
  await flush();
};

function setup() {
  created.length = 0;
  setLineAudioFactoryForTests((url) => {
    const audio = new FakeAudio();
    audio.src = url;
    created.push(audio);
    return audio;
  });
}

afterEach(() => { setLineAudioFactoryForTests(null); vi.useRealTimers(); });

describe("street voice", () => {
  it("advances a scripted turn on natural completion only and waits for explicit choices", async () => {
    setup();
    vi.useFakeTimers();
    const advance = vi.fn();
    const view = renderHook(({ line, replies }: { line: number; replies: number }) => {
      const turn = storyTurn({ ...startInterview(), line: replies ? "m02.s00.coba.02" : "m02.s00.coba.01" });
      useStreetVoice({ ...dialogue(null, "m02.s00.coba.01"), lineKey: line, scripted: true, turn },
        null, "vi", undefined, null, false, null, advance);
    }, { initialProps: { line: 1, replies: 0 } });
    await ready(0);
    view.rerender({ line: 2, replies: 0 });
    await ready(1);
    created[0].fire("ended");
    expect(advance).not.toHaveBeenCalled();
    act(() => created[1].fire("ended"));
    vi.advanceTimersByTime(999);
    expect(advance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(advance).toHaveBeenCalledOnce();
    view.rerender({ line: 3, replies: 3 });
    await ready(2);
    act(() => created[2].fire("ended"));
    vi.advanceTimersByTime(30000);
    expect(advance).toHaveBeenCalledOnce();
    view.unmount();
    expect(lineVoiceKey()).toBeNull();
  });

  it.each(["missing", "load", "decode", "muted", "interrupted"])("uses a finite subtitle beat for %s", async mode => {
    setup();
    vi.useFakeTimers();
    const advance = vi.fn();
    const turn = storyTurn({ ...startInterview(), line: "m02.s00.coba.01" });
    const view = renderHook(() => useStreetVoice({
      ...dialogue(null, mode === "missing" ? null : "coba"), scripted: true, turn, currentText: turn.lines[0],
    }, null, "vi", { soundEnabled: mode !== "muted", englishFallback: false }, null, false, null, advance));
    if (mode === "decode" || mode === "interrupted") await ready(0);
    if (mode === "interrupted") act(() => stopLineVoice());
    else if (created.length) await act(async () => created[0].fire("error"));
    expect(view.result.current.fallback).toBe(mode !== "muted");
    vi.advanceTimersByTime(1500);
    expect(advance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(20000);
    expect(advance).toHaveBeenCalledOnce();
  });

  it("holds the remaining beat on pause and cancels stale beats on language swap and exit", async () => {
    setup();
    vi.useFakeTimers();
    const advance = vi.fn();
    const turn = storyTurn({ ...startInterview(), line: "m02.s00.coba.01" });
    const view = renderHook(({ paused, locale }: { paused: boolean; locale: "vi" | "en" }) =>
      useStreetVoice({ ...dialogue(null), scripted: true, turn }, null, locale, undefined, null, paused, null, advance),
      { initialProps: { paused: false, locale: "vi" as "vi" | "en" } });
    await ready(0);
    act(() => created[0].fire("ended"));
    vi.advanceTimersByTime(600);
    view.rerender({ paused: true, locale: "vi" });
    vi.advanceTimersByTime(30000);
    expect(advance).not.toHaveBeenCalled();
    view.rerender({ paused: false, locale: "vi" });
    vi.advanceTimersByTime(399);
    expect(advance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(advance).toHaveBeenCalledOnce();
    view.rerender({ paused: false, locale: "en" });
    await ready(1);
    act(() => created[1].fire("ended"));
    view.rerender({ paused: false, locale: "vi" });
    await ready(2);
    vi.advanceTimersByTime(3000);
    expect(advance).toHaveBeenCalledOnce();
    act(() => created[2].fire("ended"));
    view.unmount();
    vi.advanceTimersByTime(3000);
    expect(advance).toHaveBeenCalledOnce();
  });

  it("unlocks choices only after audio and replays the saved line on Continue without old callbacks", async () => {
    setup();
    vi.useFakeTimers();
    const advance = vi.fn();
    const turn = storyTurn({ ...startInterview(), line: "m02.s00.coba.02" });
    const useChoice = () => useStreetVoice({ ...dialogue(null), scripted: true, turn },
      null, "vi", undefined, null, false, null, advance);
    const first = renderHook(useChoice);
    await ready(0);
    first.unmount();
    const resumed = renderHook(useChoice);
    await ready(1);
    act(() => created[0].fire("ended"));
    expect(resumed.result.current.locked).toBe(true);
    act(() => created[1].fire("ended"));
    expect(resumed.result.current.locked).toBe(false);
    vi.advanceTimersByTime(30000);
    expect(advance).not.toHaveBeenCalled();
  });

  it("never resumes audio under Settings on tab return and freezes the post-voice beat offscreen", async () => {
    setup();
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, "hidden", "get");
    const change = (value: boolean) => {
      hidden.mockReturnValue(value);
      document.dispatchEvent(new Event("visibilitychange"));
    };
    try {
      const advance = vi.fn();
      const turn = storyTurn({ ...startInterview(), line: "m02.s00.coba.01" });
      renderHook(() => useStreetVoice({ ...dialogue(null), scripted: true, turn },
        null, "vi", undefined, null, false, null, advance));
      await ready(0);
      const play = vi.spyOn(created[0], "play");
      setLineVoiceHeld(true);
      change(true);
      change(false);
      expect(play).not.toHaveBeenCalled();
      setLineVoiceHeld(false);
      expect(play).toHaveBeenCalledOnce();
      act(() => created[0].fire("ended"));
      vi.advanceTimersByTime(250);
      change(true);
      vi.advanceTimersByTime(60000);
      change(false);
      vi.advanceTimersByTime(749);
      expect(advance).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(advance).toHaveBeenCalledOnce();
    } finally {
      hidden.mockRestore();
    }
  });

  it("stops the ambient call and plays the NPC’s recorded first line on interaction", async () => {
    setup();
    const bark: AmbientStreetBark = {
      npcId: "unverified_driver", speaker: { en: "Driver", vi: "Tài xế" },
      text: { en: "Over here.", vi: "Qua đây nè." }, voiceId: "m02.driver.ambient",
    };
    const view = renderHook(
      ({ current }: { current: ActiveStoryNpcDialogue | null }) =>
        useStreetVoice(current, bark, "vi", { soundEnabled: true, englishFallback: false }),
      { initialProps: { current: null } as { current: ActiveStoryNpcDialogue | null } },
    );
    await ready(0);
    expect(lineVoiceKey()).toBe("street-bark:m02.driver.ambient");
    view.rerender({ current: dialogue(null, "m02.driver.opening") });
    await ready(1);
    expect(created.map((audio) => audio.src)).toEqual(["/clip/m02.driver.ambient.mp3", "/clip/m02.driver.opening.mp3"]);
    expect(lineVoiceKey()).toBe("street-line:7");
  });

  it("plays the NPC at once without playing or fetching Alex's recorded reply", async () => {
    setup();
    renderHook(() => useStreetVoice(dialogue("m02.coba.interview.process.alex"), null, "en", { soundEnabled: true, englishFallback: false }));
    await ready(0);
    expect(created.map((audio) => audio.src)).toEqual(["/clip/npc.answer.mp3"]);
    expect(lineVoiceKey()).toBe("street-line:7");
  });

  it("lets the NPC answer at once when the reply has no recording", async () => {
    setup();
    renderHook(() => useStreetVoice(dialogue(null), null, "en", { soundEnabled: true, englishFallback: false }));
    await ready(0);
    expect(created.map((audio) => audio.src)).toEqual(["/clip/npc.answer.mp3"]);
    expect(lineVoiceKey()).toBe("street-line:7");
  });

  it("does not play Alex as a fallback when the NPC answer has no voice", async () => {
    setup();
    renderHook(() => useStreetVoice(dialogue("m02.driver.driver_ask_app.alex", null), null, "en", { soundEnabled: true, englishFallback: false }));
    await flush();
    expect(created).toHaveLength(0);
  });

  it("stops the NPC voice when the conversation moves on", async () => {
    setup();
    const view = renderHook(() => useStreetVoice(dialogue("m02.coba.after.thanks.alex"), null, "en", { soundEnabled: true, englishFallback: false }));
    await ready(0);
    view.unmount();
    expect(lineVoiceKey()).toBeNull();
    await act(async () => created[0].fire("ended"));
    await flush();
    expect(created).toHaveLength(1);
  });

  it("keeps the same Cô Ba recording across Pause/Settings and does not start a different one under the menu", async () => {
    setup();
    const cue = (voiceId: string) => dialogue(null, voiceId);
    const view = renderHook(
      ({ paused, voiceId }: { paused: boolean; voiceId: string }) =>
        useStreetVoice(cue(voiceId), null, "en", { soundEnabled: true, englishFallback: false }, null, paused),
      { initialProps: { paused: false, voiceId: "m02.coba.after.thanks" } },
    );
    await ready(0);
    const before = created[0];
    before.currentTime = 2.3;
    const play = vi.spyOn(before, "play");
    const pause = vi.spyOn(before, "pause");
    act(() => setLineVoiceHeld(true));
    view.rerender({ paused: true, voiceId: "m02.coba.after.recap" });
    await flush();
    expect(created).toEqual([before]);
    expect(pause).toHaveBeenCalledTimes(1);
    expect(play).not.toHaveBeenCalled();
    expect(lineVoiceKey()).toBe("street-line:7");
    act(() => setLineVoiceHeld(false));
    view.rerender({ paused: false, voiceId: "m02.coba.after.thanks" });
    await flush();
    expect(created).toEqual([before]);
    expect(play).toHaveBeenCalledTimes(1);
    expect(before.currentTime).toBe(2.3);
  });

  it("is silent with sound off", async () => {
    setup();
    renderHook(() => useStreetVoice(dialogue("m02.coba.after.thanks.alex"), null, "en", { soundEnabled: false, englishFallback: false }));
    await flush();
    expect(created).toEqual([]);
  });
});

describe("Phin Nhỏ vendor voice", () => {
  it.each(["vi", "en"] as const)("plays the eight %s vendor clips once each, without Alex", async (locale) => {
    setup();
    const cues = ["callout", "order", "serve", "question", "call-back", "check-payment", "cash-safe", "cash-twice"] as const;
    type Cue = (typeof cues)[number];
    const view = renderHook(({ cue }: { cue: Cue }) =>
      useStreetVoice(dialogue("alex.must-remain-silent"), null, locale, { soundEnabled: true, englishFallback: false }, cue),
      { initialProps: { cue: "callout" } as { cue: Cue } });
    for (let i = 0; i < cues.length; i++) {
      view.rerender({ cue: cues[i] });
      await ready(i);
      expect(lineVoiceKey()).toBe(`street-cart:${cues[i]}`);
      view.rerender({ cue: cues[i] });
      expect(created).toHaveLength(i + 1);
    }
    expect(created.map(({ src }) => src)).toEqual([
      "vendor_callout", "vendor_menu", "vendor_serve", "vendor_mismatch", "vendor_callback",
      "vendor_receipt", "vendor_cash_safe", "vendor_cash_twice",
    ].map((name) => `/audio/chapter1/phin-nho/${locale}/${name}.mp3`));
  });

  it("plays one new invitation on return, without replaying it on nearby frame updates", async () => {
    setup();
    const view = renderHook(({ cue }: { cue: "callout" | null }) => useStreetVoice(null, null, "vi", undefined, cue),
      { initialProps: { cue: "callout" } });
    await ready(0);
    view.rerender({ cue: "callout" });
    expect(created).toHaveLength(1);
    view.rerender({ cue: null });
    expect(lineVoiceKey()).toBeNull();
    view.rerender({ cue: "callout" });
    await ready(1);
    view.rerender({ cue: "callout" });
    expect(created).toHaveLength(2);
    expect(created[1].src).toBe(created[0].src);
  });

  it("does not play a delayed recording after the vendor subtitle closes", async () => {
    setup();
    const view = renderHook(() => useStreetVoice(null, null, "vi", undefined, "callout"));
    await flush();
    const play = vi.spyOn(created[0], "play");
    view.unmount();
    await ready(0);
    expect(play).not.toHaveBeenCalled();
    expect(lineVoiceKey()).toBeNull();
  });

  it("keeps the vendor silent with sound off", async () => {
    setup();
    renderHook(() => useStreetVoice(null, null, "en", { soundEnabled: false, englishFallback: false }, "serve"));
    await flush();
    expect(created).toHaveLength(0);
  });
});
