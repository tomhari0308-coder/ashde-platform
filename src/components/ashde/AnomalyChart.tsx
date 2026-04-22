import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Detection } from "@/lib/ashde/types";

interface AnomalyChartProps {
  detections: Detection[];
  threshold: number;
}

export function AnomalyChart({ detections, threshold }: AnomalyChartProps) {
  const data = detections.map((d, i) => ({
    i,
    combined: +(d.combined * 100).toFixed(1),
    iforest: +(d.iforest * 100).toFixed(1),
    lstm: +(d.lstm * 100).toFixed(1),
  }));

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <defs>
            <linearGradient id="combo" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="oklch(0.82 0.18 168)" stopOpacity={0.7} />
              <stop offset="100%" stopColor="oklch(0.82 0.18 168)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="oklch(0.4 0.05 200 / 18%)" vertical={false} />
          <XAxis dataKey="i" tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 10 }} />
          <YAxis
            tick={{ fill: "oklch(0.7 0.03 200)", fontSize: 10 }}
            domain={[0, 100]}
            tickFormatter={(v) => `${v}`}
          />
          <Tooltip
            contentStyle={{
              background: "oklch(0.21 0.035 222)",
              border: "1px solid oklch(0.32 0.04 215 / 60%)",
              borderRadius: 8,
              fontSize: 12,
              color: "oklch(0.96 0.02 170)",
            }}
            labelFormatter={() => ""}
          />
          <Area
            type="monotone"
            dataKey="combined"
            stroke="oklch(0.82 0.18 168)"
            strokeWidth={2}
            fill="url(#combo)"
            name="Combined"
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="iforest"
            stroke="oklch(0.72 0.14 230)"
            strokeWidth={1.4}
            dot={false}
            name="IForest 40%"
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="lstm"
            stroke="oklch(0.78 0.17 75)"
            strokeWidth={1.4}
            dot={false}
            name="LSTM 60%"
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey={() => threshold * 100}
            stroke="oklch(0.66 0.22 25)"
            strokeDasharray="4 4"
            strokeWidth={1.2}
            dot={false}
            name="Threshold"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
