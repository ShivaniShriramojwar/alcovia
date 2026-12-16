import { Card, CardContent } from "@/components/ui/card";

import type { DashboardMetric } from "../types/dashboard.types";

interface StatCardProps {
  metric: DashboardMetric;
}

export function StatCard({ metric }: StatCardProps) {
  const Icon = metric.icon;

  return (
    <Card className="gap-3 shadow-none">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">
            {metric.title}
          </p>

          <div className="rounded-lg bg-muted p-2">
            <Icon className="size-4 text-muted-foreground" />
          </div>
        </div>

        <div className="mt-4">
          <h3 className="text-3xl font-semibold tracking-tight">
            {metric.value.toLocaleString()}
          </h3>

          <p className="mt-1 text-xs text-muted-foreground">
            {metric.description}
          </p>
        </div>

        <p className="mt-3 text-xs font-medium text-muted-foreground">
          {metric.trend}
        </p>
      </CardContent>
    </Card>
  );
}
