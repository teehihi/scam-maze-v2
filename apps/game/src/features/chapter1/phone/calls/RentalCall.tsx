import { chapter1Names } from "../../../../game/narrative/chapter1/characterNames";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PhoneCallScreen } from "../../call/PhoneCallScreen";
import { NarrativeSubtitle } from "../../../../components/ui/NarrativeSubtitle";
import { useReducedMotion } from "../../../../components/ui/useReducedMotion";
import { mission03V6Lines } from "../../../../game/narrative/chapter1/mission03V6Lines";
import { depositLine, depositSequences } from "../../../../game/narrative/chapter1/rentalDeposit";
import { meetingCall, RENTAL_PHONE } from "../../../../game/narrative/chapter1/rentalMeeting";
import { setLineVoiceGain } from "../../device/lineVoice";
import { useLineVoiceKey } from "../../device/useLineVoice";
import type { RentalProps } from "../../room/RentalSearch";
import { streetBeat } from "../../room/streetBeat";
import { useV6Line } from "../../room/useV6Line";
import { mission03VoiceSeconds } from "../../voice/mission02Voice";
import { useVoiceProgressiveSubtitle } from "../../voice/useVoiceProgressiveSubtitle";
import { useCallDuration } from "../../voice/useCallDuration";
import { rentalTone } from "./rentalTone";
import "./contactCall.css";

type Props = RentalProps & {
  onCallActiveChange?: (active: boolean) => void;
  replyHost?: HTMLDivElement | null;
};

type Stage = "dialing" | "ringing" | "connecting" | "connected" | "failed" | "ended";
const transition = { dialing: 410, ringing: 1300, connecting: 420, ended: 690 };
const labels = {
  vi: { dialing: "Đang gọi…", ringing: "Đang đổ chuông…", connecting: "Đang kết nối…", failed: "Không thể kết nối", ended: "Cuộc gọi kết thúc" },
  en: { dialing: "Calling…", ringing: "Ringing…", connecting: "Connecting…", failed: "Unable to connect", ended: "Call ended" },
};

/** S05 and S07 share Alex's existing Calls glass, cinematic subtitle slot and foreground voice.
 * Only a live, connected call (or an authored failure reaction) can advance an actual line. */
export function RentalCall({ story, send, locale, sound, gain = 1, paused, onCallActiveChange, replyHost }: Props) {
  const vi = locale === "vi";
  const d = story.deposit;
  const cursor = story.rentCallIndex ?? 0;
  const depositId = depositLine(d);
  const cue = depositId ?? meetingCall[cursor];
  const last = d?.sequence ? depositSequences[d.sequence].at(-1) === cue : cue === meetingCall.at(-1);
  const failed = d?.sequence === "paid" || d?.sequence === "final" || d?.sequence === "late";
  const [stage, setStage] = useState<Stage>(() => {
    if (failed) return "failed";
    const status = story.rentalCalls?.[0]?.status;
    return status === "dialing" || status === "connecting" ? status : "connected";
  });
  const [speaker, setSpeaker] = useState(false);
  const [muted, setMuted] = useState(false);
  const duration = useCallDuration(stage === "connected", paused);
  const active = stage === "connected" || stage === "failed";
  const id = active ? cue : undefined;
  const alex = cue.includes(".alex.");
  const label = chapter1Names.renter[locale];
  const name = alex ? "Alex" : cue.includes(".operator.") ? (vi ? "Tổng đài" : "Operator") : label;
  const heard = () => send(depositId
    ? { type: "STORY_DEPOSIT", step: "heard", line: depositId }
    : { type: "STORY_RENT", step: "heard", cursor });
  const level = sound ? gain : 0;
  const fallback = useV6Line(id, locale, level, paused, () => {
    if (!last || failed) heard();
    else setStage("ended");
  });
  const reducedMotion = useReducedMotion();
  const progressive = !!id && id.startsWith("m03.s05.alex.") && locale === "en" && level > 0 && !reducedMotion;
  const subtitle = id ? mission03V6Lines[id][locale] : "";
  const reveal = useVoiceProgressiveSubtitle(subtitle, id ? `v6:${id}` : "",
    progressive ? mission03VoiceSeconds(id, "en") : null, progressive, fallback);
  // Speaker/mic controls are simulated output levels. They neither restart nor skip a cue.
  const playing = useLineVoiceKey();
  useLayoutEffect(() => {
    if (id && playing === "v6:" + id) {
      setLineVoiceGain(playing, level * (alex ? (muted ? 0 : 1) : speaker ? 1 : .73));
    }
  }, [id, playing, level, alex, muted, speaker]);
  useLayoutEffect(() => {
    onCallActiveChange?.(true);
    return () => onCallActiveChange?.(false);
  }, [onCallActiveChange]);

  const beat = useRef<ReturnType<typeof streetBeat> | undefined>(undefined);
  const advance = useRef(() => {});
  advance.current = () => {
    if (stage === "dialing") setStage("ringing");
    else if (stage === "ringing") setStage("connecting");
    else if (stage === "connecting") {
      if (send({ type: "STORY_DEPOSIT", step: "connect" })) setStage("connected");
    } else if (stage === "ended") heard();
  };
  useEffect(() => {
    if (stage === "connected" || stage === "failed") return;
    const timer = streetBeat(transition[stage], true, () => advance.current());
    beat.current = timer;
    return () => { timer.dispose(); beat.current = undefined; };
  }, [stage]);
  useEffect(() => { beat.current?.hold(paused); }, [stage, paused]);
  useEffect(() => {
    if (paused) return;
    if (stage === "ringing") return rentalTone("ringback", level);
    if (stage === "ended" || stage === "failed") return rentalTone("end", level);
  }, [stage, paused, level]);

  const caption = id && <NarrativeSubtitle speaker={name} fallback={fallback ? (vi ? "Chỉ phụ đề" : "Subtitles only") : undefined}>
    {progressive && !fallback ? <>
      <span className="sr-only">{subtitle}</span>
      <span aria-hidden="true">{reveal.shown}<span className="invisible">{subtitle.slice(reveal.shown.length)}</span></span>
    </> : subtitle}
  </NarrativeSubtitle>;
  const hangUp = () => {
    if (send({ type: "STORY_DEPOSIT", step: "hangup" })) rentalTone("end", level);
  };
  return <div className="flex min-h-0 flex-1 flex-col" data-testid="rental-call" data-touch
    data-phase={stage} data-line={id}>
    <PhoneCallScreen
      view={{ status: "active", callerName: label, number: RENTAL_PHONE }}
      statusText={stage === "connected" ? undefined : labels[locale][stage]}
      disabled={paused} vibrateIcon={false}
      controls={stage === "connected" ? { durationSeconds: duration, muted, speakerOn: speaker, replayEnabled: false, compact: true } : undefined}
      onToggleMute={() => setMuted(!muted)} onToggleSpeaker={() => setSpeaker(!speaker)}
      onAccept={hangUp} onDecline={hangUp} onHangUp={hangUp}
      hideHangUp={stage === "ended" || stage === "failed"}
      inlineCaption={replyHost ? undefined : caption}
    />
    {replyHost && caption && createPortal(<div className="device-call-world-dialogue">{caption}</div>, replyHost)}
  </div>;
}
