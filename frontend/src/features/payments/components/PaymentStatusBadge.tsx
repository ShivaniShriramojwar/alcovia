import { Badge } from "@/components/ui/badge";

import type { PaymentStatus } from "../types/payment.types";

interface PaymentStatusBadgeProps {
  status: PaymentStatus;
}

const statusConfig: Record<
  PaymentStatus,
  { label: string; className: string }
> = {
  success: {
    label: "Successful",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },

  pending: {
    label: "Pending",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },

  failed: {
    label: "Failed",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  refunded: { label: "Refunded", className: "border-slate-200 bg-slate-50 text-slate-700" },
};

export function PaymentStatusBadge({ status }: PaymentStatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <Badge variant="outline" className={config.className}>
      {config.label}
    </Badge>
  );
}
