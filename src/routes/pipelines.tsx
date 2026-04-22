import { createFileRoute } from "@tanstack/react-router";
import { Database, Globe2 } from "lucide-react";
import { useDashboardData } from "@/lib/ashde/dashboard-data";
import { SectionCard } from "@/components/ashde/SectionCard";
import { FooterStrip, LiveBadge, PageHeader } from "./monitoring";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pipelines")({
  head: () => ({
    meta: [
      { title: "Pipelines · ASHDE" },
      {
        name: "description",
        content: "Live status of all monitored data pipelines across regions.",
      },
      { property: "og:title", content: "Pipelines · ASHDE" },
      {
        property: "og:description",
        content: "Live pipeline fleet status, throughput, and ownership.",
      },
    ],
  }),
  component: PipelinesPage,
});

function PipelinesPage() {
  const data = useDashboardData();
  const stats = {
    healthy: data.pipelines.filter((p) => p.status === "healthy").length,
    degraded: data.pipelines.filter((p) => p.status === "degraded").length,
    incident: data.pipelines.filter((p) => p.status === "incident").length,
  };

  return (
    <main className="mx-auto max-w-[1500px] space-y-5 px-6 py-6">
      <PageHeader title="Pipeline fleet" subtitle="All monitored services with live health and throughput" right={<LiveBadge />} />

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <FleetStat label="Healthy" value={stats.healthy} tone="success" />
        <FleetStat label="Degraded" value={stats.degraded} tone="warn" />
        <FleetStat label="Incidents" value={stats.incident} tone="danger" />
      </section>

      <SectionCard title="Pipelines" subtitle={`${data.pipelines.length} services`}>
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-xs">
            <thead>
              <tr className="border-b border-border/60 text-muted-foreground">
                <th className="py-2 pr-3 text-left font-normal">Pipeline</th>
                <th className="py-2 pr-3 text-left font-normal">Region</th>
                <th className="py-2 pr-3 text-right font-normal">Throughput</th>
                <th className="py-2 pr-3 text-left font-normal">Status</th>
                <th className="py-2 pr-3 text-left font-normal">Owner</th>
              </tr>
            </thead>
            <tbody>
              {data.pipelines.map((p) => (
                <tr key={p.id} className="border-b border-border/30 transition-colors last:border-0 hover:bg-surface-elevated/40">
                  <td className="py-2.5 pr-3 text-foreground">
                    <span className="inline-flex items-center gap-2">
                      <Database className="h-3.5 w-3.5 text-muted-foreground" />
                      {p.name}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Globe2 className="h-3 w-3" /> {p.region}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-right text-foreground">{p.qps.toLocaleString()} qps</td>
                  <td className="py-2.5 pr-3"><Pill status={p.status} /></td>
                  <td className="py-2.5 pr-3 text-muted-foreground">data-platform@team</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <FooterStrip />
    </main>
  );
}

function FleetStat({ label, value, tone }: { label: string; value: number; tone: "success" | "warn" | "danger" }) {
  const t =
    tone === "success"
      ? "text-[color:var(--color-success)]"
      : tone === "warn"
        ? "text-[color:var(--color-warning)]"
        : "text-[color:var(--color-destructive)]";
  return (
    <div className="surface-card p-4">
      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
      <div className={cn("mt-1 font-mono text-3xl font-semibold", t)}>{value}</div>
    </div>
  );
}

function Pill({ status }: { status: "healthy" | "degraded" | "incident" }) {
  const map = {
    healthy: "border-[color:var(--color-success)]/30 bg-[color:var(--color-success)]/10 text-[color:var(--color-success)]",
    degraded: "border-[color:var(--color-warning)]/30 bg-[color:var(--color-warning)]/10 text-[color:var(--color-warning)]",
    incident: "border-[color:var(--color-destructive)]/30 bg-[color:var(--color-destructive)]/10 text-[color:var(--color-destructive)]",
  };
  return (
    <span className={cn("inline-block rounded border px-2 py-0.5 text-[10px] uppercase tracking-wider", map[status])}>
      {status}
    </span>
  );
}
