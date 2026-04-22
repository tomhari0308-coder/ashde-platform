// Shared simulated data hook for all dashboard pages.
// Generates realistic time-series, healing events, model stats, and KPIs
// without using ML libraries — pure deterministic-ish simulation.

import { useEffect, useMemo, useState } from "react";

export type Severity = "INFO" | "HEAL" | "SCALE" | "SUCCESS" | "WARN" | "EXEC" | "PROG";

export interface HealthPoint {
  t: number; // minute index 0..59
  latency: number; // ms
  throughput: number; // k rows/s
  errorRate: number; // %
  anomaly?: boolean;
}

export interface PipelineStatus {
  id: string;
  name: string;
  status: "healthy" | "degraded" | "incident";
  qps: number;
  region: string;
}

export interface HealingLogEntry {
  id: string;
  ts: number;
  level: Severity;
  pipeline: string;
  message: string;
}

export interface ConfidencePoint {
  t: number;
  score: number;
}

export type RootCauseKey =
  | "schema_drift"
  | "volume_spike"
  | "node_failure"
  | "dq_breach"
  | "dist_drift"
  | "latency_spike"
  | "model_drift";

export const ROOT_CAUSE_LABELS: Record<RootCauseKey, string> = {
  schema_drift: "Schema Drift",
  volume_spike: "Volume Spike",
  node_failure: "Node Failure",
  dq_breach: "DQ Breach",
  dist_drift: "Distribution Drift",
  latency_spike: "Latency Spike",
  model_drift: "Model Drift",
};

const PIPELINES_SEED: PipelineStatus[] = [
  { id: "kafka-ingest-01", name: "kafka-ingest-01", status: "healthy", qps: 18420, region: "us-east-1" },
  { id: "spark-transform", name: "spark-transform", status: "degraded", qps: 4200, region: "us-east-1" },
  { id: "delta-writer-A", name: "delta-writer-A", status: "healthy", qps: 9800, region: "eu-west-1" },
  { id: "ml-feature-eng", name: "ml-feature-eng", status: "incident", qps: 1320, region: "us-west-2" },
  { id: "lakehouse-sync", name: "lakehouse-sync", status: "healthy", qps: 6200, region: "ap-south-1" },
  { id: "cdc-stream-02", name: "cdc-stream-02", status: "healthy", qps: 11200, region: "us-east-1" },
];

const LOG_TEMPLATES: { level: Severity; tmpl: (p: string) => string }[] = [
  { level: "INFO", tmpl: (p) => `[${p}] heartbeat ok · 5D signal nominal` },
  { level: "INFO", tmpl: (p) => `[${p}] schema_hash=v1.4.2 lineage=6/6 freshness=0.98` },
  { level: "WARN", tmpl: (p) => `[${p}] volume_deviation=0.71 z-score above EWMA band` },
  { level: "HEAL", tmpl: (p) => `[${p}] anomaly confirmed · invoking auto_scale_compute` },
  { level: "SCALE", tmpl: (p) => `[${p}] worker pool 8 → 16 (+100%) · cooldown 90s` },
  { level: "EXEC", tmpl: (p) => `[${p}] schema_reconcile dry-run · 2 columns added · safe` },
  { level: "PROG", tmpl: (p) => `[${p}] healing 60% · re-validation in progress` },
  { level: "SUCCESS", tmpl: (p) => `[${p}] pipeline restored · MTTR 92s · model partial_fit applied` },
];

let logCounter = 0;

function nextLog(now: number): HealingLogEntry {
  const tmpl = LOG_TEMPLATES[Math.floor(Math.random() * LOG_TEMPLATES.length)]!;
  const pipeline =
    PIPELINES_SEED[Math.floor(Math.random() * PIPELINES_SEED.length)]!.name;
  logCounter += 1;
  return {
    id: `log-${now}-${logCounter}`,
    ts: now,
    level: tmpl.level,
    pipeline,
    message: tmpl.tmpl(pipeline),
  };
}

