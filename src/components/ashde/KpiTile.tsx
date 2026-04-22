import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface KpiTileProps {
  label: string;
  value: ReactNode;
  unit?: string;
  delta?: { value: string; positive?: boolean };
  tone?: "default" | "success" | "warn" | "danger" | "info";
  spark?: number[];
}

const toneClass: Record<NonNullable<KpiTileProps["tone"]>, string> = {
  default: "text-foreground",
  success: "text-[color:var(--color-success)]",
  warn: "text-[color:var(--color-warning)]",
  danger: "text-[color:var(--color-destructive)]",
  info: "text-[color:var(--color-info)]",
};

export function KpiTile({ label, value, unit, delta, tone = "default", spark }: KpiTileProps) {
  return (
    <div className="surface-card relative overflow-hidden p-4">
      <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className={cn("font-mono text-2xl font-semibold", toneClass[tone])}>
          {value}
        </span>
        {unit && (
          <span className="font-mono text-xs text-muted-foreground">{unit}</span>
        )}
      </div>
      {delta && (
        <div
          className={cn(
            "mt-1 inline-flex items-center gap-1 font-mono text-[10px]",
            delta.positive
              ? "text-[color:var(--color-success)]"
              : "text-[color:var(--color-destructive)]",
          )}
        >
          {delta.positive ? "▲" : "▼"} {delta.value}
        </div>
      )}
      {spark && <Sparkline points={spark} tone={tone} />}
    </div>
  );
}

function Sparkline({ points, tone }: { points: number[]; tone: NonNullable<KpiTileProps["tone"]> }) {
  if (!points.length) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const w = 120;
  const h = 28;
  const step = w / (points.length - 1 || 1);
  const d = points
    .map((p, i) => {
      const x = i * step;
      const y = h - ((p - min) / range) * h;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const stroke = {
    default: "oklch(0.82 0.18 168)",
    success: "oklch(0.78 0.17 160)",
    warn: "oklch(0.78 0.17 75)",
    danger: "oklch(0.66 0.22 25)",
    info: "oklch(0.72 0.14 230)",
  }[tone];
  return (
    <svg className="absolute bottom-2 right-2 opacity-80" width={w} height={h}>
      <path d={d} fill="none" stroke={stroke} strokeWidth={1.4} />
    </svg>
  );
}
