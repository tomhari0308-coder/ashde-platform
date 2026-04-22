import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, ChevronRight, Loader2, Terminal } from "lucide-react";
import { fmtTime, useDashboardData } from "@/lib/ashde/dashboard-data";
import { SectionCard } from "@/components/ashde/SectionCard";
import { SeverityTag } from "@/components/ashde/SeverityTag";
import { KpiTile } from "@/components/ashde/KpiTile";
import { FooterStrip, LiveBadge, PageHeader } from "./monitoring";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/healing")({
  head: () => ({
    meta: [
      { title: "Self-Healing Engine · ASHDE" },
      {
        name: "description",
        content: "Live healing operations, step-by-step execution trace, and 30-day stats.",
      },
      { property: "og:title", content: "Self-Healing Engine · ASHDE" },
      {
        property: "og:description",
        content: "Autonomous healing execution, traces, and performance.",
      },
    ],
  }),
  component: HealingPage,
});

const STEPS = [
  { name: "Anomaly Confirmed", base: 6 },
  { name: "Root Cause Identified", base: 11 },
  { name: "Policy Retrieved", base: 4 },
  { name: "Schema Reconciliation", base: 24 },
  { name: "Re-validation", base: 18 },
  { name: "Outcome Logging", base: 3 },
];

function HealingPage() {
  const data = useDashboardData();
  const [progress, setProgress] = useState(8);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!data.hydrated) return;
    const id = window.setInterval(() => {
      setProgress((p) => {
        const next = p + 3 + Math.random() * 4;
        if (next >= 100) {
          setStep(0);
          return 6;
        }
        return Math.min(99, next);
      });
    }, 900);
    return () => window.clearInterval(id);
  }, [data.hydrated]);

  useEffect(() => {
    const computed = Math.min(STEPS.length - 1, Math.floor((progress / 100) * STEPS.length));
    setStep(computed);
  }, [progress]);

  return (
    <main className="mx-auto max-w-[1500px] space-y-5 px-6 py-6">
      <PageHeader
        title="Self-healing execution"
        subtitle="Closed-loop remediation: detect → diagnose → execute → validate → learn"
        right={<LiveBadge />}
      />

      {/* Current healing operation */}
      <SectionCard
        title="Current healing operation"
        subtitle={`Incident INC-2031 · ml-feature-eng · Schema Column Drop · Step ${step + 1} of ${STEPS.length}`}
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[2fr_1fr]">
          <div>
            <div className="mb-2 flex items-center justify-between font-mono text-xs">
              <span className="text-muted-foreground">Healing progress</span>
              <span className="text-primary">{progress.toFixed(0)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${progress}%`, background: "var(--gradient-primary)" }}
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Meta label="Pipeline" value="ml-feature-eng" />
              <Meta label="Severity" value="P1" tone="danger" />
              <Meta label="Confidence" value="0.92" tone="success" />
              <Meta label="Policy" value="schema_v3.yaml" />
            </div>
          </div>
          <div className="rounded-md border border-border/50 bg-surface-elevated/50 p-4">
            <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Action
            </div>
            <div className="font-mono text-base text-foreground">
              schema_reconcile
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Reconcile dropped <span className="text-foreground">order_status</span> column from upstream catalog and rerun affected partitions.
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="text-muted-foreground">ETA</div>
                <div className="font-mono text-foreground">~ 92s</div>
              </div>
              <div>
                <div className="text-muted-foreground">Owner</div>
                <div className="font-mono text-foreground">orchestrator</div>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
        <SectionCard title="Healing step execution trace" subtitle="Vertical timeline · per-step latency">
          <ol className="relative space-y-4 pl-6">
            <span className="absolute left-2 top-2 bottom-2 w-px bg-border/60" />
            {STEPS.map((s, i) => {
              const isDone = i < step;
              const isActive = i === step;
              return (
                <li key={s.name} className="relative">
                  <span
                    className={cn(
                      "absolute -left-[18px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2",
                      isDone && "border-[color:var(--color-success)] bg-[color:var(--color-success)]/20",
                      isActive && "border-primary bg-primary/20",
                      !isDone && !isActive && "border-border/60 bg-surface-elevated",
                    )}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-3 w-3 text-[color:var(--color-success)]" />
                    ) : isActive ? (
                      <Loader2 className="h-2.5 w-2.5 animate-spin text-primary" />
                    ) : null}
                  </span>
                  <div className="flex items-center justify-between">
                    <div
                      className={cn(
                        "font-mono text-sm",
                        isDone && "text-foreground",
                        isActive && "text-primary",
                        !isDone && !isActive && "text-muted-foreground",
                      )}
                    >
                      {s.name}
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {isDone ? `${s.base + Math.floor(Math.random() * 3)}s` : isActive ? "running…" : "pending"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </SectionCard>

        <SectionCard title="Healing stats (30d)" subtitle="Aggregate auto-resolution telemetry">
          <div className="grid grid-cols-2 gap-2.5">
            <KpiTile label="Total incidents" value={data.healingStats30d.totalIncidents} />
            <KpiTile label="Auto-resolved" value={data.healingStats30d.autoResolved} tone="success" />
            <KpiTile label="Escalated" value={data.healingStats30d.escalated} tone="warn" />
            <KpiTile label="Success rate" value={`${(data.healingStats30d.successRate * 100).toFixed(1)}%`} tone="success" />
            <KpiTile label="Avg MTTR" value={data.healingStats30d.avgMttr} unit="s" />
            <KpiTile label="Avg MTTD" value={data.healingStats30d.avgMttd} unit="s" tone="info" />
            <KpiTile label="Model updates" value={data.healingStats30d.modelUpdates} />
            <KpiTile label="False positives" value={data.healingStats30d.falsePositives} tone="warn" />
          </div>
        </SectionCard>
      </section>

      {/* Terminal */}
      <SectionCard
        title={
          <span className="inline-flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5" /> Terminal output
          </span>
        }
        subtitle="orchestrator-shell · stream tail -f"
        right={<LiveBadge />}
        contentClassName="p-0"
      >
        <div className="rounded-b-lg bg-[oklch(0.12_0.02_220)] p-4 font-mono text-[12px] leading-relaxed">
          {data.logs.slice(0, 14).map((l) => (
            <div key={l.id} className="anim-tick flex gap-2">
              <span className="text-muted-foreground">{fmtTime(l.ts)}</span>
              <SeverityTag level={l.level} />
              <span className="text-foreground/90">{l.message}</span>
            </div>
          ))}
          <div className="mt-2 flex items-center gap-1 text-primary">
            <ChevronRight className="h-3 w-3" />
            <span className="animate-pulse">_</span>
          </div>
        </div>
      </SectionCard>

      <FooterStrip />
    </main>
  );
}

function Meta({ label, value, tone }: { label: string; value: string; tone?: "danger" | "success" }) {
  const t = tone === "danger" ? "text-[color:var(--color-destructive)]" : tone === "success" ? "text-[color:var(--color-success)]" : "text-foreground";
  return (
    <div className="rounded-md border border-border/50 bg-surface-elevated/40 px-3 py-2">
      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className={cn("mt-0.5 font-mono text-sm", t)}>{value}</div>
    </div>
  );
}
