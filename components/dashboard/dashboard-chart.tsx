import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { currency, percentage } from "@/lib/utils";

type ChartSeries = {
  key: string;
  label: string;
  colorClass: string;
  format?: "currency" | "percent" | "number";
};

type ChartPoint = {
  label: string;
  [key: string]: string | number;
};

function formatValue(value: number, format: ChartSeries["format"]) {
  if (format === "currency") {
    return currency(value);
  }

  if (format === "percent") {
    return percentage(value);
  }

  return value.toLocaleString("en-US");
}

export function DashboardChart({
  title,
  description,
  series,
  points
}: {
  title: string;
  description: string;
  series: ChartSeries[];
  points: ChartPoint[];
}) {
  const maxValue = Math.max(
    1,
    ...points.flatMap((point) =>
      series.map((item) => {
        const value = point[item.key];
        return typeof value === "number" ? value : 0;
      })
    )
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {series.map((item) => (
            <div key={item.key} className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${item.colorClass}`} />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          {points.map((point) => (
            <div key={point.label} className="space-y-3 rounded-2xl border border-border/70 bg-secondary/20 px-4 py-3">
              <div className="text-sm font-medium text-foreground">{point.label}</div>
              <div className="space-y-3">
                {series.map((item) => {
                  const rawValue = point[item.key];
                  const value = typeof rawValue === "number" ? rawValue : 0;
                  const width = Math.max(8, Math.round((value / maxValue) * 100));

                  return (
                    <div key={item.key} className="grid gap-2 sm:grid-cols-[120px_1fr_auto] sm:items-center">
                      <span className="text-xs text-muted-foreground">{item.label}</span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
                        <div className={`h-full rounded-full ${item.colorClass}`} style={{ width: `${width}%` }} />
                      </div>
                      <span className="text-xs font-medium text-foreground">{formatValue(value, item.format)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

