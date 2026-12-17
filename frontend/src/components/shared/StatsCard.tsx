import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

type StatsCardProps = {
  label: string;
  value: ReactNode;
  description?: ReactNode;
  trend?: ReactNode;
  icon?: LucideIcon;
  className?: string;
};

export function StatsCard({ label, value, description, trend, icon: Icon, className }: StatsCardProps) {
  return <Card className={className}><CardContent className="flex items-start justify-between gap-4"><div className="min-w-0 space-y-2"><p className="text-sm font-medium text-muted-foreground">{label}</p><p className="text-[1.75rem] leading-tight font-semibold tracking-tight">{value}</p>{description ? <p className="text-xs text-muted-foreground">{description}</p> : null}{trend ? <div className="text-sm">{trend}</div> : null}</div>{Icon ? <div className="rounded-lg bg-brand-indigo-subtle p-2.5 text-brand-indigo"><Icon aria-hidden="true" className="size-5" /></div> : null}</CardContent></Card>;
}
