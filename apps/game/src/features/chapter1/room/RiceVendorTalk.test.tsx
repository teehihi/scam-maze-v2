import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LAST_SUBMISSION_SCENARIO as scenario } from "../../../game/narrative/chapter1/lastSubmission";
import { mission03V6Lines } from "../../../game/narrative/chapter1/mission03V6Lines";
import { createInitialState } from "../../../game/narrative/reducer";
import { createChapterStore } from "../../../game/narrative/store";
import { setLineAudioFactoryForTests, stopLineVoice } from "../device/lineVoice";
import { RiceVendorTalk } from "./RiceVendorTalk";

function atTable(paidAt?: number) {
  const store = createChapterStore(createInitialState(scenario), scenario);
  store.dispatch({ type: "START_CHAPTER" });
  store.replace({ ...store.getState(), story: {
    phase: "waiting", line: null, asked: [], metres: 1, deposit: { phase: "unreachable", paidAt },
  } });
  return store;
}
const available = () => true;
const beat = () => act(() => vi.advanceTimersByTime(16000));
afterEach(() => { stopLineVoice(); setLineAudioFactoryForTests(null); vi.useRealTimers(); });

describe("V6 rice counter after the missed viewing", () => {
  it("does not invent a reply on interruption, a quick digit or a long pause", () => {
    vi.useFakeTimers();
    const store = atTable(2840);
    const turn = () => store.getState().story?.riceTalk;
    const first = render(<RiceVendorTalk store={store} locale="vi" gain={0} available={available} />);
    expect(screen.getByText("Chị Hạnh")).toBeTruthy();
    expect(screen.getByText(mission03V6Lines["m03.s08.rice_vendor.02"].vi)).toBeTruthy();
    fireEvent.keyDown(window, { code: "Digit1" });
    expect(turn()?.reply).toBeUndefined();
    beat();
    first.unmount(); beat();
    expect(turn()?.line).toBe("m03.s08.alex.01");
    const again = render(<RiceVendorTalk store={store} locale="en" gain={0} available={available} />);
    expect(screen.getByText(mission03V6Lines["m03.s08.alex.01"].en)).toBeTruthy();
    beat(); beat(); beat();
    expect(turn()?.line).toBeNull();
    expect(screen.getByRole("button", { name: /Tell her/ })).toBeTruthy();
    fireEvent.keyDown(window, { code: "Digit1", repeat: true });
    expect(turn()?.reply).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: /Keep it/ }));
    expect(turn()).toMatchObject({ line: "m03.s08.alex.09", reply: "private" });
    fireEvent.keyDown(window, { code: "Digit1" });
    beat();
    expect(turn()?.line).toBe("m03.s08.rice_vendor.11");
    beat();
    expect(store.getState().story?.phase).toBe("leavingMarket");
    again.unmount();
  });

  it("waits for recorded audio to end, respects volume, rejects a stale event and holds a real beat", async () => {
    vi.useFakeTimers();
    const store = atTable();
    const clips: (EventTarget & { src: string; volume: number })[] = [];
    setLineAudioFactoryForTests(src => {
      const clip = Object.assign(new EventTarget(), { src, volume: 1, preload: "", currentTime: 0, pause() {}, play() {} });
      clips.push(clip);
      return clip;
    });
    const begin = () => render(<RiceVendorTalk store={store} locale="vi" gain={.6} available={available} />);
    const play = async () => {
      await act(async () => { await Promise.resolve(); });
      await act(async () => { clips.at(-1)!.dispatchEvent(new Event("canplay")); });
    };
    const first = begin(); await play();
    expect(clips[0].src).toContain("/vi/lines/m03.s08.rice_vendor.02.mp3");
    expect(clips[0].volume).toBe(.6);
    first.unmount();
    const again = begin(); await play();
    const line = () => store.getState().story?.riceTalk?.line;
    act(() => { clips[0].dispatchEvent(new Event("ended")); vi.advanceTimersByTime(6000); });
    expect(line()).toBe("m03.s08.rice_vendor.02");
    act(() => { clips[1].dispatchEvent(new Event("ended")); vi.advanceTimersByTime(999); });
    expect(line()).toBe("m03.s08.rice_vendor.02");
    act(() => vi.advanceTimersByTime(1));
    expect(line()).toBe("m03.s08.alex.01");
    again.unmount();
  });

  it("uses the nonpayment account if Alex chooses to talk without sending a deposit", () => {
    vi.useFakeTimers();
    const store = atTable();
    const { unmount } = render(<RiceVendorTalk store={store} locale="vi" gain={0} available={available} />);
    beat(); beat(); beat();
    fireEvent.keyDown(window, { code: "Digit1" });
    expect(screen.getByText(mission03V6Lines["m03.s08.alex.06"].vi)).toBeTruthy();
    unmount();
  });
});
