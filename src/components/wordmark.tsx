import { cn } from "@/lib/utils";

/**
 * Brand wordmark — "BRIEFBOX_" in mono, uppercase, with a lime terminal
 * cursor (the stacked_ signature). One source of truth for the mark.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-mono text-[15px] font-semibold uppercase tracking-[0.08em] text-foreground",
        className,
      )}
    >
      Briefbox<span className="text-accent-lime">_</span>
    </span>
  );
}
