import { describe, expect, it, vi } from "vitest";
import { Group, PerspectiveCamera } from "three";
import { RoomStoryBridge } from "../features/chapter1/room/roomStoryBridge";
import { cueDeadlineDesk, referralDraft } from "../features/chapter1/room/deadlineReply";
import { DeadlineDesk, type DeadlineDraft } from "../features/roomv2/game/deadlineDesk";
import type { Apartment } from "../features/roomv2/game/apartment";
import { LAST_SUBMISSION_SCENARIO as scenario } from "../game/narrative/chapter1/lastSubmission";
import { chapterReducer } from "../game/narrative/reducer";
import { selectDeviceView } from "../game/narrative/device";
import { encodeProgress, restoreProgress } from "../game/saves/chapterProgress";
import { makeLabSession } from "./chapterLabSessions";

vi.mock("../game/narrative/activeScenario", async original => original());
vi.mock("../i18n/narrative/lastSubmission.vi", async original => original());

const session = (paidDeposit: boolean) => makeLabSession({ scene:"11", light:"authored", meal:"empty", dish:"pork", paidDeposit });
const message = "msg.m03-tuan-referral";
const draft: DeadlineDraft = { label:"Draft", heading:"3.3", paragraph:"Findings", due:"Friday", reducedMotion:false };

describe("V6 11 · return to the unfinished thesis", () => {
  it.each([true, false])("completes the referral exactly once with no free work, money, housing or time (paid: %s)", paid => {
    const atDesk = session(paid).restored!.state;
    const before = chapterReducer(atDesk, { type: "OPEN_DEVICE_ITEM", itemId: message }, scenario).state;
    const reply = { type:"USE_DEVICE_ITEM", itemId: message, actionId:"thank" } as const;
    const result = chapterReducer(before, reply, scenario);
    const after = result.state;
    const findings = selectDeviceView(before, scenario, "laptop").apps.files.find(item => item.id === "file.m03-findings");
    expect(result.accepted).toBe(true);
    expect(referralDraft(before, before, "vi", findings, false)).toBeUndefined();
    expect(referralDraft(before, after, "en", findings, true)).toMatchObject({
      reducedMotion:true, heading:findings!.title, paragraph:findings!.body, due:"Submit the thesis before Friday, 5 PM",
    });
    expect(after.resources).toEqual(before.resources);
    expect(after.device.ledger).toEqual(before.device.ledger);
    expect(after.device.submission).toBe("not-submitted");
    expect(after.persistent.safeHousing).toBe(false);
    expect(after.world.missions["m03.a-place-to-call-home"].status).toBe("completed");
    const loaded = restoreProgress(JSON.parse(JSON.stringify(encodeProgress(after, null, "start"))), scenario);
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.state.device.ledger).toEqual(before.device.ledger);
    expect(loaded.state.resources).toEqual(after.resources);
    const repeated = chapterReducer(loaded.state, reply, scenario);
    expect(repeated.accepted).toBe(false);
    expect(referralDraft(loaded.state, repeated.state, "vi", findings, false)).toBeUndefined();
  });

  it.each([true, false])("holds the outgoing message, releases control on interruption (skip: %s)", async skip => {
    const bridge = new RoomStoryBridge();
    const stop = vi.fn();
    const play = vi.fn(() => stop);
    bridge.commands = {
      setPhoneMode:vi.fn(), ring:vi.fn(), setLaptopFrame:vi.fn(), setMood:vi.fn(), closeInspect:vi.fn(),
      chime:vi.fn(), setCursorMode:vi.fn(), setPhoneCarried:vi.fn(), playDeadlineDesk:play,
    };
    const putDown = vi.fn();
    const cancel = cueDeadlineDesk(bridge.commands, draft, () => true, putDown);
    await new Promise(resolve => window.setTimeout(resolve, 500));
    expect(play).not.toHaveBeenCalled();
    if (skip) window.dispatchEvent(new KeyboardEvent("keydown", { key:"p", code:"KeyP" }));
    await new Promise(resolve => window.setTimeout(resolve, 1300));
    expect(play).toHaveBeenCalledTimes(skip ? 0 : 1);
    expect(putDown).toHaveBeenCalledTimes(skip ? 0 : 1);
    window.dispatchEvent(new Event("pointerdown"));
    expect(stop).toHaveBeenCalledTimes(skip ? 0 : 1);
    cancel();
    expect(stop).toHaveBeenCalledTimes(skip ? 0 : 1);
  });

  it.each([true, false])("settles the phone on the wood; holds the camera still for reduced motion: %s", reducedMotion => {
    const laptop = new Group(), phone = new Group();
    laptop.position.set(-1.62,.74,-1.70); laptop.rotation.y=.06;
    phone.visible=false; phone.position.set(.93,.55,-1.78); phone.rotation.y=.22;
    const start = phone.position.clone();
    const camera = new PerspectiveCamera(68,16/9,.03,700);
    const shot = new DeadlineDesk({laptop,phone} as Apartment, { ...draft, reducedMotion });
    shot.advance(.1,camera);
    const initial = camera.position.clone();
    let keys = 0;
    for (let i=0; i<96; ++i) {
      const kind = shot.advance(.05,camera);
      if (kind === "key" || kind === "space") keys++;
      if (reducedMotion) expect(camera.position.equals(initial)).toBe(true);
    }
    expect(keys).toBe(12);
    expect(phone.position.y).toBeCloseTo(.7445,4);
    expect(phone.visible).toBe(true);
    expect(camera.position.distanceTo(initial)).toBeGreaterThanOrEqual(reducedMotion ? 0 : .17);
    expect(shot.advance(.1,camera)).toBe("end");
    shot.dispose();
    expect(phone.position.equals(start)).toBe(true);
    expect(phone.visible).toBe(false);
    expect(phone.rotation.y).toBe(.22);
  });
});
