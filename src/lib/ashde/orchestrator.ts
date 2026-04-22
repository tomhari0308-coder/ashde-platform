import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import {
  computeSignal,
  detect,
  initObservabilityState,
  LstmLikeScorer,
  type DetectorConfig,
  type ObservabilityState,
} from "./observability";
import { defaultHealConfig, heal, type HealConfig } from "./healing";
import { OnlineRootCauseLearner } from "./learner";
import { DEFAULT_DQ_RULES, evaluateDqContracts } from "./dq";
import {
  defaultBaseline,
  generateMetric,
  makePipelineRng,
  SCENARIOS,
} from "./scenarios";
import type {
  Detection,
  HealingResult,
  Incident,
  Pipeline,
  PipelineMetric,
  RootCause,
  ScenarioId,
} from "./types";

const PIPELINES: Pipeline[] = [
  { id: "orders_etl", name: "orders_etl", domain: "Commerce" },
  { id: "events_stream", name: "events_stream", domain: "Telemetry" },
  { id: "ml_features", name: "ml_features", domain: "ML Platform" },
];

const TICK_MS = 1500;
const HISTORY = 60;

interface PipelineRuntime {
  pipeline: Pipeline;
  obs: ObservabilityState;
  scorer: LstmLikeScorer;
  baselineLatency: number;
  rng: () => number;
  scenarioQueue: { id: ScenarioId["id"]; label: string; remaining: number }[];
}

interface PipelineState {
  metrics: PipelineMetric[];
  detections: Detection[];
  healings: HealingResult[];
  dqFailures: number;
  current?: Detection;
  lastMetric?: PipelineMetric;
  status: "healthy" | "degraded" | "incident" | "healing";
  activeIncidentId?: string;
}

interface State {
  pipelinesById: Record<string, PipelineState>;
  incidents: Incident[];
  alerts: { id: string; ts: number; level: "info" | "warn" | "error" | "ok"; msg: string }[];
  learnerStats: { events: number; successRate: number };
  totals: { detected: number; healed: number; mttrSec: number };
  healConfig: HealConfig;
  detectorThreshold: number;
}

type Action =
  | { type: "tick"; pipelineId: string; metric: PipelineMetric; detection: Detection; healing?: HealingResult; incident?: Incident; resolveIncidentId?: string; alerts?: State["alerts"]; learnerStats: State["learnerStats"]; dqOk: boolean }
  | { type: "set-threshold"; value: number }
  | { type: "set-conf-threshold"; value: number }
  | { type: "queue-scenario"; pipelineId: string; scenario: ScenarioId["id"]; label: string }
  | { type: "reset" };

function emptyPipelineState(): PipelineState {
  return {
    metrics: [],
    detections: [],
    healings: [],
    dqFailures: 0,
    status: "healthy",
  };
}

function initialState(): State {
  const pipelinesById: Record<string, PipelineState> = {};
  for (const p of PIPELINES) pipelinesById[p.id] = emptyPipelineState();
  return {
    pipelinesById,
    incidents: [],
    alerts: [
      {
        id: crypto.randomUUID(),
        ts: Date.now(),
        level: "info",
        msg: "ASHDE orchestrator online — Monitor → Detect → Diagnose → Heal → Learn",
      },
    ],
    learnerStats: { events: 0, successRate: 0 },
    totals: { detected: 0, healed: 0, mttrSec: 0 },
    healConfig: defaultHealConfig(),
    detectorThreshold: 0.55,
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "tick": {
      const ps = state.pipelinesById[action.pipelineId];
      const metrics = [...ps.metrics, action.metric].slice(-HISTORY);
      const detections = [...ps.detections, action.detection].slice(-HISTORY);
      const healings = action.healing ? [...ps.healings, action.healing].slice(-30) : ps.healings;
      const dqFailures = ps.dqFailures + (action.dqOk ? 0 : 1);

      let status: PipelineState["status"] = "healthy";
      if (action.detection.combined > 0.75) status = "incident";
      else if (action.detection.combined > state.detectorThreshold) status = "degraded";
      if (action.healing && action.healing.success) status = "healing";

      let activeIncidentId = ps.activeIncidentId;
      let incidents = state.incidents;
      let totals = state.totals;

      if (action.incident) {
        incidents = [action.incident, ...incidents].slice(0, 50);
        activeIncidentId = action.incident.id;
        totals = { ...totals, detected: totals.detected + 1 };
      }
      if (action.resolveIncidentId) {
        incidents = incidents.map((i) =>
          i.id === action.resolveIncidentId
            ? { ...i, resolved: true, endTs: action.metric.ts, mttrSec: action.healing?.mttrSec ?? i.mttrSec }
            : i,
        );
        const inc = incidents.find((i) => i.id === action.resolveIncidentId);
        totals = {
          ...totals,
          healed: totals.healed + 1,
          mttrSec: totals.mttrSec + (inc?.mttrSec ?? 0),
        };
        activeIncidentId = undefined;
      }

      const alerts = action.alerts
        ? [...action.alerts, ...state.alerts].slice(0, 60)
        : state.alerts;

      return {
        ...state,
        learnerStats: action.learnerStats,
        totals,
        incidents,
        alerts,
        pipelinesById: {
          ...state.pipelinesById,
          [action.pipelineId]: {
            metrics,
            detections,
            healings,
            dqFailures,
            current: action.detection,
            lastMetric: action.metric,
            status,
            activeIncidentId,
          },
        },
      };
    }
    case "set-threshold":
      return { ...state, detectorThreshold: action.value };
    case "set-conf-threshold":
      return {
        ...state,
        healConfig: { ...state.healConfig, confidenceThreshold: action.value },
      };
    case "queue-scenario": {
      // handled outside the reducer (mutates runtime ref)
      return state;
    }
    case "reset":
      return initialState();
    default:
      return state;
  }
}

