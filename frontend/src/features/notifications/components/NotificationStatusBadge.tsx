import { Badge } from "@/components/ui/badge";

import type { NotificationStatus } from "../types/notification.types";

interface NotificationStatusBadgeProps {
  status: NotificationStatus;
}

const statusConfig: Record<
  NotificationStatus,
  { label: string; className: string }
> = {
  DELIVERED: {
    label: "Delivered",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  QUEUED: {
    label: "Queued",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  SENT: {
    label: "Sent",
    className: "border-blue-200 bg-blue-50 text-blue-700",
  },
  FAILED: {
    label: "Failed",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  PENDING: { label: "Pending", className: "border-slate-200 bg-slate-50 text-slate-700" },
  PROCESSING: { label: "Processing", className: "border-violet-200 bg-violet-50 text-violet-700" },
  CANCELLED: { label: "Cancelled", className: "border-slate-300 bg-slate-100 text-slate-700" },
};

export function NotificationStatusBadge({
  status,
}: NotificationStatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <Badge variant="outline" className={config.className}>
      {config.label}
    </Badge>
  );
}
