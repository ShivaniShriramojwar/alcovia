import { Badge } from "@/components/ui/badge";
import { cn } from "cn";

type StatusBadgeVariant = "success" | "warning" | "danger" | "info" | "neutral";

type StatusBadgeProps = {
  label: string;
  variant?: StatusBadgeVariant;
  className?: string;
};

const variantClasses: Record<StatusBadgeVariant, string> = {
  success: "border-success/30 bg-success-subtle text-success",
  warning: "border-warning/30 bg-warning-subtle text-warning",
  danger: "border-destructive/30 bg-destructive-subtle text-destructive",
  info: "border-information/30 bg-information-subtle text-information",
  neutral: "border-border bg-muted text-muted-foreground",
};

export function StatusBadge({ label, variant = "neutral", className }: StatusBadgeProps) {
  return <Badge variant="outline" className={cn(variantClasses[variant], className)}>{label}</Badge>;
}
