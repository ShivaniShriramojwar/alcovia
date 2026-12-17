import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "cn";

type EmptyStateProps = {
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({ title, description, icon: Icon, action, className }: EmptyStateProps) {
  return <div className={cn("flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center", className)}>
    {Icon ? <Icon aria-hidden="true" className="size-6 text-muted-foreground" /> : null}
    <div className="space-y-1"><p className="font-medium text-foreground">{title}</p>{description ? <p className="text-muted-foreground">{description}</p> : null}</div>
    {action}
  </div>;
}
