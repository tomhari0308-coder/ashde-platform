import { cn } from "@/lib/utils";
import type { Severity } from "@/lib/ashde/dashboard-data";

const colors: Record<Severity, string> = {
  INFO: "text-[color:var(--color-info)] border-[color:var(--color-info)]/30 bg-[color:var(--color-info)]/10",
  HEAL: "text-primary border-primary/30 bg-primary/10",
  SCALE: "text-[color:var(--color-warning)] border-[color:var(--color-warning)]/30 bg-[color:var(--color-warning)]/10",
  SUCCESS: "text-[color:var(--color-success)] border-[color:var(--color-success)]/30 bg-[color:var(--color-success)]/10",
  WARN: "text-[color:var(--color-warning)] border-[color:var(--color-warning)]/30 bg-[color:var(--color-warning)]/10",
  EXEC: "text-[oklch(0.7_0.18_295)] border-[oklch(0.7_0.18_295)]/30 bg-[oklch(0.7_0.18_295)]/10",
  PROG: "text-[color:var(--color-info)] border-[color:var(--color-info)]/30 bg-[color:var(--color-info)]/10",
};

export function SeverityTag({ level }: { level: Severity }) {
  return (
    <span
      className={cn(
        "inline-block min-w-[52px] rounded border px-1.5 py-[1px] text-center font-mono text-[10px] font-semibold uppercase tracking-wider",
        colors[level],
      )}
    >
      {level}
    </span>
  );
}
