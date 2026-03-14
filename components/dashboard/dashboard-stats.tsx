import { MetricCard } from "@/components/layout/metric-card";
import { DashboardMetric } from "@/types/domain";

export function DashboardStats({ metrics }: { metrics: DashboardMetric[] }) {
  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => (
        <MetricCard key={metric.label} metric={metric} />
      ))}
    </section>
  );
}

