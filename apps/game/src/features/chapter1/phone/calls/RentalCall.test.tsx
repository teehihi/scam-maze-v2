import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { makeLabSession } from "../../../../dev/chapterLabSessions";
import { LAST_SUBMISSION_SCENARIO as scenario } from "../../../../game/narrative/chapter1/lastSubmission";
import { RENTAL_PHONE, meetingCall } from "../../../../game/narrative/chapter1/rentalMeeting";
import { depositDue, depositSequences } from "../../../../game/narrative/chapter1/rentalDeposit";
import { chapterReducer } from "../../../../game/narrative/reducer";
import { elapsedMinutes } from "../../../../game/narrative/world";
import type { CoreAction } from "../../../../game/narrative/types";
import { encodeProgress, restoreProgress } from "../../../../game/saves/chapterProgress";
import { setLineAudioFactoryForTests, type LineAudio } from "../../device/lineVoice";
import { rentalChat } from "../../room/RentalSearch";
import { PhoneOverlay } from "../PhoneOverlay";

vi.mock("../../../../game/narrative/activeScenario", async (original) => original());
vi.mock("../../../../i18n/narrative/lastSubmission.vi", async (original) => original());

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { setLineAudioFactoryForTests(null); vi.useRealTimers(); });
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const click = (id: string) => fireEvent.click(screen.getByTestId(id));

function setup(scene: "05" | "06" | "07", sound = false, locale: "en" | "vi" = "vi") {
  const { state: initial, pose } = makeLabSession({ scene, meal: "empty", light: "authored", dish: "braised", paidDeposit: false }).restored!;
  let state = initial;
  const dispatch = (action: CoreAction) => {
    const result = chapterReducer(state, action, scenario);
    if (!result.accepted) return undefined;
    state = result.state;
    return state.story;
  };
  const restore = () => {
    const result = restoreProgress(JSON.parse(JSON.stringify(encodeProgress(state, pose, "start"))), scenario);
    if (!result.ok) throw Error(result.reason);
    expect(result.state.story).toEqual(state.story);
    state = result.state;
  };
  function Device() {
    const [story, setStory] = useState(state.story!);
    const minute = elapsedMinutes(state, scenario);
    const send = (action: CoreAction) => {
      const next = dispatch(action);
      if (next) setStory(next);
      return next;
    };
    return <PhoneOverlay initialRoute={story.phase === "calling" || story.deposit?.phase === "call" ? "home" : "calls"}
      records={{ calls: [], summaries: [], voicemail: null, savedContact: null, deviceActions: [] }} messages={[]}
      onInspectEvidence={vi.fn()} onCallSavedContact={vi.fn()} onDeviceAction={vi.fn()} onClose={vi.fn()}
      incomingCall={depositDue(story, minute) ? { caller: rentalChat(story, locale),
        onAccept: () => send({ type: "STORY_DEPOSIT", step: "answer" }),
        onDecline: () => send({ type: "STORY_DEPOSIT", step: "later" }) } : undefined}
      rental={{ story, send, minute, locale, sound, paused: false, atGate: true }} />;
  }
  return { Device, dispatch, restore, current: () => state.story!, cash: () => state.resources.cash };
}

it("dials only the listing number, rings before speaking and restores the in-progress cue without ringing twice", () => {
  const v = setup("05");
  const first = render(<v.Device />);
  click("calls-tab-keypad");
  click("dial-key-9");
  click("dial-call");
  expect(v.current().phase).toBe("appointment");
  click("dial-backspace");
  for (const n of RENTAL_PHONE.replaceAll(" ", "")) click("dial-key-" + n);
  click("dial-call");
  const phase = () => screen.getByTestId("rental-call").dataset.phase;
  expect(phase()).toBe("dialing");
  tick(410);
  expect(phase()).toBe("ringing");
  expect(screen.queryByText("Alo?")).toBeNull();
  tick(1300);
  expect(phase()).toBe("connecting");
  tick(420);
  expect(phase()).toBe("connected");
  expect(screen.getByText("Alo?")).toBeTruthy();
  expect(screen.getByText("Chỉ phụ đề")).toBeTruthy();
  tick(1800);
  expect(screen.getByRole("timer").textContent).toBe("00:01");
  tick(1000);
  expect(v.current().rentCallIndex).toBe(1);
  first.unmount();
  v.restore();
  render(<v.Device />);
  expect(phase()).toBe("connected");
  expect(screen.getByTestId("rental-call").dataset.line).toBe(meetingCall[1]);
  click("call-screen-hang-up");
  expect(v.current().phase).toBe("appointment");
  tick(10000);
  expect(v.current().rentCallIndex).toBe(1);
  expect(v.current().rentalCalls).toHaveLength(1);
  v.restore();
  v.dispatch({ type: "STORY_RENT", step: "dial", cursor: 0 });
  expect(v.current().rentCallIndex).toBe(1);
});

