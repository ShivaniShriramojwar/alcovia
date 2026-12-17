import { cn } from "cn";

type LoadingSkeletonProps = {
  variant?: "cards" | "table" | "detail" | "list";
  rows?: number;
  className?: string;
};

const rowCounts = { cards: 3, table: 5, detail: 4, list: 4 } as const;

export function LoadingSkeleton({ variant = "list", rows = rowCounts[variant], className }: LoadingSkeletonProps) {
  return <div aria-label="Loading" className={cn("animate-pulse space-y-3", className)}>
    {Array.from({ length: rows }, (_, index) => <div key={index} className={cn("rounded-lg bg-muted", variant === "cards" ? "h-28" : variant === "detail" ? "h-20" : variant === "table" ? "h-12" : "h-14")} />)}
  </div>;
}
