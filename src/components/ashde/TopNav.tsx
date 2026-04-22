import { Link } from "@tanstack/react-router";
import { Activity, Boxes, Brain, GitBranch, Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/monitoring", label: "Monitoring", icon: Activity },
  { to: "/pipelines", label: "Pipelines", icon: GitBranch },
  { to: "/observability", label: "Observability", icon: Boxes },
  { to: "/healing", label: "Healing", icon: Wrench },
  { to: "/learning", label: "Learning", icon: Brain },
] as const;

export function TopNav() {
  const [time, setTime] = useState<string>("--:--:--");
  useEffect(() => {
    const update = () =>
      setTime(
        new Date().toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    update();
    const t = window.setInterval(update, 1000);
    return () => window.clearInterval(t);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-border/50 bg-[oklch(0.16_0.03_220/85%)] backdrop-blur-md">
      <div className="mx-auto flex max-w-[1500px] items-center gap-6 px-6 py-3">
        <Link to="/monitoring" className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-md glow-ring"
            style={{ background: "var(--gradient-primary)" }}
          >
            <Activity className="h-4 w-4 text-[color:var(--color-primary-foreground)]" />
          </div>
          <div className="leading-tight">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              ASHDE
            </div>
            <div className="font-mono text-sm font-semibold text-foreground">
              v2.4.1
            </div>
          </div>
        </Link>

        <nav className="hidden flex-1 items-center gap-1 md:flex">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                activeProps={{
                  className:
                    "text-foreground bg-surface-elevated border-border/70 glow-ring",
                }}
                inactiveProps={{
                  className:
                    "text-muted-foreground border-transparent hover:text-foreground hover:bg-surface-elevated/60",
                }}
                className={cn(
                  "flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.12em] transition-all",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3 font-mono text-[11px]">
          <SystemStatusPill />
          <span className="hidden text-muted-foreground sm:inline">
            <span className="text-foreground">{time}</span> UTC
          </span>
        </div>
      </div>

      {/* Mobile nav */}
      <nav className="flex items-center gap-1 overflow-x-auto border-t border-border/40 px-4 py-2 md:hidden">
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              activeProps={{
                className: "text-primary border-primary/40 bg-surface-elevated",
              }}
              inactiveProps={{
                className: "text-muted-foreground border-transparent",
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider"
            >
              <Icon className="h-3 w-3" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

function SystemStatusPill() {
  return (
    <div className="flex items-center gap-2 rounded-full border border-[color:var(--color-success)]/30 bg-[color:var(--color-success)]/10 px-3 py-1">
      <span className="pulse-dot inline-block h-1.5 w-1.5 rounded-full text-[color:var(--color-success)]">
        <span className="block h-full w-full rounded-full bg-current" />
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-success)]">
        Live · Auto-Healing Active
      </span>
    </div>
  );
}
