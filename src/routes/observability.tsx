import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import {
  Boxes,
  Clock,
  Database,
  GitBranch,
  Sigma,
} from "lucide-react";
import { ROOT_CAUSE_LABELS, useDashboardData, type RootCauseKey } from "@/lib/ashde/dashboard-data";
import { SectionCard } from "@/components/ashde/SectionCard";
import { FooterStrip, LiveBadge, PageHeader } from "./monitoring";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/observability")({
  head: () => ({
    meta: [
      { title: "Observability · ASHDE" },
      {
        name: "description",
        content: "ML anomaly detection, root cause classification, and 5D signal status.",
      },
      { property: "og:title", content: "Observability · ASHDE" },
      {
        property: "og:description",
        content: "ML anomaly detection and root cause classification dashboard.",
      },
    ],
  }),
  component: ObservabilityPage,
});

function ObservabilityPage() {
  const data = useDashboardData();

  const causeData = useMemo(() => {
    const keys = Object.keys(data.rootCause) as RootCauseKey[];
    return keys
      .map((k) => ({ name: ROOT_CAUSE_LABELS[k], value: +(data.rootCause[k] * 100).toFixed(1), key: k }))
      .sort((a, b) => b.value - a.value);
  }, [data.rootCause]);

  const top = causeData[0];

  const causeColors: Record<RootCauseKey, string> = {
    schema_drift: "oklch(0.82 0.18 168)",
    volume_spike: "oklch(0.78 0.17 75)",
    node_failure: "oklch(0.66 0.22 25)",
    dq_breach: "oklch(0.7 0.18 295)",
    dist_drift: "oklch(0.72 0.14 230)",
    latency_spike: "oklch(0.78 0.17 160)",
    model_drift: "oklch(0.65 0.13 30)",
  };

  const signalCards = [
    { label: "Data Freshness", value: data.signals.freshness, hint: "since last batch" },
    { label: "Volume Consistency", value: data.signals.volume, hint: "EWMA z-band" },
    { label: "Schema Integrity", value: data.signals.schema, hint: "vs registry" },
    { label: "Distribution Health", value: data.signals.distribution, hint: "KL divergence" },
    { label: "Lineage Completeness", value: data.signals.lineage, hint: "node coverage" },
  ];

  return (
    <main className="mx-auto max-w-[1500px] space-y-5 px-6 py-6">
      <PageHeader
        title="ML observability"
        subtitle="Anomaly detection, root cause classification, and multi-dimensional signal health"
        right={<LiveBadge />}
      />

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <SectionCard
          title="Anomaly confidence score"
          subtitle="Combined IForest + LSTM · threshold 0.75"
          contentClassName="p-3"
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer>
              <LineChart data={data.confidence} margin={{ top: 12, right: 16, bottom: 0, left: -8 }}>
                <CartesianGrid stroke="oklch(0.4 0.05 200 / 18%)" vertical={false} />
                <XAxis dataKey="t" tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 10 }} />
                <YAxis domain={[0, 1]} tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    background: "oklch(0.21 0.035 222)",
                    border: "1px solid oklch(0.32 0.04 215 / 60%)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "oklch(0.96 0.02 170)",
                  }}
                />
                <ReferenceArea y1={0.75} y2={1} fill="oklch(0.66 0.22 25)" fillOpacity={0.08} />
                <ReferenceLine y={0.75} stroke="oklch(0.66 0.22 25)" strokeDasharray="4 4" label={{ value: "Threshold 0.75", fill: "oklch(0.66 0.22 25)", fontSize: 10, position: "insideTopRight" }} />
                <Line type="monotone" dataKey="score" stroke="oklch(0.82 0.18 168)" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Root cause classifier" subtitle="Probabilities per failure class">
          <div className="h-[280px] w-full">
            <ResponsiveContainer>
              <BarChart data={causeData} layout="vertical" margin={{ top: 8, right: 24, bottom: 0, left: 8 }}>
                <CartesianGrid stroke="oklch(0.4 0.05 200 / 12%)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 10 }} unit="%" />
                <YAxis type="category" dataKey="name" tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 11 }} width={140} />
                <Tooltip
                  cursor={{ fill: "oklch(0.4 0.05 200 / 8%)" }}
                  contentStyle={{
                    background: "oklch(0.21 0.035 222)",
                    border: "1px solid oklch(0.32 0.04 215 / 60%)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "oklch(0.96 0.02 170)",
                  }}
                  formatter={(v: number) => [`${v.toFixed(1)}%`, "Probability"]}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={18} isAnimationActive={false}>
                  {causeData.map((c) => (
                    <Cell key={c.key} fill={causeColors[c.key]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </section>

      {/* Healing strategy selected */}
      <SectionCard title="Healing strategy selected" subtitle="Autonomous policy resolution">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <StrategyMeta icon={<Sigma className="h-4 w-4" />} label="Top root cause" value={top?.name ?? "—"} />
          <StrategyMeta icon={<Clock className="h-4 w-4" />} label="Confidence" value={`${top?.value.toFixed(1)}%`} tone="success" />
          <StrategyMeta icon={<GitBranch className="h-4 w-4" />} label="Estimated recovery" value="~ 92s" tone="info" />
          <StrategyMeta icon={<Database className="h-4 w-4" />} label="Policy file" value="policies/schema_v3.yaml" mono />
        </div>
      </SectionCard>

      <section>
        <div className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          <Boxes className="h-3.5 w-3.5" /> Multi-dimensional observability status
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {signalCards.map((s) => (
            <SignalCard key={s.label} {...s} />
          ))}
        </div>
      </section>

      <FooterStrip />
    </main>
  );
}

function SignalCard({ label, value, hint }: { label: string; value: number; hint: string }) {
  const pct = Math.max(0, Math.min(1, value));
  const tone = pct > 0.85 ? "success" : pct > 0.65 ? "warn" : "danger";
  const colorClass =
    tone === "success"
      ? "text-[color:var(--color-success)]"
      : tone === "warn"
        ? "text-[color:var(--color-warning)]"
        : "text-[color:var(--color-destructive)]";
  const barColor =
    tone === "success"
      ? "oklch(0.78 0.17 160)"
      : tone === "warn"
        ? "oklch(0.78 0.17 75)"
        : "oklch(0.66 0.22 25)";
  return (
    <div className="surface-card p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {label}
          </div>
          <div className={cn("mt-2 font-mono text-2xl font-semibold", colorClass)}>
            {(pct * 100).toFixed(1)}%
          </div>
        </div>
        <span className={cn("pulse-dot mt-1 inline-block h-2 w-2 rounded-full", colorClass)}>
          <span className="block h-full w-full rounded-full bg-current" />
        </span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct * 100}%`, background: barColor }} />
      </div>
      <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
    </div>
  );
}

function StrategyMeta({
  icon,
  label,
  value,
  tone,
  mono,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: "success" | "info";
  mono?: boolean;
}) {
  const toneClass =
    tone === "success"
      ? "text-[color:var(--color-success)]"
      : tone === "info"
        ? "text-[color:var(--color-info)]"
        : "text-foreground";
  return (
    <div className="rounded-md border border-border/50 bg-surface-elevated/40 p-3">
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {icon} {label}
      </div>
      <div className={cn("mt-1.5 text-base", toneClass, mono && "font-mono text-sm")}>
        {value}
      </div>
    </div>
  );
}
