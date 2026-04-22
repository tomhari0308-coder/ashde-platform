import { Button } from "@/components/ui/button";
import { SCENARIOS } from "@/lib/ashde/scenarios";
import { Sparkles } from "lucide-react";

interface ScenarioBarProps {
  onScenario: (id: (typeof SCENARIOS)[number]["id"]) => void;
  onRunDemo: () => void;
}

export function ScenarioBar({ onScenario, onRunDemo }: ScenarioBarProps) {
  return (
    <div className="surface-card flex flex-wrap items-center gap-2 p-3">
      <span className="px-2 font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
        Inject failure
      </span>
      {SCENARIOS.map((s) => (
        <Button
          key={s.id}
          variant="outline"
          size="sm"
          className="border-border/70 bg-surface-elevated/60 font-mono text-xs hover:bg-surface-elevated hover:text-primary"
          onClick={() => onScenario(s.id)}
        >
          {s.label}
        </Button>
      ))}
      <div className="ml-auto">
        <Button
          size="sm"
          onClick={onRunDemo}
          className="font-mono text-xs glow-ring"
          style={{ background: "var(--gradient-primary)", color: "var(--color-primary-foreground)" }}
        >
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          Run Demo · all 7 scenarios
        </Button>
      </div>
    </div>
  );
}
