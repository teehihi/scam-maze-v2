import { applyLocale } from "../../../i18n";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RentalThesis } from "./RentalThesis";
import { DesktopNavProvider } from "./desktop/desktopNav";
import { useCallback, useRef, useState } from "react";
import type { MainStory } from "../../../game/narrative/chapter1/mission03";
import { meetingCall, RENT_GATE, RENT_MEETING_MINUTE, atMarketGate, progressRental } from "../../../game/narrative/chapter1/rentalMeeting";
import { PhoneOverlay } from "../phone/PhoneOverlay";
import { mission03V6Lines } from "../../../game/narrative/chapter1/mission03V6Lines";
import { useRentalDelivery } from "./RentalComposer";
import { RENTAL_PHONE } from "../../../game/narrative/chapter1/rentalMeeting";
import { RentalThread, rentalChat, type RentalProps } from "./RentalSearch";

const base: MainStory = { phase: "listing", line: null, metres: 9, asked: [], notesCompiledAt: 1500, rentReplies: [] };
const props: RentalProps = { story: base, send: () => undefined, locale: "vi", atGate: true, minute: RENT_MEETING_MINUTE, paused: false, sound: false };

afterEach(() => { vi.useRealTimers(); });
describe("V6 Maskbook & Binh Tay", () => {
  it("keeps the latest SMS visible when the reply editor grows unless reading older messages", () => {
    let resize!: () => void;
    const disconnect = vi.fn();
    vi.stubGlobal("ResizeObserver", class {
      private callback: () => void;
      constructor(callback: () => void) { this.callback = callback; }
      observe(target: Element) {
        if (target.matches(".messages-history")) resize = this.callback;
      }
      disconnect = disconnect;
    });
    try {
      const story: MainStory = { ...base, rentReplies: [1500], rentSms: {} };
      const view = render(<RentalThread {...props} story={story} phone back={vi.fn()} />);
      const list = screen.getByTestId("conversation-history");
      Object.defineProperties(list, { scrollHeight: { value: 500 }, clientHeight: { value: 200 } });
      list.scrollTop = 240;
      resize();
      expect(list.scrollTop).toBe(500); // jsdom does not clamp to the maximum.
      list.scrollTop = 80;
      fireEvent.scroll(list);
      resize();
      expect(list.scrollTop).toBe(80);
      view.unmount();
      expect(disconnect).toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it.each(["keyboard", "notes"])("compiles the V6 note only once (%s), then opens the actual Maskbook app", path => {
    const openApp = vi.fn();
    const command = vi.fn();
    const onKey = vi.fn();
    function Host() {
      const [active, setActive] = useState(false);
      const [story, setStory] = useState<MainStory>({ ...base, phase: "room" });
      return <DesktopNavProvider value={{ openApp, setEscapeHandler: vi.fn(), openBrowser: vi.fn() }}>
        <RentalThesis phase={story.phase} locale="en" files={[
          { id: "file.m02-market-notes", body: "", marketNotes: [
            { id: "q1", title: { vi: "Ai", en: "Who" }, body: { vi: "Cô Ba", en: "Cô Ba" } },
          ] },
          { id: "file.m03-findings", body: "Section text from the saved file." },
        ]} notebook={useRef(null)} writing={{ active, setActive, draft: null, completedSessions: 1,
          onDraft: vi.fn(), relaxed: false, onRelaxed: vi.fn(), onKey }}
          send={action => {
            command(action);
            if (action.type !== "STORY_RENT") throw Error("Unexpected action");
            const next = progressRental(story, action, 1501)!;
            setStory(next);
            return next;
          }}>
          <div>Thesis</div>
        </RentalThesis>
      </DesktopNavProvider>;
    }
    render(<Host />);
    fireEvent.click(screen.getByText(/Review the Binh Tay field notes/));
    expect(screen.getByText("Who:")).toBeTruthy();
    if (path === "keyboard") {
      fireEvent.click(screen.getByText("Type the conclusion for 3.3"));
      expect(command).not.toHaveBeenCalled();
      for (const ch of "A screenshot alone is not proof of payment.") {
        fireEvent.input(screen.getByTestId("writing-input"), { target: { value: ch } });
      }
      expect(onKey).toHaveBeenCalled();
    } else {
      fireEvent.click(screen.getByText("Insert from notes"));
    }
    expect(command).toHaveBeenCalledExactlyOnceWith({ type: "STORY_RENT", step: "notes", cursor: 0 });
    expect(screen.getByText("Section text from the saved file.")).toBeTruthy();
    fireEvent.click(screen.getByText("Open Maskbook"));
    expect(openApp).toHaveBeenCalledWith("device-housing");
  });

  it("resumes the saved S05 turn directly on phone re-entry and releases call ownership on close", () => {
    vi.useFakeTimers();
    const send = vi.fn();
    const active = vi.fn();
    const { unmount } = render(<PhoneOverlay rental={{ ...props, paused: true, send, story: {
      ...base, phase: "calling", rentReplies: [1500,1501,1502,1503], rentCallIndex: 2,
    } }} records={{ calls: [], summaries: [], voicemail: null, savedContact: null, deviceActions: [] }}
      messages={[]} onInspectEvidence={vi.fn()} onDeviceAction={vi.fn()} onCallSavedContact={vi.fn()} onClose={vi.fn()}
      onCallActiveChange={active} />);
    expect(screen.getByTestId("rental-call").dataset.line).toBe(meetingCall[2]);
    expect(screen.getByText("Chỉ phụ đề")).toBeTruthy();
    expect(active).toHaveBeenLastCalledWith(true);
    act(() => vi.advanceTimersByTime(18000));
    expect(send).not.toHaveBeenCalled();
    unmount();
    expect(active).toHaveBeenLastCalledWith(false);
  });

  it("composes on the handset, persists unread replies while closed, and sends the second photo after the price", () => {
    vi.useFakeTimers();
    const inbox: MainStory[] = [];
    function Host() {
      const [story, setStory] = useState(base);
      const [open, setOpen] = useState(true);
      const [locked, setLocked] = useState(false);
      const send = useCallback<RentalProps["send"]>(action => {
        if (action.type !== "STORY_RENT") throw Error("Unexpected action");
        const next = progressRental(story, action, 1501)!;
        if (!next) throw Error(JSON.stringify(action));
        inbox.push(next);
        setStory(next);
        return next;
      }, [story]);
      useRentalDelivery(story.rentSms?.pending, true, send);
      return open ? <PhoneOverlay rental={{ ...props, story, send, atGate: false }}
        records={{ calls: [], summaries: [], voicemail: null, savedContact: null, deviceActions: [] }}
        messages={[]} onInspectEvidence={vi.fn()} onDeviceAction={vi.fn()} onCallSavedContact={vi.fn()}
        onClose={() => { setOpen(false); setLocked(true); }} startLocked={locked} />
        : <button onClick={() => setOpen(true)}>Raise phone</button>;
    }
    render(<Host />);
    fireEvent.click(screen.getByTestId("phone-app-maskbook"));
    expect(screen.getByText(RENTAL_PHONE)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Phóng to ảnh phòng" }));
    expect(screen.queryByText("Đổi góc")).toBeNull();
    expect(screen.queryByAltText("Bếp và lối vào")).toBeNull();
    fireEvent.click(screen.getByText("Đóng ảnh"));
    fireEvent.click(screen.getByText("Sao chép số"));
    expect(screen.queryByTestId("conversation-history")).toBeNull();
    fireEvent.click(screen.getByTestId("phone-home-indicator"), { detail: 0 });
    fireEvent.click(screen.getByRole("button", { name: "Messages" }));
    expect(screen.queryByTestId("device-row-maskbook.renter")).toBeNull();
    fireEvent.click(screen.getByText("Tin nhắn mới"));
    fireEvent.change(screen.getByPlaceholderText("Số điện thoại"), { target: { value: "0000" } });
    fireEvent.change(screen.getByLabelText("Nội dung tin nhắn"), { target: { value: "Test" } });
    expect((screen.getByLabelText("Gửi") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByText(/Dán 0000/));
    for (const [index, text] of ["Anh ơi phòng này còn không anh?", "Dạ em ở một mình. Phòng trong hình là 1 triệu luôn hả anh?", "Mai em qua coi phòng được không anh?", "Dạ anh."].entries()) {
      fireEvent.click(screen.getByText(text));
      expect(screen.getByDisplayValue(text)).toBeTruthy();
      expect(inbox.at(-1)?.rentReplies?.length).toBe(index);
      if (!index) fireEvent.change(screen.getByLabelText("Nội dung tin nhắn"), { target: { value: "Anh ơi, còn phòng không?" } });
      fireEvent.click(screen.getByLabelText("Gửi"));
      expect(screen.queryByTestId("chat-opening")).toBeNull();
      if (!index) {
        expect(screen.queryByText("Còn em nha. Em tính ở mấy người?")).toBeNull();
        fireEvent.click(screen.getByTestId("phone-close"));
        act(() => vi.advanceTimersByTime(1700));
        expect(inbox.at(-1)?.rentSms?.unread).toBe(0);
        fireEvent.click(screen.getByText("Raise phone"));
        fireEvent.click(screen.getByTestId("phone-notification-device:messages:maskbook.renter"));
        expect(screen.getByText("Anh ơi, còn phòng không?")).toBeTruthy();
        expect(screen.getByText("Còn em nha. Em tính ở mấy người?")).toBeTruthy();
        expect(inbox.at(-1)?.rentSms?.unread).toBeUndefined();
      }
      act(() => vi.advanceTimersByTime(2500));
      expect(screen.queryByRole("img") !== null).toBe(index >= 1);
      if (index === 1) {
        fireEvent.click(screen.getByRole("button", { name: "Phóng to ảnh phòng" }));
        fireEvent.click(screen.getByText("Đổi góc"));
        expect(screen.getByAltText("Góc giường và cửa sổ")).toBeTruthy();
        fireEvent.click(screen.getByText("Đóng ảnh"));
      }
    }
    expect(screen.getByText(/Chợ Bình Tây · Thứ Năm/)).toBeTruthy();
    expect(document.querySelector(".messages-listen")).toBeNull();
  });

  it("requires a listing contact and supports manually typed numbers without an OS clipboard", () => {
    const story = { ...base, rentSms: {} };
    const send = vi.fn();
    render(<PhoneOverlay rental={{ ...props, locale: "en", story, send }} initialRoute="messages"
      records={{ calls: [], summaries: [], voicemail: null, savedContact: null, deviceActions: [] }}
      messages={[]} onInspectEvidence={vi.fn()} onDeviceAction={vi.fn()} onCallSavedContact={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText("New message"));
    expect(screen.queryByText(/Paste/)).toBeNull();
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "0000-160-607" } });
    fireEvent.change(screen.getByLabelText("Message text"), { target: { value: "Is the room still available?" } });
    expect(send).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText("Send"));
    expect(send).toHaveBeenCalledExactlyOnceWith({
      type: "STORY_RENT", step: "sendSms", cursor: 0, recipient: RENTAL_PHONE, text: "Is the room still available?",
    });
    // The host did not accept this action. Keep the draft instead of faking a sent bubble.
    expect(screen.getByDisplayValue("Is the room still available?")).toBeTruthy();
    expect(screen.queryByTestId("conversation-line-maskbook.0.0")).toBeNull();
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

  it("hands off to the existing bank and protects money owed for an unfinished meal", async () => {
    applyLocale("vi");
    const send = vi.fn();
    const story: MainStory = { ...base, phase: "waiting", rentReplies: [1500,1501,1502,1503], deposit: { phase: "choose", requestAt: 2860 } };
    const surface = (reserved: number) => <PhoneOverlay rental={{ ...props, story, send, balance: 2_010_000, reserved }}
      initialRoute="messages" startLocked={false}
      records={{ calls: [], summaries: [], voicemail: null, savedContact: null, deviceActions: [] }}
      messages={[]} onInspectEvidence={vi.fn()} onDeviceAction={vi.fn()} onCallSavedContact={vi.fn()} onClose={vi.fn()} />;
    const { rerender } = render(surface(35_000));
    fireEvent.click(screen.getByRole("button", { name: /người cho thuê/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Mở Ngân hàng để chuyển khoản" }));
    expect(screen.getByRole("alert").textContent).toContain("Không đủ số dư khả dụng");
    expect((screen.getByRole("button", { name: "Xác nhận chuyển tiền" }) as HTMLButtonElement).disabled).toBe(true);
    expect(send).not.toHaveBeenCalled();
    rerender(surface(0));
    expect((screen.getByRole("button", { name: "Xác nhận chuyển tiền" }) as HTMLButtonElement).disabled).toBe(false);
    expect(send).not.toHaveBeenCalled();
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
