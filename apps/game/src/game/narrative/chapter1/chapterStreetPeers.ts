import type { ChapterState, DeviceItemDef } from "../types";
import type { LocalizedPair, StoryNpcDialogueTurn, StoryNpcReplyOption, StoryNpcRuntimeContext } from "./storyCast";
import { MISSION01_LINH_VOICE_IDS } from "./linhVoiceIds";

export const STREET_PEER_ITEM = {
  minh: "street.minh",
  linh: "street.linh",
} as const;

const REPLY_IDS = {
  minh: ["minh_admit", "minh_check_backup", "minh_m02_route", "minh_m02_coba", "minh_focus_tip", "minh_scam_warn", "minh_leave", "minh_leave_return"],
  linh: ["linh_stop", "linh_report", "linh_ask_how", "linh_pushback", "linh_leave"],
} as const;

export type ChapterStreetPeer = keyof typeof STREET_PEER_ITEM;
export const isChapterStreetPeer = (id: string): id is ChapterStreetPeer => id === "minh" || id === "linh";

export interface ChapterStreetPeers {
  minhPhone: boolean;
  minhReminderRead?: boolean;
  clearanceEmailArrived?: boolean;
  minhCallAfterBreach?: boolean;
  linhPhone: "none" | "details" | "declined";
  minhReply: string | null;
  linhReply: string | null;
  minhReplies?: readonly string[];
  linhReplies?: readonly string[];
}

export function chapterStreetPeers(state: ChapterState): ChapterStreetPeers {
  const minh = state.device.items["contact.minh"]?.done;
  const minhItem = state.device.items["contact.minh"];
  const breachMinute = state.device.items["page.fee"]?.doneAt?.["enter-code"] ?? state.world.events["m01.takeover"]?.firedAtMinute;
  const callMinute = minhItem?.doneAt?.call;
  const linh = state.device.items["msg.easy-money"]?.done ?? [];
  const minhReplies = state.device.items[STREET_PEER_ITEM.minh]?.done;
  const linhReplies = state.device.items[STREET_PEER_ITEM.linh]?.done;
  const lastLinhMessageReply = linh.findLast((id) => id === "ask-linh" || id === "decline");
  return {
    // Calls writes this action once the connection opens, not on a pending/missed ring or decline.
    minhPhone: minh?.includes("call") ?? false,
    minhReminderRead: state.device.items["msg.m02-minh-reminder"]?.read ?? false,
    clearanceEmailArrived: Boolean(state.device.items["mail.clearance"]),
    // Old saves have no action timestamps. They never claim that an interview call covered a later breach.
    minhCallAfterBreach: callMinute !== undefined && breachMinute !== undefined && callMinute >= breachMinute,
    // These actions record Alex AND Linh's response. Seeing a one-way message or opening its link is not a conversation.
    linhPhone: lastLinhMessageReply === "ask-linh" ? "details" : lastLinhMessageReply === "decline" ? "declined" : "none",
    minhReply: minhReplies?.at(-1) ?? null,
    linhReply: linhReplies?.at(-1) ?? null,
    minhReplies,
    linhReplies,
  };
}

/** Replay uses existing device actions, but these world interactions never show up in a device app. */
export const CHAPTER_STREET_PEER_ITEMS: DeviceItemDef[] = (["minh", "linh"] as const).map((peer) => ({
  id: STREET_PEER_ITEM[peer],
  app: "contacts",
  devices: [],
  title: peer === "minh" ? "Minh" : "Linh",
  body: "Street conversation",
  actions: REPLY_IDS[peer].map((id) => ({ id, label: id, once: true })),
}));

export function isChapterStreetPeerReply(peer: ChapterStreetPeer, replyId: string): boolean {
  return (REPLY_IDS[peer] as readonly string[]).includes(replyId);
}

const pair = (vi: string, en: string): LocalizedPair => ({ en, vi });

function southernAddress(line: LocalizedPair): LocalizedPair {
  const vi = line.vi.replace(/\bCậu\b/g, "Bạn").replace(/\bcậu\b/g, "bạn");
  return vi === line.vi ? line : { ...line, vi };
}

function localizePeerReply(reply: StoryNpcReplyOption): StoryNpcReplyOption {
  // Never adapt a subtitle away from the line that was recorded for its voice ID.
  const label = reply.labelVoiceId ? reply.label : southernAddress(reply.label);
  const response = reply.voiceId ? reply.response : southernAddress(reply.response);
  return label === reply.label && response === reply.response ? reply : { ...reply, label, response };
}

