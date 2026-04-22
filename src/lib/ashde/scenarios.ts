import type { PipelineMetric, ScenarioId } from "./types";
import { gaussian, makeRng } from "./observability";

export const SCENARIOS: ScenarioId[] = [
  { id: "schema_drift", label: "Schema Drift" },
  { id: "volume_spike", label: "Volume Spike" },
  { id: "node_failure", label: "Node Failure" },
  { id: "dq_breach", label: "DQ Breach" },
  { id: "dist_drift", label: "Distribution Drift" },
  { id: "latency_spike", label: "Latency Spike" },
  { id: "model_drift", label: "Model Drift" },
];

export interface BaselineProfile {
  rowCount: number;
  latencyMs: number;
  meanValue: number;
  stdValue: number;
  schemaHash: string;
  lineageNodesExpected: number;
}

export function defaultBaseline(): BaselineProfile {
  return {
    rowCount: 1200,
    latencyMs: 420,
    meanValue: 100,
    stdValue: 14,
    schemaHash: "v1.4.2-orders",
    lineageNodesExpected: 6,
  };
}

export function generateMetric(
  ts: number,
  baseline: BaselineProfile,
  rng: () => number,
  scenario?: ScenarioId["id"],
): PipelineMetric {
  let m: PipelineMetric = {
    ts,
    rowCount: Math.max(0, Math.round(gaussian(rng, baseline.rowCount, baseline.rowCount * 0.05))),
    schemaHash: baseline.schemaHash,
    latencyMs: Math.max(50, Math.round(gaussian(rng, baseline.latencyMs, baseline.latencyMs * 0.1))),
    nullRate: Math.max(0, gaussian(rng, 0.005, 0.003)),
    meanValue: gaussian(rng, baseline.meanValue, baseline.stdValue * 0.2),
    stdValue: Math.max(1, gaussian(rng, baseline.stdValue, 1.5)),
    upstreamHealthy: 1,
    lineageNodesSeen: baseline.lineageNodesExpected,
    lineageNodesExpected: baseline.lineageNodesExpected,
  };

  if (!scenario) return m;

  switch (scenario) {
    case "schema_drift":
      m = { ...m, schemaHash: "v1.5.0-orders-breaking" };
      break;
    case "volume_spike":
      m = { ...m, rowCount: Math.round(baseline.rowCount * (3 + rng() * 2)) };
      break;
    case "node_failure":
      m = {
        ...m,
        upstreamHealthy: 0.1,
        lineageNodesSeen: Math.max(1, baseline.lineageNodesExpected - 3),
        rowCount: Math.round(baseline.rowCount * 0.2),
      };
      break;
    case "dq_breach":
      m = { ...m, nullRate: 0.18 + rng() * 0.1 };
      break;
    case "dist_drift":
      m = {
        ...m,
        meanValue: baseline.meanValue + baseline.stdValue * (3 + rng()),
        stdValue: baseline.stdValue * (1.8 + rng()),
      };
      break;
    case "latency_spike":
      m = { ...m, latencyMs: Math.round(baseline.latencyMs * (5 + rng() * 3)) };
      break;
    case "model_drift":
      m = {
        ...m,
        meanValue: baseline.meanValue + baseline.stdValue * 1.6,
        stdValue: baseline.stdValue * 1.3,
        nullRate: 0.04,
      };
      break;
  }
  return m;
}

export function makePipelineRng(pipelineId: string) {
  let h = 2166136261;
  for (let i = 0; i < pipelineId.length; i++) {
    h ^= pipelineId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return makeRng(Math.abs(h) || 1);
}
