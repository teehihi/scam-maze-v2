import { useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowRight, CheckCircle2, NotebookPen, PenLine } from "lucide-react";
import type { LocalizedPair } from "../../../game/narrative/chapter1/storyCast";
import type { RentalProps } from "./RentalSearch";
import type { WritingDraft } from "./desktop/thesis/writing/writingSprints";
import { WritingMode, type ThesisWritingHost } from "./desktop/thesis/writing/WritingMode";
import { useDesktopNav } from "./desktop/desktopNav";

interface ThesisProps extends Pick<RentalProps, "locale" | "send"> {
  phase?: RentalProps["story"]["phase"];
  files: readonly {
    id: string; body: string;
    marketNotes?: readonly { id: string; title: LocalizedPair; body: LocalizedPair }[];
  }[];
  writing: ThesisWritingHost;
  notebook: RefObject<WritingDraft | null>;
  children: ReactNode;
}

const primary = "inline-flex items-center gap-2 rounded-md bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800";

// This sentence also closes file.m03-findings. Compiling commits the existing
// V6 action once; it must not award generic free-work minutes or replace a draft.
const conclusion = { vi: "Chỉ ảnh chuyển khoản thì chưa đủ.", en: "A screenshot alone is not proof of payment." };

export function RentalThesis({ phase, files, locale, send, writing, notebook, children }: ThesisProps) {
  const nav = useDesktopNav();
  const vi = locale === "vi";
  const [editing, setEditing] = useState(false);
  const returnTo = useRef<HTMLButtonElement>(null);
  const notes = files.find(file => file.id === "file.m02-market-notes")?.marketNotes;
  const findings = files.find(file => file.id === "file.m03-findings");
  const section = vi ? "3.3 · Phỏng vấn Cô Ba" : "3.3 · Interview with Cô Ba";
  const exit = () => {
    setEditing(false);
    writing.setActive(false);
    requestAnimationFrame(() => returnTo.current?.focus({ preventScroll: true }));
  };
  const compile = () => {
    if (writing.suspended || send({ type: "STORY_RENT", step: "notes", cursor: 0 })?.phase !== "listing") return false;
    notebook.current = null;
    exit();
    return true;
  };
  if (phase === "room" && editing && writing.active) {
    return <div className="h-full overflow-y-auto bg-slate-100 p-3 text-slate-900" data-touch>
      <WritingMode
        sprintKey={"m03:3.3:" + locale} sprintText={conclusion[locale]} sprintNumber={1} sprintTotal={1}
        sectionLabel={section} draft={notebook.current} onDraft={draft => { notebook.current = draft; }}
        relaxed={writing.relaxed} onRelaxed={writing.onRelaxed} onKey={writing.onKey} suspended={writing.suspended}
        autoDraft commitTime="" onCommit={compile} onExit={exit} issue={null} incoming={null}
      />
    </div>;
  }
  return <div className="flex h-full min-h-0 flex-col">
    {!writing.active && phase === "room" && <section className="max-h-[55%] shrink-0 overflow-y-auto border-b border-slate-200 bg-blue-50 p-3 text-sm text-slate-900" data-touch>
      <h3 className="flex items-center gap-2 font-semibold"><NotebookPen size={16} aria-hidden />{section}</h3>
      {notes?.length ? <details className="my-2">
        <summary className="w-fit cursor-pointer text-xs font-semibold text-blue-800">
          {vi ? "Xem ghi chép ở chợ Bình Tây" : "Review the Binh Tay field notes"} ({notes.length})
        </summary>
        {notes.map(note => <p key={note.id} className="mt-1 text-xs leading-relaxed">
          <strong>{note.title[locale]}: </strong>{note.body[locale]}
        </p>)}
      </details> : <p className="my-1">
        {vi ? "Cô Ba kiểm tra tiền vào, tên người chuyển và số tiền trước khi giao hàng." : "Cô Ba checks the incoming payment, sender and amount before releasing goods."}
      </p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" ref={returnTo} className={primary} onClick={() => { setEditing(true); writing.setActive(true); }}>
          <PenLine size={14} aria-hidden />{vi ? "Gõ kết luận mục 3.3" : "Type the conclusion for 3.3"}
        </button>
        <button type="button" className="rounded-md border border-blue-200 bg-white px-3 py-2 text-xs font-medium text-blue-800" onClick={compile}>
          {vi ? "Chèn từ ghi chép" : "Insert from notes"}
        </button>
      </div>
    </section>}
    {!writing.active && phase === "listing" && <section className="max-h-[45%] shrink-0 overflow-y-auto border-b border-emerald-200 bg-emerald-50 p-3 text-sm text-slate-900" data-touch>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold" role="status">
          <CheckCircle2 size={16} aria-hidden />{vi ? "Đã lưu mục 3.3 vào Tệp › Khóa luận" : "Section 3.3 saved in Files › Thesis"}
        </p>
        <button ref={returnTo} type="button" className={primary} onClick={() => nav?.openApp("device-housing")}>
          {vi ? "Mở Maskbook" : "Open Maskbook"}<ArrowRight size={14} aria-hidden />
        </button>
      </div>
      {findings && <p className="mt-1 text-xs leading-relaxed">{findings.body}</p>}
    </section>}
    <div className="min-h-0 flex-1">{children}</div>
  </div>;
}
