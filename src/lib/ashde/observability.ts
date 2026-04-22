import type {
  Detection,
  PipelineMetric,
  RootCause,
  SignalVector,
} from "./types";
import { ROOT_CAUSES } from "./types";

// Mulberry32 deterministic PRNG so demos are stable per pipeline.
export function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rng: () => number, mu = 0, sigma = 1) {
  // Box-Muller
  const u1 = Math.max(rng(), 1e-9);
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mu + sigma * z;
}

export function clamp01(x: number) {
  return Math.max(0, Math.min(1, x));
}

export function ewma(prev: number, value: number, alpha = 0.25) {
  return alpha * value + (1 - alpha) * prev;
}

// ---------- Observability: 5D signal vector ----------

export interface ObservabilityState {
  ewmaCount: number;
  ewmaCountVar: number;
  baselineSchemaHash: string;
  baselineHist: number[]; // distribution baseline
  lastTs: number;
}

export function initObservabilityState(seed: PipelineMetric): ObservabilityState {
  return {
    ewmaCount: seed.rowCount,
    ewmaCountVar: Math.max(1, seed.rowCount * 0.1) ** 2,
    baselineSchemaHash: seed.schemaHash,
    baselineHist: gaussianHistogram(seed.meanValue, seed.stdValue),
    lastTs: seed.ts,
  };
}

function gaussianHistogram(mu: number, sigma: number, bins = 12) {
  const h: number[] = new Array(bins).fill(0);
  const lo = mu - 3 * Math.max(sigma, 1e-6);
  const hi = mu + 3 * Math.max(sigma, 1e-6);
  const step = (hi - lo) / bins;
  for (let i = 0; i < bins; i++) {
    const x = lo + (i + 0.5) * step;
    const z = (x - mu) / Math.max(sigma, 1e-6);
    h[i] = Math.exp(-0.5 * z * z);
  }
  const s = h.reduce((a, b) => a + b, 0) || 1;
  return h.map((v) => v / s);
}

function klDivergence(p: number[], q: number[]) {
  let kl = 0;
  for (let i = 0; i < p.length; i++) {
    const pi = Math.max(p[i], 1e-9);
    const qi = Math.max(q[i], 1e-9);
    kl += pi * Math.log(pi / qi);
  }
  return Math.max(0, kl);
}

export function computeSignal(
  m: PipelineMetric,
  state: ObservabilityState,
  expectedIntervalMs: number,
): { signal: SignalVector; nextState: ObservabilityState } {
  const dt = m.ts - state.lastTs;
  const freshness = clamp01(1 - Math.max(0, dt - expectedIntervalMs) / (expectedIntervalMs * 4));

  const std = Math.sqrt(state.ewmaCountVar);
  const z = Math.abs(m.rowCount - state.ewmaCount) / Math.max(std, 1);
  const volume_deviation = clamp01(z / 6);

  const schema_drift_score = m.schemaHash === state.baselineSchemaHash ? 0 : 1;

  const currentHist = gaussianHistogram(m.meanValue, m.stdValue);
  const kl = klDivergence(currentHist, state.baselineHist);
  const distribution_kl_div = clamp01(kl / 1.5);

  const lineage_completeness =
    m.lineageNodesExpected > 0 ? clamp01(m.lineageNodesSeen / m.lineageNodesExpected) : 1;

  const newMean = ewma(state.ewmaCount, m.rowCount, 0.2);
  const newVar = ewma(state.ewmaCountVar, (m.rowCount - newMean) ** 2, 0.2);

  return {
    signal: {
      freshness_score: freshness,
      volume_deviation,
      schema_drift_score,
      distribution_kl_div,
      lineage_completeness,
    },
    nextState: {
      ewmaCount: newMean,
      ewmaCountVar: newVar,
      baselineSchemaHash: state.baselineSchemaHash,
      baselineHist: state.baselineHist,
      lastTs: m.ts,
    },
  };
}

// ---------- Anomaly detection (IF + LSTM blend, simulated) ----------

// "Isolation Forest"-style score: distance from a moving median across signal dims.
export function isolationForestScore(signal: SignalVector): number {
  const v = [
    1 - signal.freshness_score,
    signal.volume_deviation,
    signal.schema_drift_score,
    signal.distribution_kl_div,
    1 - signal.lineage_completeness,
  ];
  // average of top-2 deviations — flags outliers along any axis
  const sorted = [...v].sort((a, b) => b - a);
  return clamp01((sorted[0] + sorted[1]) / 2);
}

// "LSTM"-style score: temporal smoothing — anomalies that persist score higher.
export class LstmLikeScorer {
  private hidden = 0;
  private last = 0;
  score(signalScore: number, latencyMs: number, baselineLatency: number) {
    const latencyTerm = clamp01((latencyMs - baselineLatency) / (baselineLatency * 4));
    const x = 0.7 * signalScore + 0.3 * latencyTerm;
    this.hidden = 0.6 * this.hidden + 0.4 * x;
    const persistence = Math.min(1, Math.abs(this.hidden - this.last) * 2 + this.hidden);
    this.last = this.hidden;
    return clamp01(persistence);
  }
}

export interface DetectorConfig {
  threshold: number; // anomaly threshold for combined score
  baselineLatencyMs: number;
}

export function combineScores(iforest: number, lstm: number) {
  return clamp01(0.4 * iforest + 0.6 * lstm);
}

// Heuristic root-cause classifier (acts as "prior" before online learning).
export function classifyRootCause(
  signal: SignalVector,
  metric: PipelineMetric,
  baselineLatencyMs: number,
): Record<RootCause, number> {
  const probs: Record<RootCause, number> = {
    schema_drift: signal.schema_drift_score * 1.0,
    volume_spike: signal.volume_deviation * 1.0,
    node_failure: (1 - signal.lineage_completeness) * 0.85 + (1 - metric.upstreamHealthy) * 0.4,
    dq_breach: clamp01(metric.nullRate * 4),
    latency_spike: clamp01((metric.latencyMs - baselineLatencyMs) / (baselineLatencyMs * 3)),
    dist_drift: signal.distribution_kl_div * 0.95,
    model_drift: clamp01(signal.distribution_kl_div * 0.4 + (1 - signal.freshness_score) * 0.3),
  };
  // softmax-ish normalization
  const total = ROOT_CAUSES.reduce((s, k) => s + Math.exp(probs[k] * 2.5), 0);
  ROOT_CAUSES.forEach((k) => {
    probs[k] = Math.exp(probs[k] * 2.5) / total;
  });
  return probs;
}

export function topCause(probs: Record<RootCause, number>): RootCause {
  return ROOT_CAUSES.reduce((best, k) => (probs[k] > probs[best] ? k : best), ROOT_CAUSES[0]);
}

export function detect(
  metric: PipelineMetric,
  signal: SignalVector,
  scorer: LstmLikeScorer,
  cfg: DetectorConfig,
): Detection {
  const iforest = isolationForestScore(signal);
  const lstm = scorer.score(iforest, metric.latencyMs, cfg.baselineLatencyMs);
  const combined = combineScores(iforest, lstm);
  const rootCauseProbs = classifyRootCause(signal, metric, cfg.baselineLatencyMs);
  return {
    ts: metric.ts,
    iforest,
    lstm,
    combined,
    isAnomaly: combined >= cfg.threshold,
    rootCauseProbs,
    topCause: topCause(rootCauseProbs),
    signal,
  };
}
