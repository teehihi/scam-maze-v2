import { chapter1Names } from "../../../game/narrative/chapter1/characterNames";
import { ChoicePill } from "../../../components/ui/ChoicePill";
import { NarrativeSubtitle } from "../../../components/ui/NarrativeSubtitle";
import type { GameLocale } from "@scammaze/shared-types";
import { useEffect, useState } from "react";
import { mission03V6Lines } from "../../../game/narrative/chapter1/mission03V6Lines";
import type { RiceReply, RiceTalkAction } from "../../../game/narrative/chapter1/riceVendor";
import type { ChapterStore } from "../../../game/narrative/store";
import { useChapterState } from "../useChapterState";
import { useV6Line } from "./useV6Line";

interface Props {
  store: ChapterStore;
  locale: GameLocale;
  gain: number;
  available: () => boolean;
}

/** Scene 08 starts at the counter, not while Alex is still on the phone. */
export function RiceVendorTalk({ store, locale, gain, available }: Props) {
  const [highlighted, setHighlighted] = useState<RiceReply>("confide");
  const talk = useChapterState(store, s => s.story?.riceTalk);
  const vi = locale === "vi";
  const answerable = talk?.line === null && !talk.reply;
  const id = talk?.line ?? undefined;
  const send = (action: RiceTalkAction) => {
    if (available()) store.dispatch(action);
  };
  useEffect(() => {
    if (!talk) send({ type: "STORY_RICE", step: "approach" });
  }, [store, talk, available]);
  const fallback = useV6Line(id, locale, gain, false, line => send({ type: "STORY_RICE", step: "heard", line }));
  const answer = (reply: RiceReply) => send({ type: "STORY_RICE", step: "answer", reply });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.altKey || e.ctrlKey || !available()) return;
      if (!["KeyE", "KeyB", "Digit1", "Digit2"].includes(e.code)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!answerable || e.repeat) return;
      if (e.code === "Digit1") answer("confide");
      if (e.code === "Digit2") answer("private");
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });
  if (!talk || (!id && !answerable)) return null;
  const speaker = id?.includes(".alex.") ? "Alex" : chapter1Names.riceVendor[locale];
  const option = (key: number, reply: RiceReply, label: string) =>
    <li><ChoicePill keyHint={String(key)} selected={highlighted === reply}
      onPointerEnter={() => setHighlighted(reply)} onFocus={() => setHighlighted(reply)} onClick={() => answer(reply)}>
      {label}
    </ChoicePill></li>;
  return <div className="pointer-events-none absolute inset-x-0 bottom-5 z-40 flex flex-col gap-3 px-5 sm:px-6">
    {answerable && <ul aria-label={vi ? "Câu trả lời" : "Replies"} data-touch
      className="pointer-events-auto mx-auto flex w-full max-w-md flex-col gap-2 sm:mr-[clamp(0rem,6vw,6rem)]">
      {option(1, "confide", vi ? "Kể chuyện tìm trọ" : "Tell her about the room")}
      {option(2, "private", vi ? "Không kể" : "Keep it to yourself")}
    </ul>}
    <NarrativeSubtitle speaker={speaker} fallback={fallback ? (vi ? "Chỉ phụ đề" : "Subtitles only") : undefined}>
      {mission03V6Lines[id ?? "m03.s08.rice_vendor.03"][locale]}
    </NarrativeSubtitle>
  </div>;
}
