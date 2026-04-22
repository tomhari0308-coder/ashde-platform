import { cn } from "@/lib/utils";
import { ACTION_LABELS, type HealingResult, ROOT_CAUSE_LABELS } from "@/lib/ashde/types";
import { CheckCircle2, ShieldAlert, ShieldX, Wrench } from "lucide-react";

interface HealingLogProps {
  healings: HealingResult[];
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString();
}

export function HealingLog({ healings }: HealingLogProps) {
  const items = [...healings].reverse();
  if (items.length === 0) {
    return (
      <div className="flex h-full min-h-[120px] items-center justify-center text-xs text-muted-foreground">
        No healing actions yet — run a scenario to see the engine respond.
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {items.map((h, i) => {
        const Icon = h.blocked ? ShieldX : h.success ? CheckCircle2 : ShieldAlert;
        const tone = h.blocked
          ? "text-[color:var(--color-warning)]"
          : h.success
            ? "text-[color:var(--color-success)]"
            : "text-[color:var(--color-destructive)]";
        return (
          <li
            key={`${h.ts}-${i}`}
            className={cn(
              "anim-tick flex items-start gap-3 rounded-md border border-border/60 bg-surface-elevated/60 p-3",
            )}
          >
            <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", tone)} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-foreground">
                  {ACTION_LABELS[h.action]}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  {formatTime(h.ts)}
                </span>
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                Cause:{" "}
                <span className="text-foreground">{ROOT_CAUSE_LABELS[h.cause]}</span>
                {" · "}Confidence{" "}
                <span className="text-foreground">{(h.confidence * 100).toFixed(0)}%</span>
                {!h.blocked && (
                  <>
                    {" · "}MTTR{" "}
                    <span className="text-foreground">{h.mttrSec}s</span>
                  </>
                )}
              </div>
              {h.blocked && (
                <div className="mt-1 flex items-center gap-1 text-[11px] text-[color:var(--color-warning)]">
                  <Wrench className="h-3 w-3" /> {h.reason}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
