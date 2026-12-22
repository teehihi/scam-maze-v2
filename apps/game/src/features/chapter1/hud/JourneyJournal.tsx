import { useTranslation } from "react-i18next";
import { Clock3, MapPin, MapPinOff, Footprints } from "lucide-react";
import { formatSpan, type Tx } from "../device/deviceFormat";
import type { StoryGuidance } from "../room/storyGuidance";
import { Accent } from "../../prologue/PrologueHud";

export interface JourneyProps {
  guide: StoryGuidance;
  pinned: boolean;
  indoors: boolean;
  onPin?: () => void;
  onWait?: () => void;
  waitMinutes: number;
  onWalk?: () => void;
  walking?: boolean;
}

export function JourneyJournal({ guide, pinned, indoors, onPin, onWait, waitMinutes, onWalk, walking }: JourneyProps) {
  const { t } = useTranslation("chapter1");
  const text = t as unknown as Tx;
  const Pin = pinned ? MapPinOff : MapPin;
  const action = pinned ? "unpin" : "pin";
  const button = "flex min-h-11 cursor-pointer items-center gap-2 border border-white/25 bg-black/30 px-3 font-menu text-sm font-semibold uppercase tracking-wider text-[#f3efe4] hover:border-[#b9a5f5] focus-visible:outline-2 focus-visible:outline-[#b9a5f5]";
  return (
    <section data-testid="journey-journal" className="border-y border-white/15 py-3 font-menu">
      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-[#c9b9f8]">
        <Accent />{text("journey.journal")}
      </h3>
      <p className="mt-2 text-lg font-semibold text-[#f3efe4]">{text(`journey.${guide.entry}`)}</p>
      <p className="mb-2 text-base text-zinc-300">{text(`journey.${guide.entry}Text`)}</p>
      {pinned && indoors && <p className="mb-2 text-sm text-[#c9b9f8]">{text("journey.queued")}</p>}
      <div className="flex flex-wrap gap-2">
        {onPin && <button className={button} type="button" data-testid="journal-pin" onClick={onPin} aria-pressed={pinned}>
          <Pin size={16} aria-hidden />{text(`journey.${action}`)}
        </button>}
        {onWalk && <button type="button" className={button} data-testid="journal-walk" onClick={onWalk}>
          <Footprints size={16} aria-hidden />{text(walking ? "journey.stopWalk" : "journey.auto")}
        </button>}
        {onWait && <button className={button} type="button" data-testid="journal-wait" onClick={onWait}>
          <Clock3 size={16} aria-hidden />{text("journey.wait", { duration: formatSpan(text, waitMinutes) })}
        </button>}
      </div>
    </section>
  );
}