const minhFollowUps: Record<string, LocalizedPair> = {
  minh_leave: pair("Viết thêm được chút nào chưa Alex? Mệt thì nghỉ một lát rồi quay lại, đừng cố cày.", "Get any more writing done, Alex? If you're tired, take a break before you go back to it."),
  minh_admit: pair("Alex, vụ tài khoản tới đâu rồi? Chưa đổi mật khẩu thì mở thẳng cổng trường nha.", "Alex, any luck securing the account? If you haven't changed the password, go straight to the university portal."),
  minh_check_backup: pair("Bản Chương 3 trên máy mình vẫn còn nguyên. Lỡ có gì thì qua chép lại nha.", "I've still got my copy of Chapter 3. Come grab it if anything happens to yours."),
  minh_m02_route: pair("Đi Chợ Lớn nhớ Buýt 06. Xuống xe rồi kiếm cửa chính văn phòng chợ, đừng rẽ vô hẻm nha.", "Remember Bus 06 to Chợ Lớn. Look for the market office's main entrance, not the alley."),
  minh_m02_coba: pair("Câu hỏi về biên lai giả lần trước đó. Nghe Cô Ba kể bằng lời của cô rồi ghi lại là được.", "That question about fake receipts we talked about. Let Cô Ba explain it in her own words and write it down."),
  minh_focus_tip: pair("Viết được thêm chút nào chưa Alex? Mệt thì nghỉ một lát rồi quay lại, đừng cố cày.", "Get any more writing done, Alex? If you're tired, take a break before you go back to it."),
  minh_scam_warn: pair("Vụ mail hồi nãy, nhớ tự vô cổng UEH để kiểm tra. Cái link trong thư cứ để yên đó.", "About that email: check by going straight to the UEH portal. Leave the link in the message alone."),
};

const MINH_VOICE_ID: Readonly<Record<string, string>> = {
  minh_leave: "m02.minh.thesis.check-in",
  minh_admit: "m02.minh.account.status",
  minh_check_backup: "m02.minh.backup.reminder",
  minh_m02_route: "m02.minh.route.follow-up",
  minh_m02_coba: "m02.minh.receipt.follow-up",
  minh_focus_tip: "m02.minh.thesis.check-in",
  minh_scam_warn: "m02.minh.email.follow-up",
};

const MINH_BACKUP_REPLY: StoryNpcReplyOption = {
  id: "minh_check_backup",
  voiceId: "m02.minh.backup.reminder",
  tone: "inquire",
  label: { en: "Do you still have a copy of Chapter 3?", vi: "Minh còn giữ bản sao Chương 3 không?" },
  response: { en: "I've still got my copy of Chapter 3. Come grab it if anything happens to yours.", vi: "Bản Chương 3 của mình vẫn còn nguyên. Lỡ có gì thì qua chép lại nha." },
  nextMood: "supportive",
};

const MINH_RETURN_REPLY: StoryNpcReplyOption = {
  id: "minh_leave_return",
  voiceId: "m02.minh.conversation.goodbye",
  tone: "leave",
  label: { en: "I should get back to it. See you, Minh.", vi: "Mình quay lại làm tiếp đây. Gặp lại nha Minh." },
  response: { en: "Alright. See you, Alex!", vi: "Ừ, gặp lại nha Alex!" },
  nextMood: "calm",
};

const linhFollowUps: Record<string, LocalizedPair> = {
  linh_stop: pair("Mình không nạp thêm nữa. Mình đang gom lại mấy biên lai.", "I stopped sending money. I'm collecting the receipts now."),
  linh_report: pair("Mình giữ lại tin nhắn với biên lai rồi. Tí mình gọi ngân hàng hỏi cách xử lý.", "I kept the chat and the receipts. I'm going to call the bank and ask what I can do."),
  linh_ask_how: pair("Vụ 300 nghìn mình kể, mình bấm rút mà nó vẫn báo đang xét duyệt á Alex.", "That 300,000 I told you about? I tried to withdraw it and the app still says it's under review."),
  linh_pushback: pair("Mình nghĩ lại lời bạn nói rồi. Chưa rút được tiền mà họ cứ đòi ứng thêm, kỳ thiệt.", "I thought about what you said. I can't even withdraw, and they still want me to send more. That is weird."),
  linh_leave: pair("Ê Alex, bạn đang lo khóa luận mà ha. Mình không rủ vụ việc làm thêm nữa đâu.", "Hey Alex, you're busy with the thesis. I won't pitch you that side gig again."),
};

