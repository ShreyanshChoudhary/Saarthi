import { cn } from "@/lib/utils";

/** Saarthi mark: a sprouting leaf over a pulse line. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={cn("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="7" className="fill-current opacity-15" />
      <path d="M5 19h6l2-4 3 8 3-11 2 7h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 12c0-3 2-5.5 5.5-6-0.3 3.6-2.4 5.8-5.5 6Z" className="fill-current" />
    </svg>
  );
}
