import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeLabSession } from "../../../dev/chapterLabSessions";
import { LAST_SUBMISSION_SCENARIO as scenario } from "../../../game/narrative/chapter1/lastSubmission";
import {
  DEPOSIT_WAIT, LAST_CALL_MINUTE, RENT_DEPOSIT, depositDue, depositExpired, depositSequences, type DepositAction,
} from "../../../game/narrative/chapter1/rentalDeposit";
import { RENT_MEETING_MINUTE } from "../../../game/narrative/chapter1/rentalMeeting";
import { selectDeviceView } from "../../../game/narrative/device";
import { chapterReducer } from "../../../game/narrative/reducer";
import type { CoreAction } from "../../../game/narrative/types";
import { elapsedMinutes } from "../../../game/narrative/world";
import { encodeProgress, restoreProgress } from "../../../game/saves/chapterProgress";
import { RentalThread, rentalChat } from "./RentalSearch";
import { DEFAULT_SETTINGS } from "../../../app/settingsStorage";
import type { ChapterStore } from "../../../game/narrative/store";
import { RoomChapterLayer, type RoomChapterLayerProps } from "./RoomChapterLayer";
import { RoomStoryBridge } from "./roomStoryBridge";
import { fakeCommands, nullSaveSource } from "./testHarness";
import { PhoneOverlay } from "../phone/PhoneOverlay";
import { applyLocale } from "../../../i18n";

const noOp = () => undefined;
const records = { calls: [], voicemail: null, summaries: [], savedContact: null, deviceActions: [] };
const openRentalThread = () => fireEvent.click(screen.getByRole("button", { name: /người cho thuê/i }));
const openBankFromMessage = async () => fireEvent.click(await screen.findByRole("button", { name: "Mở Ngân hàng để chuyển khoản" }));
const beginOtp = () => fireEvent.click(screen.getByRole("button", { name: "Xác nhận chuyển tiền" }));
const fillOtp = () => fireEvent.click(screen.getByRole("button", { name: /Tự động điền/ }));

vi.mock("../../../game/narrative/activeScenario", async (original) => original());
vi.mock("../../../i18n/narrative/lastSubmission.vi", async (original) => original());

function visit() {
  const session = makeLabSession({ scene: "07", meal: "empty", dish: "braised", light: "authored", paidDeposit: false });
  let state = session.restored!.state;
  const balance = state.resources.cash;
  const step = (action: CoreAction) => {
    const result = chapterReducer(state, action, scenario);
    if (!result.accepted) throw Error(result.reason);
    state = result.state;
  };
  const send = (name: DepositAction["step"], line?: string) => step({ type: "STORY_DEPOSIT", step: name, line });
  const hear = (seq: keyof typeof depositSequences) => depositSequences[seq].forEach(line => send("heard", line));
  const now = () => elapsedMinutes(state, scenario);
  const until = (minute: number) => {
    while (now() < minute) step({ type: "ADVANCE_TIME", minutes: Math.min(minute - now(), 120) });
  };
  const restore = () => {
    const save = encodeProgress(state, session.restored!.pose, "start");
    const result = restoreProgress(JSON.parse(JSON.stringify(save)), scenario);
    if (!result.ok) throw Error(result.reason);
    expect(result.state.story).toEqual(state.story);
    expect(result.state.device.ledger).toEqual(state.device.ledger);
    expect(result.state.resources.cash).toBe(state.resources.cash);
    state = result.state;
  };
  const props = (locale: "en" | "vi" = "vi") => ({
    story: state.story!, minute: now(), locale, balance: state.resources.cash, reserved: 0, sound: false,
    paused: false, atGate: true, send: (action: CoreAction) => {
      if (action.type === "STORY_DEPOSIT" && action.step !== "dial" && depositExpired(state.story?.deposit, now())) return undefined;
      step(action);
      return state.story;
    },
  });
  const display = (locale: "en" | "vi" = "vi") => <RentalThread {...props(locale)} phone back={noOp} />;
  const phone = () => <PhoneOverlay rental={props()} initialRoute="messages" startLocked={false}
    records={records} messages={[]} onInspectEvidence={noOp} onDeviceAction={noOp} onCallSavedContact={noOp} onClose={noOp} />;
  const bank = () => selectDeviceView(state, scenario, "phone").bank;
  return { send, hear, now, until, restore, display, phone, bank, balance, story: () => state.story!,
    session: () => ({ ...session, restored: { state, pose: session.restored!.pose } }) };
}

