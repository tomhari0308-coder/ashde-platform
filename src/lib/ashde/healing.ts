import type { HealingAction, HealingResult, RootCause } from "./types";

export interface HealingPolicy {
  cause: RootCause;
  action: HealingAction;
  baseSuccess: number; // 0..1
  baseMttrSec: number;
}

export const DEFAULT_POLICIES: HealingPolicy[] = [
  { cause: "schema_drift", action: "schema_reconcile", baseSuccess: 0.94, baseMttrSec: 95 },
  { cause: "volume_spike", action: "auto_scale_compute", baseSuccess: 0.96, baseMttrSec: 70 },
  { cause: "node_failure", action: "restart_node", baseSuccess: 0.9, baseMttrSec: 130 },
  { cause: "dq_breach", action: "quarantine_data", baseSuccess: 0.97, baseMttrSec: 55 },
  { cause: "latency_spike", action: "reroute_pipeline", baseSuccess: 0.92, baseMttrSec: 110 },
  { cause: "dist_drift", action: "trigger_retraining", baseSuccess: 0.88, baseMttrSec: 180 },
  { cause: "model_drift", action: "trigger_retraining", baseSuccess: 0.86, baseMttrSec: 200 },
];

export interface HealConfig {
  confidenceThreshold: number; // safety threshold
  policies: HealingPolicy[];
}

export function defaultHealConfig(): HealConfig {
  return { confidenceThreshold: 0.65, policies: [...DEFAULT_POLICIES] };
}

export function heal(
  ts: number,
  cause: RootCause,
  confidence: number,
  cfg: HealConfig,
  rng: () => number,
): HealingResult {
  const policy =
    cfg.policies.find((p) => p.cause === cause) ?? cfg.policies[0];

  if (confidence < cfg.confidenceThreshold) {
    return {
      ts,
      cause,
      action: policy.action,
      confidence,
      success: false,
      mttrSec: 0,
      blocked: true,
      reason: `Confidence ${confidence.toFixed(2)} below safety threshold ${cfg.confidenceThreshold}`,
    };
  }

  const success = rng() < policy.baseSuccess;
  const jitter = 0.7 + rng() * 0.6;
  const mttrSec = Math.round(policy.baseMttrSec * jitter);
  return { ts, cause, action: policy.action, confidence, success, mttrSec };
}
