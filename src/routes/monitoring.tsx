import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Gauge,
  ShieldCheck,
  TimerReset,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtTime, useDashboardData } from "@/lib/ashde/dashboard-data";
import { KpiTile } from "@/components/ashde/KpiTile";
import { SectionCard } from "@/components/ashde/SectionCard";
import { SeverityTag } from "@/components/ashde/SeverityTag";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/monitoring")({
  head: () => ({
    meta: [
      { title: "Monitoring · ASHDE" },
      {
        name: "description",
        content: "Real-time pipeline health, KPIs, and autonomous healing event log.",
      },
      { property: "og:title", content: "Monitoring · ASHDE" },
      {
        property: "og:description",
        content: "Real-time pipeline health and autonomous healing telemetry.",
      },
    ],
  }),
  component: MonitoringPage,
});

function MonitoringPage() {
  const data = useDashboardData();
  const sparkLatency = data.health.map((h) => h.latency);
  const sparkThroughput = data.health.map((h) => h.throughput);

  return (
    <main className="mx-auto max-w-[1500px] space-y-5 px-6 py-6">
      <PageHeader
        title="Real-time monitoring"
        subtitle="Live telemetry across data pipelines, ML detectors, and healing engine"
      />

      {/* KPI row */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiTile label="MTTD" value={data.kpis.mttd} unit="s" tone="info" spark={sparkLatency} delta={{ value: "12% vs 7d", positive: true }} />
        <KpiTile label="MTTR" value={data.kpis.mttr} unit="s" tone="success" spark={sparkThroughput} delta={{ value: "8% faster", positive: true }} />
        <KpiTile label="Healing success" value={`${(data.kpis.healingSuccess * 100).toFixed(1)}%`} tone="success" delta={{ value: "+1.4 pp", positive: true }} />
        <KpiTile label="False positive" value={`${(data.kpis.falsePositive * 100).toFixed(2)}%`} tone="warn" delta={{ value: "-0.3 pp", positive: true }} />
        <KpiTile label="Availability" value={`${(data.kpis.availability * 100).toFixed(2)}%`} tone="success" />
        <KpiTile label="DQ compliance" value={`${(data.kpis.dqCompliance * 100).toFixed(1)}%`} tone="default" />
      </section>

      {/* Main grid */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
        <SectionCard
          title="Pipeline health timeline"
          subtitle="Last 60 min · latency · throughput · error rate"
          right={
            <div className="flex items-center gap-3 font-mono text-[11px]">
              <Legend color="oklch(0.72 0.14 230)" label="Latency" />
              <Legend color="oklch(0.78 0.17 160)" label="Throughput" />
              <Legend color="oklch(0.66 0.22 25)" label="Error %" />
            </div>
          }
          contentClassName="p-3"
        >
          <div className="h-[320px] w-full">
            <ResponsiveContainer>
              <AreaChart data={data.health} margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
                <defs>
                  <linearGradient id="lat" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.72 0.14 230)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="oklch(0.72 0.14 230)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="thr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.78 0.17 160)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="oklch(0.78 0.17 160)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="oklch(0.4 0.05 200 / 18%)" vertical={false} />
                <XAxis dataKey="t" tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 10 }} />
                <YAxis yAxisId="left" tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 10 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    background: "oklch(0.21 0.035 222)",
                    border: "1px solid oklch(0.32 0.04 215 / 60%)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "oklch(0.96 0.02 170)",
                  }}
                />
                <ReferenceLine
                  yAxisId="left"
                  x={42}
                  stroke="oklch(0.66 0.22 25)"
                  strokeDasharray="4 3"
                  label={{
                    value: "Anomaly Detected",
                    position: "top",
                    fill: "oklch(0.66 0.22 25)",
                    fontSize: 10,
                  }}
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="latency"
                  stroke="oklch(0.72 0.14 230)"
                  strokeWidth={1.8}
                  fill="url(#lat)"
                  isAnimationActive={false}
                  name="Latency (ms)"
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="throughput"
                  stroke="oklch(0.78 0.17 160)"
                  strokeWidth={1.8}
                  fill="url(#thr)"
                  isAnimationActive={false}
                  name="Throughput (k/s)"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="errorRate"
                  stroke="oklch(0.66 0.22 25)"
                  strokeWidth={1.6}
                  dot={false}
                  isAnimationActive={false}
                  name="Error rate %"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Active pipelines" subtitle={`${data.pipelines.length} services across regions`} right={<Database className="h-4 w-4 text-muted-foreground" />}>
          <ul className="space-y-2">
            {data.pipelines.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between rounded-md border border-border/50 bg-surface-elevated/50 px-3 py-2 transition-colors hover:border-primary/40 hover:bg-surface-elevated"
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs text-foreground">{p.name}</div>
                  <div className="text-[10px] text-muted-foreground">
                    {p.region} · {p.qps.toLocaleString()} qps
                  </div>
                </div>
                <StatusPill status={p.status} />
              </li>
            ))}
          </ul>
        </SectionCard>
      </section>

      {/* Healing event log */}
      <SectionCard
        title="Autonomous healing event log"
        subtitle="Streaming · INFO / HEAL / SCALE / EXEC / SUCCESS"
        right={<LiveBadge />}
      >
        <div className="max-h-[320px] overflow-y-auto font-mono text-[12px]">
          <table className="w-full">
            <tbody>
              {data.logs.map((l) => (
                <tr key={l.id} className="anim-tick border-b border-border/30 last:border-0">
                  <td className="w-[110px] py-2 pr-3 align-top text-muted-foreground">
                    {fmtTime(l.ts)}
                  </td>
                  <td className="w-[78px] py-2 pr-3 align-top">
                    <SeverityTag level={l.level} />
                  </td>
                  <td className="py-2 pr-3 text-foreground/90">{l.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <FooterStrip />
    </main>
  );
}

function StatusPill({ status }: { status: "healthy" | "degraded" | "incident" }) {
  const map = {
    healthy: { color: "text-[color:var(--color-success)]", bg: "bg-[color:var(--color-success)]/10 border-[color:var(--color-success)]/30", label: "HEALTHY", Icon: CheckCircle2 },
    degraded: { color: "text-[color:var(--color-warning)]", bg: "bg-[color:var(--color-warning)]/10 border-[color:var(--color-warning)]/30", label: "DEGRADED", Icon: AlertTriangle },
    incident: { color: "text-[color:var(--color-destructive)]", bg: "bg-[color:var(--color-destructive)]/10 border-[color:var(--color-destructive)]/30", label: "INCIDENT", Icon: Zap },
  } as const;
  const m = map[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider",
        m.color,
        m.bg,
      )}
    >
      <m.Icon className="h-3 w-3" />
      {m.label}
    </span>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-mono text-2xl font-semibold tracking-tight text-foreground">
          <span className="text-gradient">{title}</span>
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {right}
    </div>
  );
}

export function LiveBadge() {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--color-success)]/30 bg-[color:var(--color-success)]/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[color:var(--color-success)]">
      <span className="pulse-dot inline-block h-1.5 w-1.5 rounded-full">
        <span className="block h-full w-full rounded-full bg-current" />
      </span>
      Live
    </div>
  );
}

export function FooterStrip() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/40 pt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
      <span className="flex items-center gap-2">
        <Activity className="h-3 w-3" /> ASHDE Platform v2.4.1
      </span>
      <span className="flex items-center gap-2">
        <ShieldCheck className="h-3 w-3 text-[color:var(--color-success)]" /> Auto-Healing Active
      </span>
      <span className="flex items-center gap-2">
        <Gauge className="h-3 w-3" /> Region: us-east-1 (primary) · 4 secondaries
      </span>
      <span className="flex items-center gap-2">
        <TimerReset className="h-3 w-3" /> Tick: 1.8s
      </span>
    </footer>
  );
}