describe("S07: Messages and the fictional bank share a replayable decision", () => {
  it("rejects a stale confirmation and ring callback before the 20:00 render commits", () => {
    const v = visit();
    v.hear("request");
    v.until(LAST_CALL_MINUTE - 1);
    let store!: ChapterStore;
    let context!: Parameters<NonNullable<RoomChapterLayerProps["onStoryContext"]>>[0];
    const bridge = new RoomStoryBridge();
    bridge.commands = fakeCommands();
    render(<RoomChapterLayer session={v.session()} clockPaused bridge={bridge} settings={DEFAULT_SETTINGS}
      saveSource={nullSaveSource} onStoreReady={s => { store = s; }} onStoryContext={s => { context = s; }} />);
    const previous = context.dispatchStory!;
    act(() => {
      expect(store.dispatch({ type: "ADVANCE_TIME", minutes: 1 }).accepted).toBe(true);
      for (const step of ["pay", "later", "defer"] as const) expect(previous({ type: "STORY_DEPOSIT", step })).toBeUndefined();
      expect(previous({ type: "STORY_DEPOSIT", step: "dial" })?.deposit?.sequence).toBe("late");
    });
    expect(store.getState().device.ledger).toHaveLength(0);
    expect(store.getState().resources.cash).toBe(v.balance);
  });

  it.each(["choose", "deferred", "linger"])("expires the open payment review at 20:00 from %s", async stage => {
    applyLocale("vi");
    const v = visit();
    v.hear("request");
    if (stage !== "choose") v.send("defer");
    if (stage === "linger") {
      v.until(v.now() + DEPOSIT_WAIT);
      v.send("answer");
      v.hear("remind");
    }
    v.until(LAST_CALL_MINUTE - 1);
    const { rerender } = render(v.phone());
    openRentalThread();
    await openBankFromMessage();
    beginOtp(); fillOtp();
    const verify = () => screen.getByRole("button", { name: "Xác thực chuyển tiền" });
    v.until(LAST_CALL_MINUTE);
    v.restore(); rerender(v.phone());
    expect(depositDue(v.story(), v.now())).toBe(false);
    expect((verify() as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("alert").textContent).toContain("không còn hiệu lực");
    fireEvent.click(verify());
    expect(v.bank().ledger).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Hủy chuyển khoản" }));
    fireEvent.click(screen.getByText("20:00 · Gọi lại"));
    expect(v.story().deposit?.sequence).toBe("late");
    v.hear("late");
    rerender(v.phone());
    fireEvent.click(screen.getByRole("button", { name: "Anh ơi, em vẫn đang đợi nè. Anh tới chưa anh?" }));
    expect(v.story().deposit?.phase).toBe("checkMessage");
    fireEvent.click(screen.getByRole("button", { name: "Gửi", exact: true }));
    v.restore();
    rerender(v.phone());
    await waitFor(() => expect(screen.getByText("Anh ơi, em vẫn đang đợi nè. Anh tới chưa anh?")).toBeTruthy());
    expect(screen.getByText("Không gửi được")).toBeTruthy();
    fireEvent.click(screen.getByText("Thử gọi lại"));
    rerender(v.phone());
    expect(screen.getByText("Không thể kết nối")).toBeTruthy();
    v.hear("final");
    v.restore();
    rerender(v.phone());
    await waitFor(() => expect(screen.getByText("Không gửi được")).toBeTruthy());
    expect(v.bank().balance).toBe(v.balance);
    expect(v.bank().ledger).toHaveLength(0);
  });

  it("keeps a missed reminder pending for five minutes, but never rings over the final call", () => {
    const v = visit();
    expect(v.now()).toBe(RENT_MEETING_MINUTE + DEPOSIT_WAIT);
    v.hear("request");
    v.send("defer");
    v.until(v.now() + DEPOSIT_WAIT - 1);
    expect(depositDue(v.story(), v.now())).toBe(false);
    v.until(v.now() + 1);
    expect(depositDue(v.story(), v.now())).toBe(true);
    v.send("later");
    v.restore();
    expect(depositDue(v.story(), v.now() + 4)).toBe(false);
    expect(depositDue(v.story(), v.now() + 5)).toBe(true);
    expect(depositDue(v.story(), LAST_CALL_MINUTE)).toBe(false);
    expect(v.bank().balance).toBe(v.balance);
  });

  it.each([0, 1])("round-trips already recorded late transfers without invalidating older v3 saves (%i)", delayed => {
    const v = visit();
    v.hear("request");
    if (delayed) v.send("defer");
    v.until(LAST_CALL_MINUTE);
    expect(depositExpired(v.story().deposit, v.now())).toBe(true);
    // Replay a log recorded before the phone deadline was enforced.
    v.send("pay");
    v.restore();
    expect(v.bank().balance).toBe(v.balance - RENT_DEPOSIT);
    expect(v.bank().ledger).toHaveLength(1);
    expect(depositExpired(v.story().deposit, v.now())).toBe(false);
    expect(v.story().deposit?.phase).toBe("receipt");
  });

  it("uses the shared bank after an explicit message tap and debits just once at final OTP", async () => {
    applyLocale("vi");
    const v = visit();
    v.hear("request");
    const { rerender, unmount } = render(v.phone());
    openRentalThread();
    await openBankFromMessage();
    expect(screen.getByText("SIM-0421")).toBeTruthy();
    expect(screen.queryByText("LE QUOC KHANH")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Hủy chuyển khoản" }));
    rerender(v.phone());
    expect(v.story().deposit?.phase).toBe("deferred");
    expect(v.bank().balance).toBe(v.balance);
    expect(v.bank().ledger).toHaveLength(0);
    await openBankFromMessage();
    beginOtp();
    expect(v.bank().ledger).toHaveLength(0);
    fillOtp();
    const verify = screen.getByRole("button", { name: "Xác thực chuyển tiền" });
    fireEvent.click(verify);
    fireEvent.click(verify);
    expect(v.bank().ledger).toHaveLength(1);
    expect(v.bank().balance).toBe(v.balance - RENT_DEPOSIT);
    v.restore(); v.until(LAST_CALL_MINUTE);
    rerender(v.phone());
    expect(screen.getByText("Chuyển tiền thành công")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Về Tin nhắn" }));
    fireEvent.click(screen.getByText("Soạn xác nhận"));
    expect(v.story().deposit?.phase).toBe("receipt");
    const draft = "Em đã chuyển khoản rồi, anh kiểm tra giúp em.";
    fireEvent.change(screen.getByRole("textbox", { name: "Nội dung tin nhắn" }), { target: { value: draft } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi", exact: true }));
    expect(v.story().deposit?.messageText).toBe(draft);
    rerender(v.phone());
    expect(screen.queryByText("Không gửi được")).toBeNull();
    fireEvent.click(screen.getByText("Gọi lại"));
    rerender(v.phone());
    expect(screen.getByText("Không thể kết nối")).toBeTruthy();
    expect(screen.queryByText(/Đang gọi/)).toBeNull();
    v.hear("paid");
    v.restore();
    unmount();
    render(v.display());
    const confirmation = screen.getByTestId("conversation-line-maskbook.confirm");
    expect(within(confirmation).getByText("Không gửi được")).toBeTruthy();
    expect(within(confirmation).getByText(draft)).toBeTruthy();
    expect(rentalChat(v.story(), "vi")).toMatchObject({ read: true, tracksUnread: true });
    fireEvent.click(screen.getByText("Thử liên lạc lại"));
    expect(screen.getByText("Không gửi được tin nhắn.")).toBeTruthy();
    expect(v.bank().balance).toBe(v.balance - RENT_DEPOSIT);
    expect(v.bank().ledger).toHaveLength(1);
    expect(v.bank().ledger[0]).toMatchObject({ label: "Room deposit · Cho Lon", amount: -RENT_DEPOSIT });
  });
});
