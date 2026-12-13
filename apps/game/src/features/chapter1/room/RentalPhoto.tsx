import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, Expand, ImageOff, X } from "lucide-react";
import type { GameLocale } from "@scammaze/shared-types";
import { useDesktopEscape } from "./desktop/desktopNav";

const viewNames = {
  vi: ["Góc giường và cửa sổ", "Bếp và lối vào"],
  en: ["Bed and window", "Kitchen and entrance"],
} as const;

// The two photographs live in one 1536×1024 source. Do not expose the second
// view in the listing: the landlord sends it only after confirming the price.
function RoomPhoto({ locale, second }: { locale: GameLocale; second: boolean }) {
  const [failed, setFailed] = useState(false);
  const alt = viewNames[locale][second ? 1 : 0];
  return <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-lg bg-slate-200">
    {failed ? <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 text-xs text-slate-700">
      <ImageOff size={20} aria-hidden />{locale === "vi" ? "Không tải được ảnh" : "Photo unavailable"}
    </span> : <img alt={alt} src="/assets/chapter1/maskbook/studio-views.webp" onError={() => setFailed(true)}
      style={{ width: "200%", maxWidth: "none", height: "100%", transform: second ? "translateX(-50%)" : undefined }} />}
  </span>;
}

export function RentalPhoto({ locale, second = false, children }: {
  locale: GameLocale; second?: boolean; children: (photo: ReactNode, expanded: boolean) => ReactNode;
}) {
  const vi = locale === "vi";
  const [open, setOpen] = useState(false);
  const [otherSide, setOtherSide] = useState(second);
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const dismiss = () => {
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus({preventScroll:true}));
  };
  useDesktopEscape(() => {
    if (!open) return false;
    dismiss();
    return true;
  });
  useEffect(() => { if (open) closer.current?.focus({preventScroll:true}); }, [open]);
  const tile = <button type="button" ref={opener} onClick={() => { setOtherSide(second); setOpen(true); }}
    className={"relative mx-auto block w-full overflow-hidden rounded-lg " + (second ? "mt-2 max-w-28" : "max-w-64")}
    aria-label={vi ? "Phóng to ảnh phòng" : "Enlarge room photo"}>
    <RoomPhoto locale={locale} second={second} />
    <span className="absolute bottom-2 right-2 rounded-full bg-black/60 p-2 text-white"><Expand size={16} aria-hidden /></span>
  </button>;
  return <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
    <div inert={open} className="flex min-h-0 flex-1 flex-col">{children(tile, open)}</div>
    {open && <section role="dialog" aria-label={vi ? "Ảnh phòng" : "Room photos"}
      className="absolute inset-0 z-10 flex flex-col gap-2 bg-slate-950 p-2 text-sm text-white" data-touch>
      <div className="flex items-center justify-between gap-2">
        {second ? <button type="button" className="flex items-center gap-1 rounded-md bg-white/15 p-2" onClick={() => setOtherSide(!otherSide)}>
          <ChevronLeft size={16} aria-hidden />{vi ? "Đổi góc" : "Other view"}
        </button> : <span>Chợ Lớn</span>}
        <button type="button" ref={closer} onClick={dismiss} className="flex items-center gap-2 rounded-md bg-white/15 p-2">
          <X size={16} aria-hidden />{vi ? "Đóng ảnh" : "Close photo"}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" data-touch>
        <div className="mx-auto max-w-xl"><RoomPhoto locale={locale} second={otherSide} /></div>
      </div>
    </section>}
  </div>;
}