export function usePipelines() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const runtimesRef = useRef<Record<string, PipelineRuntime> | null>(null);
  const learnerRef = useRef<OnlineRootCauseLearner | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  if (!runtimesRef.current) {
    const runtimes: Record<string, PipelineRuntime> = {};
    for (const p of PIPELINES) {
      const baseline = defaultBaseline();
      const rng = makePipelineRng(p.id);
      const seed = generateMetric(Date.now(), baseline, rng);
      runtimes[p.id] = {
        pipeline: p,
        obs: initObservabilityState(seed),
        scorer: new LstmLikeScorer(),
        baselineLatency: baseline.latencyMs,
        rng,
        scenarioQueue: [],
      };
    }
    runtimesRef.current = runtimes;
  }
  if (!learnerRef.current) {
    learnerRef.current = new OnlineRootCauseLearner({ retrainEvery: 5, blend: 0.5 });
  }

  const runTick = useCallback(() => {
    const runtimes = runtimesRef.current!;
    const learner = learnerRef.current!;
    const now = Date.now();

    for (const p of PIPELINES) {
      const rt = runtimes[p.id];
      const baseline = defaultBaseline();

      const next = rt.scenarioQueue[0];
      const scenario = next?.id;
      const scenarioLabel = next?.label;
      if (next) {
        next.remaining -= 1;
        if (next.remaining <= 0) rt.scenarioQueue.shift();
      }

      const metric = generateMetric(now, baseline, rt.rng, scenario);
      const { signal, nextState } = computeSignal(metric, rt.obs, TICK_MS);
      rt.obs = nextState;

      const cfg: DetectorConfig = {
        threshold: stateRef.current.detectorThreshold,
        baselineLatencyMs: rt.baselineLatency,
      };
      const heuristic = detect(metric, signal, rt.scorer, cfg);
      const blendedProbs = learner.predict(signal, heuristic.rootCauseProbs);
      const top = Object.entries(blendedProbs).reduce((a, b) =>
        a[1] > b[1] ? a : b,
      )[0] as RootCause;
      const detection: Detection = {
        ...heuristic,
        rootCauseProbs: blendedProbs,
        topCause: top,
      };

      const dq = evaluateDqContracts(metric, DEFAULT_DQ_RULES);

      let healing: HealingResult | undefined;
      let incident: Incident | undefined;
      let resolveIncidentId: string | undefined;
      const alerts: State["alerts"] = [];
      const ps = stateRef.current.pipelinesById[p.id];

      const wasIncident = !!ps.activeIncidentId;
      const becomingIncident = detection.isAnomaly && !wasIncident;
      const stillIncident = detection.isAnomaly && wasIncident;
      const recovered = !detection.isAnomaly && wasIncident;

      if (becomingIncident) {
        const conf = blendedProbs[top];
        healing = heal(now, top, conf, stateRef.current.healConfig, rt.rng);

        const id = crypto.randomUUID();
        incident = {
          id,
          pipelineId: p.id,
          startTs: now,
          cause: top,
          action: healing.action,
          resolved: healing.success,
          mttrSec: healing.mttrSec,
          confidence: conf,
          scenarioLabel,
        };

        alerts.push({
          id: crypto.randomUUID(),
          ts: now,
          level: "error",
          msg: `[${p.name}] anomaly detected — top cause ${top} (combined ${detection.combined.toFixed(2)})`,
        });

        if (healing.blocked) {
          alerts.push({
            id: crypto.randomUUID(),
            ts: now,
            level: "warn",
            msg: `[${p.name}] healing blocked: ${healing.reason}`,
          });
        } else {
          alerts.push({
            id: crypto.randomUUID(),
            ts: now,
            level: healing.success ? "ok" : "warn",
            msg: `[${p.name}] action ${healing.action} ${healing.success ? "succeeded" : "failed"} in ${healing.mttrSec}s`,
          });
          // Online learning update
          learner.partialFit(signal, top, healing.success);
        }

        if (healing.success) resolveIncidentId = id;
      } else if (recovered) {
        resolveIncidentId = ps.activeIncidentId;
        alerts.push({
          id: crypto.randomUUID(),
          ts: now,
          level: "ok",
          msg: `[${p.name}] pipeline recovered — signals back to baseline`,
        });
      } else if (stillIncident && stateRef.current.pipelinesById[p.id].current) {
        // periodic re-attempt every ~6 ticks
        if (Math.floor(now / TICK_MS) % 6 === 0) {
          const conf = blendedProbs[top];
          healing = heal(now, top, conf, stateRef.current.healConfig, rt.rng);
          if (healing.success) {
            resolveIncidentId = ps.activeIncidentId;
            alerts.push({
              id: crypto.randomUUID(),
              ts: now,
              level: "ok",
              msg: `[${p.name}] retry of ${healing.action} succeeded`,
            });
            learner.partialFit(signal, top, true);
          }
        }
      }

      if (!dq.passed) {
        alerts.push({
          id: crypto.randomUUID(),
          ts: now,
          level: "warn",
          msg: `[${p.name}] DQ contract failed: ${dq.failures
            .map((f) => f.reason)
            .join("; ")} — pipeline output blocked`,
        });
      }

      dispatch({
        type: "tick",
        pipelineId: p.id,
        metric,
        detection,
        healing,
        incident,
        resolveIncidentId,
        alerts: alerts.length ? alerts : undefined,
        learnerStats: {
          events: learner.stats().events,
          successRate: learner.stats().successRate,
        },
        dqOk: dq.passed,
      });
    }
  }, []);

  useEffect(() => {
    const t = window.setInterval(runTick, TICK_MS);
    runTick();
    return () => window.clearInterval(t);
  }, [runTick]);

  const queueScenario = useCallback((pipelineId: string, scenario: ScenarioId["id"]) => {
    const sc = SCENARIOS.find((s) => s.id === scenario);
    if (!sc) return;
    runtimesRef.current![pipelineId].scenarioQueue.push({
      id: scenario,
      label: sc.label,
      remaining: 3,
    });
  }, []);

  const runFullDemo = useCallback((pipelineId: string) => {
    const rt = runtimesRef.current![pipelineId];
    SCENARIOS.forEach((s, i) => {
      rt.scenarioQueue.push({ id: s.id, label: s.label, remaining: 3 });
      // small gap
      if (i < SCENARIOS.length - 1)
        rt.scenarioQueue.push({ id: undefined as unknown as ScenarioId["id"], label: "calm", remaining: 3 });
    });
    // filter out undefined-id calm gaps — re-implement as healthy ticks by using no scenario
    rt.scenarioQueue = rt.scenarioQueue.filter((q) => q.id !== undefined);
    // Insert calm by interleaving plain pauses: queue length already gives spacing
  }, []);

  const setDetectorThreshold = useCallback((v: number) => {
    dispatch({ type: "set-threshold", value: v });
  }, []);
  const setConfidenceThreshold = useCallback((v: number) => {
    dispatch({ type: "set-conf-threshold", value: v });
  }, []);

  const pipelines = useMemo(() => PIPELINES, []);
  const avgMttr = useMemo(() => {
    const resolved = state.incidents.filter((i) => i.resolved);
    if (!resolved.length) return 0;
    return resolved.reduce((s, i) => s + i.mttrSec, 0) / resolved.length;
  }, [state.incidents]);

  const autoResolutionRate = useMemo(() => {
    if (!state.incidents.length) return 0;
    const resolved = state.incidents.filter((i) => i.resolved).length;
    return resolved / state.incidents.length;
  }, [state.incidents]);

  return {
    pipelines,
    state,
    queueScenario,
    runFullDemo,
    setDetectorThreshold,
    setConfidenceThreshold,
    avgMttr,
    autoResolutionRate,
  };
}
