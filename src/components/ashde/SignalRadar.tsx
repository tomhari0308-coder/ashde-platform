import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts";
import type { SignalVector } from "@/lib/ashde/types";

interface SignalRadarProps {
  signal: SignalVector;
}

export function SignalRadar({ signal }: SignalRadarProps) {
  const data = [
    { dim: "Freshness", v: +(signal.freshness_score * 100).toFixed(1) },
    { dim: "Volume Δ", v: +(signal.volume_deviation * 100).toFixed(1) },
    { dim: "Schema Δ", v: +(signal.schema_drift_score * 100).toFixed(1) },
    { dim: "KL Div", v: +(signal.distribution_kl_div * 100).toFixed(1) },
    { dim: "Lineage", v: +(signal.lineage_completeness * 100).toFixed(1) },
  ];
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius={80}>
          <PolarGrid stroke="oklch(0.4 0.05 200 / 25%)" />
          <PolarAngleAxis
            dataKey="dim"
            tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 10 }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={{ fill: "oklch(0.55 0.03 200)", fontSize: 9 }}
            stroke="oklch(0.4 0.05 200 / 25%)"
          />
          <Radar
            dataKey="v"
            stroke="oklch(0.82 0.18 168)"
            fill="oklch(0.82 0.18 168)"
            fillOpacity={0.25}
            isAnimationActive={false}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