/**
 * Chapter play supplies device/save context. The standalone street preview has none and keeps
 * its original turns and recordings.
 */
export function contextualizeChapterStreetPeer(
  turn: StoryNpcDialogueTurn,
  ctx: StoryNpcRuntimeContext,
  interviewReplies?: StoryNpcDialogueTurn["replies"],
): StoryNpcDialogueTurn {
  const peers = ctx.chapterStreetPeers;
  if (!peers || !isChapterStreetPeer(turn.npcId)) return turn;
  if (turn.npcId === "minh") {
    const prior = peers.minhReply;
    const urgent = Boolean(ctx.flags.accountCompromised && (ctx.flags.loginCredentialsExposed || ctx.flags.verificationCodeExposed));
    const upcoming = !ctx.flags.interviewCompleted && !ctx.flags.interviewCanceled && !ctx.flags.interviewMissed && !ctx.flags.interviewRescheduled;
    const bookingKnown = peers.minhPhone || peers.minhReminderRead;
    const repeated = Boolean(peers.minhReplies?.length);
    const completedOpening = pair("Nghe nói phỏng vấn xong rồi hả Alex? Nhớ lưu lại lời Cô Ba để chốt Mục 3.3 nha.", "I heard the interview's done, Alex. Save what Cô Ba said for Section 3.3.");
    const recoveryOpening = pair("Ê Alex, bữa hẹn với Cô Ba sao rồi? Bạn xoay được giờ khác chưa?", "Hey Alex, what happened with Cô Ba? Did you find another time?");
    const interviewOpening = pair("Ê Alex! Tụi mình có hẹn Cô Ba lúc 11 giờ rưỡi ở Chợ Lớn. Mục 3.3 còn thiếu ý kiến của cô đó.", "Hey Alex! We're due to see Cô Ba at 11:30 in Chợ Lớn. Section 3.3 still needs her input.");
    const postCallOpening = pair("Alex, vụ Cô Ba mình nói qua điện thoại đó. Bạn muốn hỏi đường hay soạn câu hỏi trước?", "Hey Alex, we'll go back like we discussed on the phone. Need directions or want to go over what to ask her?");
    const securityAfterCallOpening = pair("Alex, lúc gọi mình chưa kịp nói. Có thiết bị mới đăng nhập cổng trường. Bạn đổi mật khẩu chưa?", "Alex, I didn't get to say this on the phone. A new device logged into the portal. Have you changed your password yet?");
    const casualOpening = pair("Ê Alex, gặp ngoài đây luôn ha. Vụ khóa luận tới đâu rồi?", "Hey Alex, fancy seeing you out here. How's the thesis going?");
    const thesisOpening = pair("Viết thêm được chút nào chưa Alex? Mệt thì nghỉ một lát rồi quay lại, đừng cố cày.", "Get any more writing done, Alex? If you're tired, take a break before you go back to it.");

    // Account state and completed/missed appointment outcomes outrank old interview reminders.
    const priorInterview = prior === "minh_m02_route" || prior === "minh_m02_coba";
    let opening: LocalizedPair;
    let openingVoiceId: string;
    if (urgent && peers.minhCallAfterBreach) {
      opening = securityAfterCallOpening;
      openingVoiceId = "m02.minh.account.after-call";
    } else if (urgent) {
      opening = turn.lines[0];
      openingVoiceId = "m02.minh.account.breach";
    } else if (ctx.flags.interviewCompleted) {
      opening = completedOpening;
      openingVoiceId = "m02.minh.interview.completed";
    } else if (ctx.flags.interviewMissed || ctx.flags.interviewRescheduled) {
      opening = recoveryOpening;
      openingVoiceId = "m02.minh.interview.recovery";
    } else if (ctx.flags.accountEverCompromised && !prior) {
      opening = minhFollowUps.minh_admit;
      openingVoiceId = "m02.minh.account.status";
    } else if (prior && (!urgent || prior === "minh_admit" || prior === "minh_check_backup") && (!priorInterview || upcoming)) {
      opening = minhFollowUps[prior] ?? thesisOpening;
      openingVoiceId = MINH_VOICE_ID[prior] ?? "m02.minh.thesis.check-in";
    } else if (peers.minhPhone) {
      opening = postCallOpening;
      openingVoiceId = "m02.minh.after-call";
    } else if (bookingKnown && upcoming) {
      opening = interviewOpening;
      openingVoiceId = "m02.minh.interview.reminder";
    } else if (repeated) {
      opening = thesisOpening;
      openingVoiceId = "m02.minh.thesis.check-in";
    } else {
      opening = casualOpening;
      openingVoiceId = "m02.minh.street.casual";
    }

    const replies = upcoming && !urgent && interviewReplies
      ? [...interviewReplies.filter((reply) => reply.tone !== "leave"),
        ...turn.replies.filter((reply) => reply.id === "minh_scam_warn" || reply.id === "minh_focus_tip" || reply.id === "minh_leave")]
      : turn.replies.filter((reply) => upcoming || (reply.id !== "minh_m02_route" && reply.id !== "minh_m02_coba"));
    const contextualReplies = replies
      .filter((reply) => reply.id !== "minh_scam_warn" || peers.clearanceEmailArrived)
      .filter((reply) => !["minh_m02_route", "minh_m02_coba"].includes(reply.id) || bookingKnown)
      .filter((reply) => reply.id !== "minh_check_backup" || urgent || peers.clearanceEmailArrived);
    if (!urgent && peers.clearanceEmailArrived && !contextualReplies.some((reply) => reply.id === "minh_check_backup")) {
      contextualReplies.push(MINH_BACKUP_REPLY);
    }
    if (!urgent && repeated) contextualReplies.push(MINH_RETURN_REPLY);
    return {
      ...turn,
      ambientVoiceId: urgent ? undefined : repeated ? "m02.minh.proximity.repeat" : "m02.minh.proximity.first",
      ambientBark: urgent ? turn.ambientBark : repeated
        ? pair("Ê Alex, quay lại rồi ha. Bạn cần mình coi giúp chỗ nào không?", "Hey Alex, you're back. Anything you want me to take a look at?")
        : pair("Alex, bên bàn cà phê này nè!", "Alex, over here by the café."),
      openingVoiceId,
      lines: [opening],
      replies: contextualReplies.filter((reply) => !(peers.minhReplies?.includes(reply.id) ?? (reply.id === prior))).map((reply) => {
        if (ctx.elapsedMinutes < 7 * 60) return reply; // Tuesday; original lines say “tomorrow.”
        if (reply.id === "minh_m02_route") return {
          ...reply, label: pair("Đi Chợ Lớn bằng gì tiện nhất?", "Best way down to District 5?"), labelVoiceId: undefined,
        };
        if (reply.id === "minh_leave" && reply.voiceId) return {
          ...reply, label: pair("Mình đi trước nha Minh.", "I should get going, Minh."),
          response: pair("Ừ, gặp lại nhé Alex!", "Alright! See you, Alex!"), labelVoiceId: undefined, voiceId: undefined,
        };
        return reply;
      }).map(localizePeerReply),
    };
  }

  const prior = peers.linhReply;
  const deposited = Boolean(ctx.flags.easyMoneyDeposited);
  const followUp = prior && (!deposited || prior === "linh_stop" || prior === "linh_report")
    ? linhFollowUps[prior] : undefined;
  const followUpVoiceId = followUp
    ? prior === "linh_stop" ? MISSION01_LINH_VOICE_IDS.followUpStop
      : prior === "linh_report" ? MISSION01_LINH_VOICE_IDS.followUpReport
        : prior === "linh_ask_how" ? MISSION01_LINH_VOICE_IDS.followUpAskHow
          : prior === "linh_pushback" ? MISSION01_LINH_VOICE_IDS.followUpPushback
            : prior === "linh_leave" ? MISSION01_LINH_VOICE_IDS.followUpLeave : undefined
    : undefined;
  const opening = followUp ?? (
    deposited ? peers.linhPhone !== "none"
      ? pair("Alex, vụ việc làm mình nhắn đó... giờ bên đó đòi mình nạp thêm để mở khóa đơn VIP, mà admin im luôn.", "Alex, about that job we messaged about… now they want another deposit to unlock VIP tasks, and the admin has gone silent.")
      : turn.lines[0]
    : peers.linhPhone === "details"
      ? pair("Ê Alex, vụ mình nhắn bạn đó: tiền vẫn nằm trong app. Mình ứng 300 nghìn rồi mà nó vẫn chưa cho rút.", "Hey Alex, about our chat: the money's still in the app. I put in 300,000 and it still won't let me withdraw.")
      : peers.linhPhone === "declined"
        ? pair("Ê Alex! Bạn nói bận làm khóa luận nên mình không nhắc kèo nữa. Mà cái app giờ vẫn chưa cho mình rút tiền á.", "Hey Alex! You said you were busy with the thesis, so I haven't brought up the gig again. The app still won't let me withdraw, though.")
        : pair("Ê Alex, mình có thử cái app đánh giá sản phẩm. Đơn đầu hiện thưởng 50 nghìn; mình đang coi có rút được tiền thiệt không.", "Hey Alex, I tried an app that pays for product reviews. The first task showed a 50,000 reward; I'm trying to see if I can actually withdraw it."));
  const replies = turn.replies.map((reply) => {
    if (deposited && reply.id === "linh_leave") return {
      ...reply,
      id: "linh_report",
      voiceId: MISSION01_LINH_VOICE_IDS.thanksReport,
    };
    if (deposited && reply.id === "linh_stop") return { ...reply, voiceId: MISSION01_LINH_VOICE_IDS.regret };
    if (!deposited && reply.id === "linh_pushback") return {
      ...reply,
      response: peers.linhPhone === "details"
        ? pair("Ừ, thấy thưởng 50 nghìn trong app mình tưởng ổn. Tiền ứng vẫn bị treo, chắc mình không nạp thêm nữa.", "Yeah, I saw the 50,000 reward in the app and thought it was fine. My deposit is still stuck. I shouldn't send any more.")
        : pair("Bạn nói nghe cũng có lý. App hiện thưởng 50 nghìn chứ mình đâu biết tiền có về ngân hàng thiệt không.", "You've got a point. The app showed a 50,000 reward, but I don't know if it will actually reach my bank."),
      nextMood: "guarded" as const,
      voiceId: peers.linhPhone === "details"
        ? MISSION01_LINH_VOICE_IDS.depositHesitation
        : MISSION01_LINH_VOICE_IDS.pushback,
    };
    if (peers.linhPhone === "details" && !deposited && reply.id === "linh_ask_how") return {
      ...reply,
      label: pair("Sau khi ứng tiền, họ cho rút được đồng nào chưa?", "Did you manage to withdraw anything after paying?"),
      response: pair("Chưa được đồng nào. Họ bảo đợi duyệt, rồi nhắn mình làm thêm đơn mới. Mình chưa nạp thêm.", "Not a thing. They said to wait for approval, then told me to do another task. I haven't sent more."),
      voiceId: MISSION01_LINH_VOICE_IDS.noWithdrawal,
    };
    if (!deposited && reply.id === "linh_ask_how") return { ...reply, voiceId: MISSION01_LINH_VOICE_IDS.askHow };
    if (!deposited && reply.id === "linh_leave") return { ...reply, voiceId: MISSION01_LINH_VOICE_IDS.leave };
    return reply;
  });
  const openingVoiceId = followUpVoiceId ?? (
    deposited ? peers.linhPhone !== "none"
      ? MISSION01_LINH_VOICE_IDS.depositPressureFollowUp
      : MISSION01_LINH_VOICE_IDS.depositPressure
      : peers.linhPhone === "details"
        ? MISSION01_LINH_VOICE_IDS.phoneDetails
        : peers.linhPhone === "declined"
          ? MISSION01_LINH_VOICE_IDS.phoneDeclined
          : MISSION01_LINH_VOICE_IDS.opening
  );
  return {
    ...turn,
    ambientBark: peers.linhPhone === "declined" || prior === "linh_leave"
      ? pair("Ê Alex, đi đâu đó?", "Hey Alex, where are you headed?")
      : pair("Ê Alex! Cho mình nói chút được không?", "Hey Alex! Got a second?"),
    ambientVoiceId: peers.linhPhone === "declined" || prior === "linh_leave"
      ? MISSION01_LINH_VOICE_IDS.leavingBark
      : MISSION01_LINH_VOICE_IDS.openingBark,
    openingVoiceId,
    lines: [southernAddress(opening ?? turn.ambientBark)],
    replies: replies.filter((reply) => !(peers.linhReplies?.includes(reply.id) ?? (reply.id === prior))).map(localizePeerReply),
  };
}
