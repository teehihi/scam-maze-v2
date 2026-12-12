import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import type { MainStory } from "../../../game/narrative/chapter1/mission03";
import { RENT_GATE, RENT_MEETING_MINUTE, atMarketGate, progressRental } from "../../../game/narrative/chapter1/rentalMeeting";
import { PhoneOverlay } from "../phone/PhoneOverlay";
import { mission03V6Lines } from "../../../game/narrative/chapter1/mission03V6Lines";
import { Maskbook, RentalThread, rentalChat, type RentalProps } from "./RentalSearch";

const base: MainStory = { phase: "listing", line: null, metres: 9, asked: [], notesCompiledAt: 1500, rentReplies: [] };
const props: RentalProps = { story: base, send: () => undefined, locale: "vi", atGate: true, minute: RENT_MEETING_MINUTE, paused: false, sound: false };

afterEach(() => { vi.useRealTimers(); });
describe("V6 Maskbook & Binh Tay", () => {
  it("waits for each text send, shows the second photo after the quoted price, and never plays text as voice", () => {
    vi.useFakeTimers();
    function Host() {
      const [story, setStory] = useState(base);
      return <Maskbook {...props} story={story} send={action => {
        if (action.type !== "STORY_RENT") throw Error("Unexpected action");
        const next = progressRental(story, action, 1501)!;
        setStory(next);
        return next;
      }} />;
    }
    render(<Host />);
    fireEvent.click(screen.getByText("Nhắn tin"));
    expect(screen.queryByText("Còn em nha. Em tính ở mấy người?")).toBeNull();
    for (const [index, text] of ["Anh ơi phòng này còn không anh?", "Dạ em ở một mình. Phòng trong hình là 1 triệu luôn hả anh?", "Mai em qua coi phòng được không anh?", "Dạ anh."].entries()) {
      fireEvent.click(screen.getByText(text));
      act(() => vi.advanceTimersByTime(700));
      act(() => vi.advanceTimersByTime(1700));
      expect(screen.queryByRole("img") !== null).toBe(index >= 1);
    }
    expect(screen.getByText(/Chợ Bình Tây · Thứ Năm/)).toBeTruthy();
    expect(document.querySelector(".messages-listen")).toBeNull();
  });

  it("requires both a visit to the gate and Thursday 4 PM to unlock dialing", () => {
    const story: MainStory = { ...base, phase: "appointment", rentReplies: [1500,1501,1502,1503] };
    const send = vi.fn();
    const screenAt = (minute: number, x: number) => <RentalThread {...props} story={story} phone back={vi.fn()} send={send} minute={minute}
      atGate={atMarketGate({ ...RENT_GATE, x })} />;
    const { rerender } = render(screenAt(RENT_MEETING_MINUTE - 1, RENT_GATE.x));
    fireEvent.click(screen.getByText(/Chợ Bình Tây · Thứ Năm/));
    rerender(screenAt(RENT_MEETING_MINUTE, RENT_GATE.x + 13));
    fireEvent.click(screen.getByText(/Chợ Bình Tây · Thứ Năm/));
    expect(send).not.toHaveBeenCalled();
    rerender(screenAt(RENT_MEETING_MINUTE, RENT_GATE.x));
    fireEvent.click(screen.getByText("Gọi người cho thuê"));
    expect(send).toHaveBeenCalledWith({ type: "STORY_RENT", step: "dial", cursor: 0 });
  });

  it("holds the silent fallback while paused, cancels it on unmount, and resumes the same turn", () => {
    vi.useFakeTimers();
    const send = vi.fn();
    const story: MainStory = { ...base, phase: "calling", rentCallIndex: 0 };
    const call = (paused: boolean) => <RentalThread {...props} story={story} phone back={vi.fn()} paused={paused} send={send} />;
    const { unmount, rerender } = render(call(true));
    expect(screen.getByText("Alo?")).toBeTruthy();
    act(() => vi.advanceTimersByTime(6000));
    expect(send).not.toHaveBeenCalled();
    rerender(call(false));
    unmount();
    act(() => vi.advanceTimersByTime(6000));
    expect(send).not.toHaveBeenCalled();
    render(call(false));
    act(() => vi.advanceTimersByTime(2800));
    expect(send).toHaveBeenCalledExactlyOnceWith({ type: "STORY_RENT", step: "heard", cursor: 0 });
  });

  it("requires confirmation, permits deferring and protects money owed for an unfinished meal", () => {
    const send = vi.fn();
    const story: MainStory = { ...base, phase: "waiting", rentReplies: [1500,1501,1502,1503], deposit: { phase: "choose", requestAt: 2860 } };
    const surface = (reserved: number) => <RentalThread {...props} story={story} phone back={vi.fn()} send={send} balance={2_010_000} reserved={reserved} />;
    const { rerender } = render(surface(35000));
    fireEvent.click(screen.getByText("Chuyển khoản"));
    fireEvent.click(screen.getByText("Không đủ số dư khả dụng"));
    expect(send).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Để sau"));
    expect(send).toHaveBeenLastCalledWith({ type: "STORY_DEPOSIT", step: "defer" });
    rerender(surface(0));
    fireEvent.click(screen.getByText("Chuyển khoản"));
    expect(send).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText("Xác nhận chuyển 2.000.000 ₫"));
    expect(send).toHaveBeenLastCalledWith({ type: "STORY_DEPOSIT", step: "pay" });
  });

  it("answers on the actual phone and opens the V6 renter scene instead of the generic contacts tab", () => {
    vi.useFakeTimers();
    function Handset() {
      const [answered, setAnswered] = useState(false);
      const story: MainStory = { ...base, phase: "waiting", rentReplies: [1500,1501,1502,1503],
        ...(answered && { deposit: { phase: "call" as const, sequence: "request" as const, index: 0 } }) };
      return <PhoneOverlay rental={{ ...props, story }} records={{ calls: [], summaries: [], voicemail: null, savedContact: null, deviceActions: [] }}
        messages={[]} onInspectEvidence={vi.fn()} onDeviceAction={vi.fn()} onCallSavedContact={vi.fn()} onClose={vi.fn()}
        incomingCall={answered ? undefined : { caller: rentalChat(story, "vi"), onAccept: () => setAnswered(true), onDecline: vi.fn() }} />;
    }
    render(<Handset />);
    fireEvent.click(screen.getByTestId("incoming-call-accept"));
    expect(screen.getByText(mission03V6Lines["m03.s07.renter.01"].vi)).toBeTruthy();
    expect(screen.queryByText("Chuyển khoản")).toBeNull();
  });
});