function buildHealthSeries(): HealthPoint[] {
  const out: HealthPoint[] = [];
  const anomalyAt = 42;
  for (let t = 0; t < 60; t++) {
    const wave = Math.sin(t / 7) * 18;
    const noise = (Math.sin(t * 1.3) + Math.cos(t * 0.6)) * 6;
    let latency = 280 + wave + noise + (t > anomalyAt && t < anomalyAt + 5 ? 220 : 0);
    let throughput = 18 + Math.sin(t / 5) * 2 + (t > anomalyAt && t < anomalyAt + 6 ? -8 : 0);
    let errorRate = 0.4 + Math.abs(Math.sin(t / 9)) * 0.3 + (t > anomalyAt && t < anomalyAt + 5 ? 4.2 : 0);
    out.push({
      t,
      latency: Math.max(80, Math.round(latency)),
      throughput: Math.max(2, +throughput.toFixed(1)),
      errorRate: +errorRate.toFixed(2),
      anomaly: t === anomalyAt,
    });
  }
  return out;
}

function buildConfidenceSeries(): ConfidencePoint[] {
  const out: ConfidencePoint[] = [];
  for (let t = 0; t < 60; t++) {
    let s = 0.18 + Math.abs(Math.sin(t / 8)) * 0.15 + Math.random() * 0.06;
    if (t >= 38 && t <= 46) s = 0.78 + Math.sin((t - 38) / 4) * 0.12;
    out.push({ t, score: Math.min(0.98, +s.toFixed(3)) });
  }
  return out;
}

function buildSuccessRate30d(): { day: number; rate: number; retrain?: boolean }[] {
  const out: { day: number; rate: number; retrain?: boolean }[] = [];
  for (let d = 1; d <= 30; d++) {
    const base = 0.78 + (d / 30) * 0.18; // trending up
    const wobble = Math.sin(d / 3) * 0.02;
    const retrain = d === 7 || d === 14 || d === 21;
    out.push({ day: d, rate: +(base + wobble).toFixed(3), retrain });
  }
  return out;
}

export interface DashboardData {
  hydrated: boolean;
  now: number;
  pipelines: PipelineStatus[];
  health: HealthPoint[];
  logs: HealingLogEntry[];
  confidence: ConfidencePoint[];
  rootCause: Record<RootCauseKey, number>;
  signals: {
    freshness: number;
    volume: number;
    schema: number;
    distribution: number;
    lineage: number;
  };
  kpis: {
    mttd: number; // sec
    mttr: number; // sec
    healingSuccess: number; // 0..1
    falsePositive: number; // 0..1
    availability: number; // 0..1
    dqCompliance: number; // 0..1
  };
  healingStats30d: {
    totalIncidents: number;
    autoResolved: number;
    escalated: number;
    successRate: number;
    avgMttr: number;
    avgMttd: number;
    modelUpdates: number;
    falsePositives: number;
  };
  successSeries: { day: number; rate: number; retrain?: boolean }[];
  modelTable: {
    metric: string;
    d1: string;
    d15: string;
    d30: string;
  }[];
  resourceOptimization: {
    cpuReductionPct: number;
    memoryReductionPct: number;
    pipelineSpeedupPct: number;
    cpuNow: number;
    memNow: number;
  };
}

