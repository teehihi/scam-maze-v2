import type { GameLocale } from "@scammaze/shared-types";
import { useEffect } from "react";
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
  const speaker = id?.includes(".alex.") ? "Alex" : vi ? "Chị bán cơm" : "Rice vendor";
  const option = (key: number, reply: RiceReply, label: string) =>
    <button type="button" className="flex min-h-11 items-center gap-2 rounded-lg bg-white/10 px-3 text-left text-sm hover:bg-amber-200 hover:text-black focus-visible:outline-amber-200"
      onClick={() => answer(reply)}>
      <kbd className="rounded border border-current/30 px-1.5 text-xs">{key}</kbd>{label}
    </button>;
  return <section className="absolute bottom-[14%] left-1/2 z-40 w-[min(94%,34rem)] -translate-x-1/2 rounded-xl border border-white/15 bg-black/85 px-5 py-3 text-center text-white shadow-xl" data-touch>
    <div role="status" aria-live="polite">
      <span className="text-sm font-semibold text-amber-200">{speaker}</span>
      {fallback && <small className="ml-2 text-white/70">{vi ? "Chỉ phụ đề" : "Subtitles only"}</small>}
      <p className="mt-1 text-base leading-snug">{mission03V6Lines[id ?? "m03.s08.rice_vendor.03"][locale]}</p>
    </div>
    {answerable && <div className="mt-3 flex flex-wrap justify-center gap-2">
      {option(1, "confide", vi ? "Kể chuyện tìm trọ" : "Tell her about the room")}
      {option(2, "private", vi ? "Không kể" : "Keep it to yourself")}
    </div>}
  </section>;
}
