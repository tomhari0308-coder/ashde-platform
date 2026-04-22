import type { RootCause, SignalVector } from "./types";
import { ROOT_CAUSES } from "./types";

// Lightweight online classifier inspired by SGDClassifier.partial_fit.
// Stores per-class linear weights over the 5-dim signal + bias.
// Uses softmax + cross-entropy with single SGD step per event.
// Blends predictions with the heuristic prior controlled by `blend`.

interface ClassWeights {
  w: number[]; // length 5
  b: number;
}

const FEATURE_KEYS: (keyof SignalVector)[] = [
  "freshness_score",
  "volume_deviation",
  "schema_drift_score",
  "distribution_kl_div",
  "lineage_completeness",
];

export class OnlineRootCauseLearner {
  private weights: Record<RootCause, ClassWeights>;
  private events = 0;
  private successes = 0;
  private retrainEvery: number;
  private blend: number; // 0 = pure prior, 1 = pure online
  private lr: number;

  constructor(opts?: { retrainEvery?: number; blend?: number; lr?: number }) {
    this.retrainEvery = opts?.retrainEvery ?? 5;
    this.blend = opts?.blend ?? 0.45;
    this.lr = opts?.lr ?? 0.18;
    this.weights = ROOT_CAUSES.reduce(
      (acc, c) => {
        acc[c] = { w: new Array(5).fill(0), b: 0 };
        return acc;
      },
      {} as Record<RootCause, ClassWeights>,
    );
  }

  private features(s: SignalVector) {
    return FEATURE_KEYS.map((k) => s[k]);
  }

  private predictRaw(s: SignalVector): Record<RootCause, number> {
    const x = this.features(s);
    const logits: Record<RootCause, number> = {} as Record<RootCause, number>;
    let max = -Infinity;
    for (const c of ROOT_CAUSES) {
      const w = this.weights[c];
      let z = w.b;
      for (let i = 0; i < 5; i++) z += w.w[i] * x[i];
      logits[c] = z;
      if (z > max) max = z;
    }
    let sum = 0;
    for (const c of ROOT_CAUSES) {
      logits[c] = Math.exp(logits[c] - max);
      sum += logits[c];
    }
    for (const c of ROOT_CAUSES) logits[c] /= sum || 1;
    return logits;
  }

  predict(s: SignalVector, prior: Record<RootCause, number>) {
    const online = this.predictRaw(s);
    const out: Record<RootCause, number> = {} as Record<RootCause, number>;
    for (const c of ROOT_CAUSES) {
      out[c] = (1 - this.blend) * prior[c] + this.blend * online[c];
    }
    return out;
  }

  // partial_fit-style update. successWeight scales the update so failed heals
  // don't reinforce the wrong label as strongly.
  partialFit(s: SignalVector, trueCause: RootCause, success: boolean) {
    this.events += 1;
    if (success) this.successes += 1;

    const x = this.features(s);
    const probs = this.predictRaw(s);
    const successWeight = success ? 1 : 0.4;

    for (const c of ROOT_CAUSES) {
      const target = c === trueCause ? 1 : 0;
      const grad = (probs[c] - target) * successWeight;
      const w = this.weights[c];
      for (let i = 0; i < 5; i++) {
        w.w[i] -= this.lr * grad * x[i];
      }
      w.b -= this.lr * grad;
    }
  }

  shouldRetrain() {
    return this.events > 0 && this.events % this.retrainEvery === 0;
  }

  stats() {
    return {
      events: this.events,
      successes: this.successes,
      successRate: this.events ? this.successes / this.events : 0,
    };
  }
}
