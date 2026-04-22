import { cn } from "@/lib/utils";
import { ACTION_LABELS, ROOT_CAUSE_LABELS, type Incident } from "@/lib/ashde/types";

interface IncidentTableProps {
  incidents: Incident[];
  pipelineNameById: Record<string, string>;
}

export function IncidentTable({ incidents, pipelineNameById }: IncidentTableProps) {
  if (incidents.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-xs text-muted-foreground">
        No incidents recorded yet.
      </div>
    );
  }
  return (
    <div className="max-h-[320px] overflow-y-auto">
      <table className="w-full text-left font-mono text-xs">
        <thead className="sticky top-0 bg-surface text-muted-foreground">
          <tr className="border-b border-border/60">
            <th className="py-2 pr-3 font-normal">Time</th>
            <th className="py-2 pr-3 font-normal">Pipeline</th>
            <th className="py-2 pr-3 font-normal">Cause</th>
            <th className="py-2 pr-3 font-normal">Action</th>
            <th className="py-2 pr-3 font-normal">Conf</th>
            <th className="py-2 pr-3 font-normal">MTTR</th>
            <th className="py-2 pr-3 font-normal">Status</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((i) => (
            <tr key={i.id} className="border-b border-border/30">
              <td className="py-2 pr-3 text-muted-foreground">
                {new Date(i.startTs).toLocaleTimeString()}
              </td>
              <td className="py-2 pr-3 text-foreground">
                {pipelineNameById[i.pipelineId] ?? i.pipelineId}
              </td>
              <td className="py-2 pr-3">{ROOT_CAUSE_LABELS[i.cause]}</td>
              <td className="py-2 pr-3 text-muted-foreground">
                {ACTION_LABELS[i.action]}
              </td>
              <td className="py-2 pr-3">{(i.confidence * 100).toFixed(0)}%</td>
              <td className="py-2 pr-3">{i.mttrSec}s</td>
              <td className="py-2 pr-3">
                <span
                  className={cn(
                    "inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] uppercase tracking-wider",
                    i.resolved
                      ? "border-[color:var(--color-success)]/40 text-[color:var(--color-success)]"
                      : "border-[color:var(--color-destructive)]/40 text-[color:var(--color-destructive)]",
                  )}
                >
                  {i.resolved ? "Resolved" : "Active"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
