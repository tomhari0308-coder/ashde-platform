import { cn } from "@/lib/utils";

interface StatusDotProps {
  status: "healthy" | "degraded" | "incident" | "healing";
  className?: string;
}

const colorMap = {
  healthy: "text-[color:var(--color-success)]",
  degraded: "text-[color:var(--color-warning)]",
  incident: "text-[color:var(--color-destructive)]",
  healing: "text-[color:var(--color-info)]",
};

const labelMap = {
  healthy: "HEALTHY",
  degraded: "DEGRADED",
  incident: "INCIDENT",
  healing: "HEALING",
};

export function StatusDot({ status, className }: StatusDotProps) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-mono text-xs", className)}>
      <span className={cn("pulse-dot inline-block h-2 w-2 rounded-full", colorMap[status])}>
        <span className="block h-full w-full rounded-full bg-current" />
      </span>
      <span className={cn(colorMap[status])}>{labelMap[status]}</span>
    </span>
  );
}
