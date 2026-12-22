import { type CSSProperties, useEffect } from "react";
import type { BedController } from "../room/roomStoryBridge";
import { useTranslation } from "react-i18next";
import { AlarmClock, ArrowLeft, BedSingle, Clock3, Footprints, MapPin, Moon, Navigation, PinOff, Sunrise, Users } from "lucide-react";
import { KEYCAP, stop } from "../../prologue/PrologueHud";
import { useComfort } from "../comfort/ComfortProvider";
import type { Tx } from "../device/deviceFormat";
import { CINE, CINE_KEYCAP_STYLE } from "../theme";
import type { RoomCare } from "../room/roomCare";
import type { JourneyProps } from "./JourneyJournal";
import "./chapterJourney.css";

const tokens = {
  "--journey-panel": CINE.color.panelRgb,
  "--journey-accent": CINE.color.accentText,
  "--journey-border": CINE.color.borderStrong,
  "--journey-text": CINE.color.text,
  "--journey-motion": `${CINE.motion.baseMs}ms ${CINE.motion.ease}`,
} as CSSProperties;

function Key({ children }: { children: string }) {
  return <kbd aria-hidden="true" className={KEYCAP} style={CINE_KEYCAP_STYLE}>{children}</kbd>;
}

interface JourneyCueProps extends JourneyProps {
  onActivate: () => void;
  onHoverSound?: () => void;
  upstairs: boolean;
  nearHome: boolean;
  closed: boolean;
  reminder: RoomCare | null;
}

export function JourneyCue({
  guide, pinned, indoors, onActivate, onHoverSound, upstairs, nearHome, closed, reminder, walking,
}: JourneyCueProps) {
  const { t } = useTranslation("chapter1");
  const text = t as unknown as Tx;
  const comfort = useComfort();
  const home = guide.stop === "room";
  const waiting = guide.entry === "busy";
  const destination = home && !indoors && (nearHome || pinned || guide.entry === "rest");
  const heading = walking ? "walking" : waiting ? "busy" : closed ? "stallClosed"
    : destination ? upstairs ? "landing" : nearHome ? "stairs" : "room"
    : pinned && indoors && guide.stop !== "market" ? "door"
    : home && reminder ? reminder === "sleep" ? "spent" : "weary" : guide.entry;
  const action = walking ? "stopWalk" : waiting ? "confirmWait"
    : pinned ? "unpin" : home ? "homePin" : "pin";
  const Icon = walking ? Footprints : waiting ? Clock3 : home ? Moon
    : guide.stop === "courtyard" ? Users : AlarmClock;
  const State = waiting ? Clock3 : pinned ? PinOff : home && !indoors ? Navigation : MapPin;
  return (
    <button type="button" className="chapter-journey chapter-journey__cue font-menu"
      data-testid="journey-cue" data-stop={guide.stop} data-pinned={pinned || undefined}
      data-reduced={comfort?.reducedMotion || undefined} style={tokens}
      aria-keyshortcuts="N" aria-pressed={waiting || walking ? undefined : pinned}
      onClick={onActivate} onMouseDown={stop} onPointerDown={stop} onPointerEnter={onHoverSound}>
      <span className="chapter-journey__mark"><Icon size={19} strokeWidth={1.8} aria-hidden /></span>
      <span className="chapter-journey__copy">
        <strong>{text(`journey.${heading}`)}</strong>
        <span className="chapter-journey__action">
          <State size={13} aria-hidden />{text(`journey.${action}`)}
        </span>
      </span>
      <Key>N</Key>
    </button>
  );
}

export function BedPlaybackControls({ controller }: { controller: BedController }) {
  const { t } = useTranslation("chapter1");
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
      if (event.code !== "Space" && event.code !== "KeyQ" && event.code !== "Backspace") return;
      // Space activates the focused control for keyboard navigation.
      if (event.code === "Space" && event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;
      if (event.code === "Space") controller.skip?.();
      else controller.cancel?.();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [controller]);
  return (
    <div data-bed-actions="" data-reduced="" className="chapter-journey chapter-journey__bed chapter-bed-playback font-menu"
      style={tokens} onMouseDown={stop} onPointerDown={stop}>
      <button type="button" onClick={controller.skip} aria-keyshortcuts="Space" data-testid="bed-skip">
        {t("journey.skipSleep")}<Key>Space</Key>
      </button>
      <button type="button" onClick={controller.cancel} aria-keyshortcuts="Q Backspace" data-testid="bed-cancel">
        {t("journey.cancelSleep")}<Key>Q</Key>
      </button>
    </div>
  );
}

export function BedActions({ alarm, napMinutes, sleepMinutes, canNap, warn, onAction, onHoverSound }: {
  alarm: { time: string; hours: number } | null;
  napMinutes: number;
  sleepMinutes: number;
  canNap: boolean;
  warn: boolean;
  onAction: (key: "F" | "R" | "Q") => void;
  onHoverSound?: () => void;
}) {
  const { t } = useTranslation("chapter1");
  const text = t as unknown as Tx;
  const comfort = useComfort();
  const select = (key: "F" | "R" | "Q") => ({
    onClick: () => onAction(key),
    onPointerEnter: onHoverSound,
    "aria-keyshortcuts": key,
  });
  return (
    <section data-testid="bed-actions" data-bed-actions="" data-reduced={comfort?.reducedMotion || undefined}
      className="chapter-journey chapter-journey__bed font-menu" style={tokens}
      onMouseDown={stop} onPointerDown={stop} aria-labelledby="bed-heading">
      <h2 id="bed-heading"><BedSingle aria-hidden size={18} />{text("journey.restAtBed")}</h2>
      <p>{alarm?.hours ? text("journey.loseDraft", alarm) : text(warn ? "journey.warning" : "journey.restHint")}</p>
      <div className="chapter-journey__options">
        {canNap && <button type="button" {...select("F")} data-testid="bed-nap">
          <Clock3 aria-hidden size={18} /><span>{text("journey.nap")}<small>{text("journey.napMinutes", { minutes: napMinutes })}</small></span><Key>F</Key>
        </button>}
        <button type="button" {...select("R")} data-testid="bed-sleep">
          {alarm ? <Sunrise aria-hidden size={18} /> : <Moon aria-hidden size={18} />}
          <span>{text(alarm ? "journey.night" : "journey.sleep")}<small>
            {alarm ? text("journey.wake", alarm) : text("journey.napMinutes", { minutes: sleepMinutes })}
          </small></span><Key>R</Key>
        </button>
      </div>
      <button type="button" {...select("Q")} data-testid="bed-back"><ArrowLeft aria-hidden size={15} />{text("journey.cancel")}<Key>Q</Key></button>
    </section>
  );
}
