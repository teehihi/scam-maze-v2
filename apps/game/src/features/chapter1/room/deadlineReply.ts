import type { ChapterState } from "../../../game/narrative/types";
import type { DeadlineDraft } from "../../roomv2/game/deadlineDesk";
import type { RoomStoryCommands } from "../../roomv2/game/outside";

/** The receipt is a text, never a voice line. Only a live, newly accepted reply may cue this insert. */
export function referralDraft(
  before: ChapterState, after: ChapterState, locale: "vi" | "en",
  findings: { title: string; body: string } | undefined, reducedMotion: boolean,
): DeadlineDraft | undefined {
  if (before.persistent.tuanReferralAcknowledged || !after.persistent.tuanReferralAcknowledged ||
      after.story?.phase !== "deadline" || after.status !== "playing" || after.outcome ||
      after.device.submission !== "not-submitted" || !findings) return;
  const vi = locale === "vi";
  return {
    heading: findings.title, paragraph: findings.body, reducedMotion,
    label: vi ? "Khóa luận   /   Bản nháp" : "Thesis   /   Draft",
    due: vi ? "Nộp khóa luận trước 17:00 thứ Sáu" : "Submit the thesis before Friday, 5 PM",
  };
}

/** Let the native chat finish the outgoing bubble before putting the phone down.
 * Any new input, loss of focus or competing device takes priority over the cutaway. */
export function cueDeadlineDesk(commands: RoomStoryCommands, draft: DeadlineDraft, stillReading: () => boolean, putDown: () => void) {
  let stop: (() => void) | undefined;
  let disposed = false;
  const cancel = () => {
    if (disposed) return;
    disposed = true;
    window.clearTimeout(timer);
    window.removeEventListener("pointerdown", cancel, true);
    window.removeEventListener("keydown", cancel, true);
    window.removeEventListener("blur", cancel);
    document.removeEventListener("visibilitychange", cancel);
    stop?.();
  };
  const timer = window.setTimeout(() => {
    if (!stillReading() || document.hidden) return cancel();
    stop = commands.playDeadlineDesk?.(draft, cancel);
    if (!stop) return cancel();
    putDown();
  }, 1_650);
  window.addEventListener("pointerdown", cancel, true);
  window.addEventListener("keydown", cancel, true);
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", cancel);
  return cancel;
}