export function useDashboardData(): DashboardData {
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState<number>(0);
  const [logs, setLogs] = useState<HealingLogEntry[]>([]);
  const [pipelines, setPipelines] = useState<PipelineStatus[]>(PIPELINES_SEED);
  const [confidence, setConfidence] = useState<ConfidencePoint[]>([]);
  const [rootCause, setRootCause] = useState<Record<RootCauseKey, number>>({
    schema_drift: 0.42,
    volume_spike: 0.27,
    node_failure: 0.14,
    dq_breach: 0.09,
    dist_drift: 0.05,
    latency_spike: 0.02,
    model_drift: 0.01,
  });
  const [tick, setTick] = useState(0);

  // Mount on client only, then start interval
  useEffect(() => {
    setHydrated(true);
    const t0 = Date.now();
    setNow(t0);
    setConfidence(buildConfidenceSeries());

    // Seed initial logs
    const seed: HealingLogEntry[] = [];
    for (let i = 0; i < 10; i++) seed.push(nextLog(t0 - (10 - i) * 4000));
    setLogs(seed);

    const id = window.setInterval(() => {
      const ts = Date.now();
      setNow(ts);
      setTick((x) => x + 1);
      setLogs((prev) => [nextLog(ts), ...prev].slice(0, 40));

      // Drift confidence
      setConfidence((prev) => {
        const last = prev[prev.length - 1]?.score ?? 0.3;
        const drift = (Math.random() - 0.5) * 0.06;
        const next = Math.max(0.05, Math.min(0.97, last + drift));
        return [...prev.slice(-59), { t: (prev[prev.length - 1]?.t ?? 0) + 1, score: +next.toFixed(3) }];
      });

      // Wobble pipeline statuses occasionally
      if (Math.random() < 0.15) {
        setPipelines((prev) =>
          prev.map((p) => {
            if (Math.random() < 0.2) {
              const order: PipelineStatus["status"][] = ["healthy", "degraded", "incident"];
              const next = order[Math.floor(Math.random() * order.length)]!;
              return { ...p, status: next, qps: Math.max(200, Math.round(p.qps * (0.85 + Math.random() * 0.3))) };
            }
            return p;
          }),
        );
      }

      // Slight root-cause re-normalization
      setRootCause((prev) => {
        const keys = Object.keys(prev) as RootCauseKey[];
        const noised = Object.fromEntries(
          keys.map((k) => [k, Math.max(0.005, prev[k] + (Math.random() - 0.5) * 0.04)]),
        ) as Record<RootCauseKey, number>;
        const sum = keys.reduce((s, k) => s + noised[k], 0);
        return Object.fromEntries(keys.map((k) => [k, noised[k] / sum])) as Record<RootCauseKey, number>;
      });
    }, 1800);

    return () => window.clearInterval(id);
  }, []);

  const health = useMemo(() => buildHealthSeries(), []);
  const successSeries = useMemo(() => buildSuccessRate30d(), []);

  const kpis = useMemo(
    () => ({
      mttd: 84 + Math.round(Math.sin(tick / 4) * 6),
      mttr: 142 + Math.round(Math.cos(tick / 6) * 12),
      healingSuccess: 0.962,
      falsePositive: 0.018,
      availability: 0.9994,
      dqCompliance: 0.991,
    }),
    [tick],
  );

  const healingStats30d = useMemo(
    () => ({
      totalIncidents: 1284,
      autoResolved: 1227,
      escalated: 57,
      successRate: 0.955,
      avgMttr: 138,
      avgMttd: 81,
      modelUpdates: 432,
      falsePositives: 23,
    }),
    [],
  );

  const modelTable = useMemo(
    () => [
      { metric: "Precision", d1: "0.812", d15: "0.901", d30: "0.948" },
      { metric: "Recall", d1: "0.776", d15: "0.882", d30: "0.931" },
      { metric: "F1 Score", d1: "0.794", d15: "0.892", d30: "0.939" },
      { metric: "MTTR (s)", d1: "248", d15: "172", d30: "138" },
    ],
    [],
  );

  const resourceOptimization = useMemo(
    () => ({
      cpuReductionPct: 28,
      memoryReductionPct: 22,
      pipelineSpeedupPct: 41,
      cpuNow: 46 + Math.round(Math.sin(tick / 5) * 4),
      memNow: 58 + Math.round(Math.cos(tick / 7) * 3),
    }),
    [tick],
  );

  const signals = useMemo(
    () => ({
      freshness: 0.97 - Math.abs(Math.sin(tick / 8)) * 0.05,
      volume: 0.84 + Math.sin(tick / 6) * 0.06,
      schema: 1,
      distribution: 0.72 + Math.cos(tick / 9) * 0.08,
      lineage: 0.95,
    }),
    [tick],
  );

  return {
    hydrated,
    now,
    pipelines,
    health,
    logs,
    confidence,
    rootCause,
    signals,
    kpis,
    healingStats30d,
    successSeries,
    modelTable,
    resourceOptimization,
  };
}

export function fmtTime(ts: number) {
  if (!ts) return "--:--:--";
  return new Date(ts).toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
