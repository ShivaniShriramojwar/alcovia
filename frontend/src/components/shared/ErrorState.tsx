import type { ReactNode } from "react";
import { cn } from "cn";

type ErrorStateProps = {
  title?: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function ErrorState({ title = "Something went wrong", description = "We could not load this content. Please try again.", action, className }: ErrorStateProps) {
  return <div role="alert" className={cn("flex min-h-32 flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive-subtle p-6 text-center", className)}>
    <div className="space-y-1"><p className="font-medium text-destructive">{title}</p><p className="text-muted-foreground">{description}</p></div>
    {action}
  </div>;
}
