import { useCallback, useEffect, useRef, useState } from "react";
import { ROOM_607_LANDING } from "./storyGuidance";

/** The host owns movement, path safety and actual entry. These callbacks never move Alex or rest. */
export interface ReturnHomeController {
  start(request: {
    destination: typeof ROOM_607_LANDING;
    onComplete(): void;
    onCancel(): void;
    onSkip(): void;
  }): () => void;
}

export function useReturnHome(
  controller: ReturnHomeController | undefined,
  allowed: boolean,
  checkpoint: () => boolean,
) {
  const [walking, setWalking] = useState(false);
  const current = useRef<{ dispose?: () => void } | null>(null);
  const stop = useCallback(() => {
    const run = current.current;
    if (!run) return;
    current.current = null;
    setWalking(false);
    run.dispose?.();
    checkpoint();
  }, [checkpoint]);
  useEffect(() => {
    if (!allowed) stop();
  }, [allowed, stop]);
  useEffect(() => {
    setWalking(false);
    return () => {
      const run = current.current;
      current.current = null;
      run?.dispose?.();
    };
  }, [controller]);
  const start = () => {
    if (!controller || !allowed || current.current) return;
    checkpoint();
    const run: { dispose?: () => void } = {};
    current.current = run;
    setWalking(true);
    const finish = () => { if (current.current === run) stop(); };
    try {
      run.dispose = controller.start({ destination: ROOM_607_LANDING, onComplete: finish, onCancel: finish, onSkip: finish });
      if (current.current !== run) run.dispose();
    } catch {
      finish();
    }
  };
  return { walking, stop, start: controller && allowed ? start : undefined };
}
