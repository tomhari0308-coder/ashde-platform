export type RootCause =
  | "schema_drift"
  | "volume_spike"
  | "node_failure"
  | "dq_breach"
  | "latency_spike"
  | "dist_drift"
  | "model_drift";

export const ROOT_CAUSES: RootCause[] = [
  "schema_drift",
  "volume_spike",
  "node_failure",
  "dq_breach",
  "latency_spike",
  "dist_drift",
  "model_drift",
];

export const ROOT_CAUSE_LABELS: Record<RootCause, string> = {
  schema_drift: "Schema Drift",
  volume_spike: "Volume Spike",
  node_failure: "Node Failure",
  dq_breach: "DQ Contract Breach",
  latency_spike: "Latency Spike",
  dist_drift: "Distribution Drift",
  model_drift: "Model Drift",
};

export interface PipelineMetric {
  ts: number;
  rowCount: number;
  schemaHash: string;
  latencyMs: number;
  nullRate: number;
  meanValue: number;
  stdValue: number;
  upstreamHealthy: number; // 0..1
  lineageNodesSeen: number;
  lineageNodesExpected: number;
}

export interface SignalVector {
  freshness_score: number;
  volume_deviation: number;
  schema_drift_score: number;
  distribution_kl_div: number;
  lineage_completeness: number;
}

export interface Detection {
  ts: number;
  iforest: number; // 0..1
  lstm: number; // 0..1
  combined: number; // 0..1
  isAnomaly: boolean;
  rootCauseProbs: Record<RootCause, number>;
  topCause: RootCause;
  signal: SignalVector;
}

export type HealingAction =
  | "auto_scale_compute"
  | "schema_reconcile"
  | "reroute_pipeline"
  | "quarantine_data"
  | "trigger_retraining"
  | "restart_node"
  | "throttle_ingest";

export const ACTION_LABELS: Record<HealingAction, string> = {
  auto_scale_compute: "Auto-scale compute",
  schema_reconcile: "Schema reconciliation",
  reroute_pipeline: "Reroute pipeline",
  quarantine_data: "Quarantine batch",
  trigger_retraining: "Trigger retraining",
  restart_node: "Restart node",
  throttle_ingest: "Throttle ingest",
};

export interface HealingResult {
  ts: number;
  cause: RootCause;
  action: HealingAction;
  confidence: number;
  success: boolean;
  mttrSec: number;
  blocked?: boolean;
  reason?: string;
}

export interface DqRule {
  id: string;
  field: "rowCount" | "nullRate" | "meanValue" | "schemaHash" | "latencyMs";
  type: "not_null" | "value_range" | "unique" | "accepted_values" | "row_count_min";
  min?: number;
  max?: number;
  values?: string[];
}

export interface DqResult {
  passed: boolean;
  failures: { rule: DqRule; reason: string }[];
}

export interface Incident {
  id: string;
  pipelineId: string;
  startTs: number;
  endTs?: number;
  cause: RootCause;
  action: HealingAction;
  resolved: boolean;
  mttrSec: number;
  confidence: number;
  scenarioLabel?: string;
}

export interface Pipeline {
  id: string;
  name: string;
  domain: string;
}

export interface ScenarioId {
  id:
    | "schema_drift"
    | "volume_spike"
    | "node_failure"
    | "dq_breach"
    | "dist_drift"
    | "latency_spike"
    | "model_drift";
  label: string;
}
