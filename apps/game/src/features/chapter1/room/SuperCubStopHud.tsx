import { NarrativeSubtitle } from "../../../components/ui/NarrativeSubtitle";
import { useReducedMotion } from "../../../components/ui/useReducedMotion";
import { useEffect, useState } from "react";
import { ChoicePill } from "../../../components/ui/ChoicePill";
import type { ActiveStoryNpcDialogue } from "../../testbus/openworld/simulation/storyNpcs";
import { lineVoiceClock, lineVoiceKey } from "../device/lineVoice";
import { mission03VoiceSeconds } from "../voice/mission02Voice";
import { DRIVER_TAKE_RIDE } from "./chapterSuperCubDialogue";

interface Props {
  language: "vi" | "en";
  dialogue: ActiveStoryNpcDialogue;
  onSelectReply?: (index: number) => void;
  onClose?: () => void;
  locked?: boolean;
  fallback?: boolean;
  voiceEnabled?: boolean;
}

/** Direct roadside speech is one complete, unquoted subtitle, not a typed message. */
export function SuperCubStopHud({ language, dialogue, onSelectReply, onClose, locked, fallback, voiceEnabled = true }: Props) {
  const [index, setIndex] = useState(0);
  const reducedMotion = useReducedMotion();
  const subtitle = dialogue.currentText[language];
  const subtitleKey = `${dialogue.lineKey}:${language}`;
  const [revealed, setRevealed] = useState({ key: subtitleKey, count: 0 });
  const progressive = language === "en" && voiceEnabled && !fallback && !reducedMotion &&
    dialogue.currentVoiceId?.startsWith("m03.s09.driver.");
  const characters = Array.from(subtitle);
  const shown = progressive ? (revealed.key === subtitleKey ? Math.min(revealed.count, characters.length) : 0) : characters.length;
  const replies = dialogue.closing || locked ? [] : dialogue.turn.replies;
  const count = replies.length;
  const vi = language === "vi";
  const waitingToBoard = dialogue.closing && dialogue.askedReplyIds.at(-1) === DRIVER_TAKE_RIDE;
  useEffect(() => { setIndex(0); }, [dialogue.lineKey, count]);
  useEffect(() => {
    if (!progressive) return;
    const key = `street-line:${dialogue.lineKey}`;
    const duration = mission03VoiceSeconds(dialogue.currentVoiceId, "en");
    let heardClip = false;
    const tick = () => {
      const clock = lineVoiceClock(key);
      if (clock) {
        heardClip = true;
        const seconds = clock.duration ?? duration;
        if (!seconds) return;
        const count = Math.min(characters.length, Math.floor(clock.time / seconds * characters.length));
        setRevealed((current) => {
          const next = current.key === subtitleKey ? Math.max(current.count, count) : count;
          return current.key === subtitleKey && current.count === next ? current : { key: subtitleKey, count: next };
        });
      } else if (heardClip && lineVoiceKey() !== key) {
        setRevealed((current) => current.key === subtitleKey && current.count === characters.length
          ? current : { key: subtitleKey, count: characters.length });
      }
    };
    tick();
    const timer = window.setInterval(tick, 30);
    return () => window.clearInterval(timer);
  }, [progressive, dialogue.lineKey, dialogue.currentVoiceId, subtitleKey, subtitle]);
  useEffect(() => {
    if (!count) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.code === "ArrowUp" || event.code === "ArrowDown") {
        event.preventDefault();
        const direction = event.code === "ArrowDown" ? 1 : -1;
        setIndex((value) => (value + direction + count) % count);
      } else if ((event.code === "Enter" || event.code === "NumpadEnter") &&
          !(event.target instanceof HTMLElement && event.target.closest("button"))) {
        event.preventDefault();
        onSelectReply?.(Math.min(index, count - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, index, onSelectReply]);

  return <>
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[38vh] bg-gradient-to-t from-black/90 via-black/60 to-transparent" />
    <div data-testid="cinema-npc-dialogue" className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex flex-col items-center gap-3 px-5 sm:px-6">
      {(count > 0 || (dialogue.closing && !waitingToBoard)) && (
        <ul aria-label={vi ? "Câu trả lời" : "Replies"} data-testid="cinema-reply-list" className="pointer-events-auto flex w-full max-w-md flex-col gap-2 sm:mr-[clamp(0rem,6vw,6rem)] sm:self-end">
          {dialogue.closing
            ? <li><ChoicePill selected keyHint="E" onClick={() => onClose?.()}>{vi ? "Tiếp tục" : "Continue"}</ChoicePill></li>
            : replies.map((reply, i) => <li key={reply.id}>
                <ChoicePill selected={i === index} onPointerEnter={() => setIndex(i)} onFocus={() => setIndex(i)} onClick={() => onSelectReply?.(i)}>
                  {reply.label[language]}
                </ChoicePill>
              </li>)}
        </ul>
      )}
      <div className="w-full max-w-3xl text-center [text-shadow:0_2px_6px_#000,0_0_14px_#000]">
        {dialogue.lastPlayerReply && <p className="mb-1 text-xs text-white/75">
          <span className="mr-2 font-semibold text-sky-200">Alex</span>{dialogue.lastPlayerReply[language]}
        </p>}
        <NarrativeSubtitle speaker={dialogue.turn.speaker[language]} testId="super-cub-direct-subtitle"
          fallback={fallback ? (vi ? "Chỉ phụ đề" : "Subtitles only") : undefined}>
          {progressive ? <>
            <span className="sr-only">{subtitle}</span>
            <span aria-hidden="true">{characters.slice(0, shown).join("")}<span className="invisible">{characters.slice(shown).join("")}</span></span>
          </> : subtitle}
        </NarrativeSubtitle>
        {dialogue.activeInsight && !dialogue.closing && <p className="mt-2 text-xs text-amber-100/85">
          {dialogue.activeInsight[language]}
        </p>}
      </div>
    </div>
  </>;
}
