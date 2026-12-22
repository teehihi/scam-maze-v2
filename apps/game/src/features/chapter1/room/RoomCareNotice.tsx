import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { useReducedMotion } from "../../../components/ui/useReducedMotion";
import { SHADOW } from "../../prologue/PrologueHud";
import type { Tx } from "../device/deviceFormat";
import { CINE, cinePanelStyle } from "../theme";
import type { RoomCare } from "./roomCare";
import { REST_EXIT_AT_MS, REST_EXIT_MS } from "./useRestReminder";

const REST_ICON = "/assets/ui/hud/scammaze-rest-bed.png";

export function IndoorRestNotice({ scale }: { scale: number }) {
  const { t } = useTranslation("chapter1");
  const reduced = useReducedMotion();
  const style = {
    ...cinePanelStyle(true),
    borderColor: CINE.color.cardBorder,
    "--rest-offset": reduced ? "0px" : `${24 / scale}px`,
    animation: `chapter-rest-in ${CINE.motion.slideMs}ms ${CINE.motion.ease} backwards, ` +
      `chapter-rest-out ${REST_EXIT_MS}ms ease-in ${REST_EXIT_AT_MS}ms forwards`,
  } as CSSProperties;
  return (
    <div role="status" data-testid="indoor-rest-hint" style={style}
      className="pointer-events-none flex items-center gap-3.5 px-5 py-3.5 font-menu leading-tight max-sm:gap-2.5 max-sm:px-3 max-sm:py-2">
      <img src={REST_ICON} alt="" aria-hidden="true" width={36} height={36} draggable={false}
        className="size-9 shrink-0 select-none" />
      <div className="min-w-0">
        <strong className="block text-[25px] font-bold leading-tight max-sm:text-[22px]">{t("roomCare.tired")}</strong>
        <p className="mt-0.5 text-[19px] font-medium leading-tight max-sm:text-[18px]" style={{ color: CINE.color.accentText }}>{t("roomCare.restHint")}</p>
      </div>
    </div>
  );
}

export function RoomCareNotice({ care, outdoors, fridgeOpen }: { care: RoomCare; outdoors: boolean; fridgeOpen: boolean }) {
  const { t } = useTranslation("chapter1");
  const text = t as unknown as Tx;
  return (
    <aside data-testid="room-care-notice" data-care={care} aria-live="polite"
      className={`max-w-[min(22rem,64vw)] font-menu leading-snug ${SHADOW}`}>
      <h2 className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.24em] text-[#d7bfd9]">
        <span aria-hidden="true" className={`h-1.5 w-1.5 rotate-45 ${care === "sleep" ? "bg-red-400" : "bg-amber-300"}`} />
        {text(care === "sleep" ? "roomCare.urgent" : "roomCare.break")}
      </h2>
      <p className="mt-1.5 text-lg font-semibold uppercase leading-tight text-[#fff7eb]">
        {text(`roomCare.${care}Goal`)}
      </p>
      <p className="mt-1 text-sm text-zinc-200">
        {text(outdoors ? "roomCare.homeHint" : care === "fridge"
          ? fridgeOpen ? "roomCare.eatHint" : "roomCare.fridgeHint"
          : care === "nap" ? "roomCare.napHint" : "roomCare.sleepHint")}
      </p>
    </aside>
  );
}
