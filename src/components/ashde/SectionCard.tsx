import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface SectionCardProps {
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

export function SectionCard({
  title,
  subtitle,
  right,
  children,
  className,
  contentClassName,
}: SectionCardProps) {
  return (
    <div className={cn("surface-card flex flex-col", className)}>
      <div className="flex items-start justify-between gap-3 border-b border-border/50 px-5 py-3">
        <div>
          <div className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
            {title}
          </div>
          {subtitle && (
            <div className="mt-0.5 text-xs text-muted-foreground/80">{subtitle}</div>
          )}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
      <div className={cn("p-5", contentClassName)}>{children}</div>
    </div>
  );
}
