import { cn } from "@/lib/utils";
import type { Pipeline } from "@/lib/ashde/types";
import { StatusDot } from "./StatusDot";

interface PipelineSwitcherProps {
  pipelines: Pipeline[];
  current: string;
  onChange: (id: string) => void;
  statusById: Record<string, "healthy" | "degraded" | "incident" | "healing">;
  combinedById: Record<string, number>;
}

export function PipelineSwitcher({
  pipelines,
  current,
  onChange,
  statusById,
  combinedById,
}: PipelineSwitcherProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {pipelines.map((p) => {
        const active = p.id === current;
        const status = statusById[p.id] ?? "healthy";
        const score = combinedById[p.id] ?? 0;
        return (
          <button
            key={p.id}
            onClick={() => onChange(p.id)}
            className={cn(
              "group surface-card cursor-pointer p-4 text-left transition-all",
              active ? "glow-ring border-primary/60" : "hover:border-primary/40",
            )}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-mono text-sm text-foreground">{p.name}</div>
                <div className="text-xs text-muted-foreground">{p.domain}</div>
              </div>
              <StatusDot status={status} />
            </div>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Anomaly score
                </div>
                <div className="font-mono text-2xl text-foreground">
                  {(score * 100).toFixed(0)}
                  <span className="ml-0.5 text-xs text-muted-foreground">/100</span>
                </div>
              </div>
              <div
                className={cn(
                  "h-1.5 w-24 overflow-hidden rounded-full bg-surface-elevated",
                )}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(4, score * 100)}%`,
                    background:
                      status === "incident"
                        ? "oklch(0.66 0.22 25)"
                        : status === "degraded"
                          ? "oklch(0.78 0.17 75)"
                          : "var(--gradient-primary)",
                  }}
                />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
