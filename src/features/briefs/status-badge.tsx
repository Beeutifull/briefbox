import { cn } from "@/lib/utils";
import { statusLabel, type BriefStatus } from "@/features/briefs/status";

// Obojena tačka + labela (Linear-stil), semantička boja po statusu.
const DOT: Record<BriefStatus, string> = {
  new: "bg-status-new",
  negotiating: "bg-status-negotiating",
  accepted: "bg-status-accepted",
  rejected: "bg-status-rejected",
};

const TEXT: Record<BriefStatus, string> = {
  new: "text-status-new",
  negotiating: "text-status-negotiating",
  accepted: "text-status-accepted",
  rejected: "text-status-rejected",
};

export function StatusBadge({
  status,
  className,
}: {
  status: BriefStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-secondary/60 px-2.5 py-0.5 text-xs font-medium",
        TEXT[status],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", DOT[status])} />
      {statusLabel(status)}
    </span>
  );
}
