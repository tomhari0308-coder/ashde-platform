import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "success" | "warn" | "info" | "danger";
  icon?: ReactNode;
}

const toneClass: Record<NonNullable<StatCardProps["tone"]>, string> = {
  default: "text-foreground",
  success: "text-[color:var(--color-success)]",
  warn: "text-[color:var(--color-warning)]",
  info: "text-[color:var(--color-info)]",
  danger: "text-[color:var(--color-destructive)]",
};

export function StatCard({ label, value, hint, tone = "default", icon }: StatCardProps) {
  return (
    <div className="surface-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
            {label}
          </div>
          <div className={cn("mt-2 font-mono text-3xl font-semibold", toneClass[tone])}>
            {value}
          </div>
          {hint && (
            <div className="mt-1 text-xs text-muted-foreground">{hint}</div>
          )}
        </div>
        {icon && (
          <div className="rounded-md border border-border/60 bg-surface-elevated p-2 text-primary">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
