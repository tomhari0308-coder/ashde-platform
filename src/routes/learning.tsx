import { createFileRoute } from "@tanstack/react-router";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Brain, Cpu, Gauge, MemoryStick, Sparkles, TimerReset } from "lucide-react";
import { useDashboardData } from "@/lib/ashde/dashboard-data";
import { SectionCard } from "@/components/ashde/SectionCard";
import { FooterStrip, LiveBadge, PageHeader } from "./monitoring";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/learning")({
  head: () => ({
    meta: [
      { title: "Online Learning · ASHDE" },
      {
        name: "description",
        content: "30-day healing success trend, model performance, and resource optimization.",
      },
      { property: "og:title", content: "Online Learning · ASHDE" },
      {
        property: "og:description",
        content: "Online learning, model performance, and resource optimization.",
      },
    ],
  }),
  component: LearningPage,
});

const MODELS = [
  {
    name: "Isolation Forest",
    role: "Outlier scoring",
    desc: "Tree-based unsupervised detector, weight 0.4 in the ensemble. Robust to seasonality.",
    color: "oklch(0.82 0.18 168)",
  },
  {
    name: "LSTM",
    role: "Sequence anomaly",
    desc: "Recurrent net captures temporal persistence. Weight 0.6 in the combined score.",
    color: "oklch(0.72 0.14 230)",
  },
  {
    name: "Random Forest",
    role: "Root cause classifier",
    desc: "Bagged trees mapping the 5D signal vector to seven failure classes.",
    color: "oklch(0.78 0.17 75)",
  },
  {
    name: "SGDClassifier",
    role: "Online learner",
    desc: "partial_fit() updates after each healing event. Blended with the heuristic prior.",
    color: "oklch(0.7 0.18 295)",
  },
];

function LearningPage() {
  const data = useDashboardData();

  return (
    <main className="mx-auto max-w-[1500px] space-y-5 px-6 py-6">
      <PageHeader
        title="Online learning & performance"
        subtitle="Model improvement, retraining cadence, and platform efficiency"
        right={<LiveBadge />}
      />

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
        <SectionCard
          title="Healing success rate · 30d"
          subtitle="Trending upward · retraining at day 7, 14, 21"
          contentClassName="p-3"
        >
          <div className="h-[300px] w-full">
            <ResponsiveContainer>
              <LineChart data={data.successSeries} margin={{ top: 16, right: 24, bottom: 0, left: -8 }}>
                <CartesianGrid stroke="oklch(0.4 0.05 200 / 18%)" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 10 }} />
                <YAxis
                  domain={[0.7, 1]}
                  tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                  tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{
                    background: "oklch(0.21 0.035 222)",
                    border: "1px solid oklch(0.32 0.04 215 / 60%)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "oklch(0.96 0.02 170)",
                  }}
                  formatter={(v: number) => [`${(v * 100).toFixed(1)}%`, "Success rate"]}
                />
                {[7, 14, 21].map((d) => (
                  <ReferenceLine
                    key={d}
                    x={d}
                    stroke="oklch(0.7 0.18 295)"
                    strokeDasharray="3 3"
                    label={{ value: `Retrain · D${d}`, fill: "oklch(0.7 0.18 295)", fontSize: 10, position: "top" }}
                  />
                ))}
                <Line
                  type="monotone"
                  dataKey="rate"
                  stroke="oklch(0.78 0.17 160)"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "oklch(0.78 0.17 160)" }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Model performance" subtitle="Train vs runtime metrics">
            <div className="overflow-x-auto">
              <table className="w-full font-mono text-xs">
                <thead>
                  <tr className="border-b border-border/60 text-muted-foreground">
                    <th className="py-2 pr-3 text-left font-normal">Metric</th>
                    <th className="py-2 pr-3 text-right font-normal">Day 1</th>
                    <th className="py-2 pr-3 text-right font-normal">Day 15</th>
                    <th className="py-2 pr-3 text-right font-normal">Day 30</th>
                  </tr>
                </thead>
                <tbody>
                  {data.modelTable.map((r) => (
                    <tr key={r.metric} className="border-b border-border/30 last:border-0">
                      <td className="py-2 pr-3 text-foreground">{r.metric}</td>
                      <td className="py-2 pr-3 text-right text-muted-foreground">{r.d1}</td>
                      <td className="py-2 pr-3 text-right text-foreground">{r.d15}</td>
                      <td className="py-2 pr-3 text-right text-[color:var(--color-success)]">{r.d30}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <SectionCard title="Resource optimization" subtitle="Vs baseline (pre-ASHDE)">
            <Bar
              icon={<Cpu className="h-3.5 w-3.5" />}
              label="CPU utilization"
              now={data.resourceOptimization.cpuNow}
              reduction={data.resourceOptimization.cpuReductionPct}
            />
            <Bar
              icon={<MemoryStick className="h-3.5 w-3.5" />}
              label="Memory utilization"
              now={data.resourceOptimization.memNow}
              reduction={data.resourceOptimization.memoryReductionPct}
            />
            <Bar
              icon={<TimerReset className="h-3.5 w-3.5" />}
              label="Pipeline exec time"
              now={100 - data.resourceOptimization.pipelineSpeedupPct}
              reduction={data.resourceOptimization.pipelineSpeedupPct}
              successTone
            />
          </SectionCard>
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          <Brain className="h-3.5 w-3.5" /> ML model stack
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {MODELS.map((m) => (
            <div key={m.name} className="surface-card relative overflow-hidden p-4">
              <div className="absolute inset-x-0 top-0 h-[2px]" style={{ background: m.color }} />
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <div className="font-mono text-sm text-foreground">{m.name}</div>
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                {m.role}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{m.desc}</p>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded border border-border/60 bg-surface-elevated/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                <Gauge className="h-3 w-3" /> healthy · partial_fit ok
              </div>
            </div>
          ))}
        </div>
      </section>

      <FooterStrip />
    </main>
  );
}

function Bar({
  icon,
  label,
  now,
  reduction,
  successTone,
}: {
  icon: React.ReactNode;
  label: string;
  now: number;
  reduction: number;
  successTone?: boolean;
}) {
  return (
    <div className="mb-3 last:mb-0">
      <div className="mb-1 flex items-center justify-between font-mono text-xs">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          {icon} {label}
        </span>
        <span className={cn("text-[color:var(--color-success)]")}>
          ▼ {reduction}% {successTone ? "faster" : "vs baseline"}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${Math.max(8, now)}%`,
            background: successTone
              ? "linear-gradient(90deg, oklch(0.78 0.17 160), oklch(0.82 0.18 168))"
              : "linear-gradient(90deg, oklch(0.72 0.14 230), oklch(0.82 0.18 168))",
          }}
        />
      </div>
      <div className="mt-1 font-mono text-[10px] text-muted-foreground">
        Current: {now}{successTone ? "% of baseline" : "%"}
      </div>
    </div>
  );
}