it("records missed/declined calls separately and waits until the next callback after a hangup", () => {
  const v = setup("06");
  const initial = v.cash();
  const wait = (minutes: number) => v.dispatch({ type: "ADVANCE_TIME", minutes });
  wait(30);
  v.dispatch({ type: "STORY_DEPOSIT", step: "missed" });
  expect(v.dispatch({ type: "STORY_DEPOSIT", step: "answer" })).toBeUndefined();
  wait(5);
  const phone = render(<v.Device />);
  click("incoming-call-decline");
  expect(screen.getByText(/Gọi nhỡ/)).toBeTruthy();
  expect(screen.getByText(/Đã từ chối/)).toBeTruthy();
  phone.unmount();
  wait(5);
  const answered = render(<v.Device />);
  expect(screen.getAllByTestId("dynamic-island")).toHaveLength(1);
  expect(screen.getByTestId("incoming-call-screen")).toBeTruthy();
  expect(screen.getByTestId("incoming-call-name").textContent).toBe("Anh Duy");
  click("incoming-call-accept");
  expect(screen.getAllByTestId("dynamic-island")).toHaveLength(1);
  expect(screen.getByTestId("call-screen")).toBeTruthy();
  expect(screen.queryByTestId("incoming-call-screen")).toBeNull();
  tick(420);
  tick(14000);
  expect(v.current().deposit?.index).toBe(1);
  click("call-screen-hang-up");
  answered.unmount();
  expect(v.dispatch({ type: "STORY_DEPOSIT", step: "pay" })).toBeUndefined();
  expect(v.cash()).toBe(initial);
  v.restore();
  wait(5);
  render(<v.Device />);
  click("incoming-call-accept");
  tick(420);
  expect(screen.getByTestId("rental-call").dataset.line).toBe(depositSequences.request[1]);
  for (let i = 1; i < depositSequences.request.length; i++) tick(18000);
  expect(screen.getByTestId("rental-call").dataset.phase).toBe("ended");
  tick(700);
  expect(v.current().deposit?.phase).toBe("choose");
  expect(v.cash()).toBe(initial);
});

class Clip extends EventTarget implements LineAudio {
  src = ""; preload = ""; currentTime = 0; volume = 1;
  play = vi.fn(); pause = vi.fn();
  async emit(name: string) { await act(async () => { this.dispatchEvent(new Event(name)); }); }
}

it.each(["en", "vi"] as const)("finishes original %s clips, changes levels live and waits for silence without starting a second clip", async locale => {
  const clips: Clip[] = [];
  setLineAudioFactoryForTests(() => { const clip = new Clip(); clips.push(clip); return clip; });
  const v = setup("07", true, locale);
  render(<v.Device />);
  tick(420);
  const [clip] = clips;
  expect(clip.src).toContain("/" + locale + "/lines/m03.s07.renter.01.mp3");
  await clip.emit("canplay");
  expect(clip.volume).toBe(.73);
  click("call-screen-speaker");
  expect(clip.volume).toBe(1);
  click("call-screen-mute");
  expect(clip.volume).toBe(1);
  expect(clip.play).toHaveBeenCalledTimes(1);
  tick(15000);
  expect(v.current().deposit?.index).toBe(0);
  await clip.emit("ended");
  tick(999);
  expect(clips).toHaveLength(1);
  tick(1);
  expect(clips[1].src).toContain("/" + locale + "/lines/m03.s07.alex.01.mp3");
  await clips[1].emit("canplay");
  expect(clips[1].volume).toBe(0);
  click("call-screen-mute");
  expect(clips[1].volume).toBe(1);
  expect(clips).toHaveLength(2);
});

it("cancels a ringing call without revealing any subtitle and lets Alex retry from Recents", () => {
  const v = setup("05");
  const first = render(<v.Device />);
  click("calls-tab-contacts");
  click("rental-contact");
  tick(410);
  click("call-screen-hang-up");
  first.unmount();
  tick(5000);
  v.restore();
  expect(v.current().phase).toBe("appointment");
  expect(v.current().rentalCalls?.[0]?.status).toBe("cancelled");
  expect(v.dispatch({ type: "STORY_DEPOSIT", step: "connect" })).toBeUndefined();
  render(<v.Device />);
  fireEvent.click(screen.getByText(/Đã hủy/));
  expect(screen.getByTestId("rental-call").dataset.phase).toBe("dialing");
  expect(v.current().rentalCalls).toHaveLength(2);
});

it("never reconnects a paid, blocked number or duplicates its transaction on redial", () => {
  const v = setup("07");
  for (const line of depositSequences.request) v.dispatch({ type: "STORY_DEPOSIT", step: "heard", line });
  for (const step of ["pay", "confirm"] as const) v.dispatch({ type: "STORY_DEPOSIT", step });
  const balance = v.cash();
  const first = render(<v.Device />);
  click("calls-tab-contacts");
  click("rental-contact");
  expect(screen.getByTestId("rental-call").dataset.phase).toBe("failed");
  expect(screen.queryByRole("timer")).toBeNull();
  expect(v.dispatch({ type: "STORY_DEPOSIT", step: "connect" })).toBeUndefined();
  tick(14000); tick(14000);
  expect(v.current().deposit?.phase).toBe("unreachable");
  first.unmount();
  v.restore();
  render(<v.Device />);
  click("calls-tab-contacts");
  click("rental-contact");
  expect(screen.getByText("Không thể kết nối")).toBeTruthy();
  expect(v.cash()).toBe(balance);
  expect(v.current().rentalCalls?.[0]?.status).toBe("failed");
});
