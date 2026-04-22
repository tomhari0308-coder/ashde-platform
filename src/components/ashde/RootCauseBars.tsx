import { ROOT_CAUSE_LABELS, type RootCause } from "@/lib/ashde/types";

interface RootCauseBarsProps {
  probs: Record<RootCause, number>;
  topCause: RootCause;
}

export function RootCauseBars({ probs, topCause }: RootCauseBarsProps) {
  const entries = (Object.entries(probs) as [RootCause, number][]).sort(
    (a, b) => b[1] - a[1],
  );
  return (
    <div className="space-y-2">
      {entries.map(([k, v]) => {
        const isTop = k === topCause;
        return (
          <div key={k} className="anim-tick">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span
                className={
                  isTop
                    ? "font-mono font-semibold text-primary"
                    : "font-mono text-muted-foreground"
                }
              >
                {ROOT_CAUSE_LABELS[k]}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {(v * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
              <div
                className="h-full rounded-full transition-[width] duration-500 ease-out"
                style={{
                  width: `${(v * 100).toFixed(1)}%`,
                  background: isTop
                    ? "var(--gradient-primary)"
                    : "oklch(0.5 0.13 175 / 55%)",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
