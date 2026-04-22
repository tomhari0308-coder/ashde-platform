import { cn } from "@/lib/utils";

type Alert = {
  id: string;
  ts: number;
  level: "info" | "warn" | "error" | "ok";
  msg: string;
};

const levelClass: Record<Alert["level"], string> = {
  info: "text-[color:var(--color-info)]",
  warn: "text-[color:var(--color-warning)]",
  error: "text-[color:var(--color-destructive)]",
  ok: "text-[color:var(--color-success)]",
};

const levelTag: Record<Alert["level"], string> = {
  info: "INFO",
  warn: "WARN",
  error: "ERR ",
  ok: "OK  ",
};

export function AlertConsole({ alerts }: { alerts: Alert[] }) {
  return (
    <div className="surface-card relative overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-2">
        <span className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Alert console
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">
          live · structured logs
        </span>
      </div>
      <div className="scanline absolute left-0 right-0 top-[33px] h-[1px]" />
      <div className="max-h-[260px] overflow-y-auto p-3 font-mono text-[11px] leading-relaxed">
        {alerts.map((a) => (
          <div key={a.id} className="anim-tick flex gap-2">
            <span className="text-muted-foreground">
              {new Date(a.ts).toLocaleTimeString()}
            </span>
            <span className={cn("font-semibold", levelClass[a.level])}>
              [{levelTag[a.level]}]
            </span>
            <span className="text-foreground/90">{a.msg}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
