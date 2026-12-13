import type { ReactNode } from "react";

/** On-foot story caption; payment, phone, and ordering keep their own app chrome. */
export function NarrativeSubtitle({ speaker, children, fallback, testId }: {
  speaker: string;
  children: ReactNode;
  fallback?: string;
  testId?: string;
}) {
  return <div className="mx-auto w-full max-w-3xl text-center [text-shadow:0_2px_6px_#000,0_0_14px_#000]">
    <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-lavender">
      {speaker}{fallback && <span className="ml-2 font-medium text-white/75">{fallback}</span>}
    </div>
    <p role="status" aria-atomic="true" data-testid={testId} className="text-pretty text-base leading-relaxed text-white sm:text-[17.5px]">
      {children}
    </p>
  </div>;
}
