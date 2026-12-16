import { Badge } from "@/components/ui/badge";

import type { TrialStatus } from "../types/payment.types";

interface TrialStatusBadgeProps {
  status: TrialStatus;
}

const trialStatusConfig: Record<
  TrialStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pending", className: "border-blue-200 bg-blue-50 text-blue-700" },
  active: {
    label: "Active",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },

  expired: {
    label: "Expired",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },

  revoked: {
    label: "Revoked",
    className: "border-red-200 bg-red-50 text-red-700",
  },
};

export function TrialStatusBadge({ status }: TrialStatusBadgeProps) {
  const config = trialStatusConfig[status];

  return (
    <Badge variant="outline" className={config.className}>
      {config.label}
    </Badge>
  );
}
