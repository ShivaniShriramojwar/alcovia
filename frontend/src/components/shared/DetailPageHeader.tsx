import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

type DetailPageHeaderProps = {
  title: string;
  description?: ReactNode;
  backTo: string;
  backLabel: string;
  breadcrumbs?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function DetailPageHeader({ title, description, backTo, backLabel, breadcrumbs, actions, className }: DetailPageHeaderProps) {
  return (
    <header className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" render={<Link to={backTo} />}>
          <ArrowLeft aria-hidden="true" />
          {backLabel}
        </Button>
        {breadcrumbs ? <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">{breadcrumbs}</nav> : null}
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1>{title}</h1>
          {description ? <p className="text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
