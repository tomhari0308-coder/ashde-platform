import { Slider } from "@/components/ui/slider";

interface PolicyPanelProps {
  detectorThreshold: number;
  confidenceThreshold: number;
  onDetectorChange: (v: number) => void;
  onConfidenceChange: (v: number) => void;
  learnerEvents: number;
  learnerSuccessRate: number;
}

export function PolicyPanel({
  detectorThreshold,
  confidenceThreshold,
  onDetectorChange,
  onConfidenceChange,
  learnerEvents,
  learnerSuccessRate,
}: PolicyPanelProps) {
  return (
    <div className="surface-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-mono text-sm uppercase tracking-[0.18em] text-muted-foreground">
          Policy & Online Learning
        </h3>
        <span className="font-mono text-[10px] text-muted-foreground">
          policies.yaml
        </span>
      </div>
      <div className="space-y-5">
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Anomaly threshold</span>
            <span className="font-mono text-primary">
              {detectorThreshold.toFixed(2)}
            </span>
          </div>
          <Slider
            min={0.3}
            max={0.9}
            step={0.01}
            value={[detectorThreshold]}
            onValueChange={(v) => onDetectorChange(v[0]!)}
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Healing safety threshold</span>
            <span className="font-mono text-primary">
              {confidenceThreshold.toFixed(2)}
            </span>
          </div>
          <Slider
            min={0.4}
            max={0.95}
            step={0.01}
            value={[confidenceThreshold]}
            onValueChange={(v) => onConfidenceChange(v[0]!)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-border/60 pt-4 text-xs">
          <div>
            <div className="text-muted-foreground">SGD partial_fit events</div>
            <div className="font-mono text-lg text-foreground">{learnerEvents}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Online success rate</div>
            <div className="font-mono text-lg text-[color:var(--color-success)]">
              {(learnerSuccessRate * 100).toFixed(0)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
