import { AlertCircle, Clock, Mail, Phone, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import type {
  AttentionItem,
  AttentionIssueType,
} from "../types/pipeline.types";

interface NeedsAttentionProps {
  items: AttentionItem[];
}

// Configure each issue type
const issueConfig: Record<
  AttentionIssueType,
  {
    label: string;
    Icon: LucideIcon;
  }
> = {
  failed_send: {
    label: "Failed Send",
    Icon: AlertCircle,
  },

  stuck_student: {
    label: "Stuck Student",
    Icon: Clock,
  },

  bounced_email: {
    label: "Bounced Email",
    Icon: Mail,
  },

  invalid_number: {
    label: "Invalid Number",
    Icon: Phone,
  },
};

// Format detected date
function formatDate(date: string): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Unknown date";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NeedsAttention({ items }: NeedsAttentionProps) {
  return (
    <div className="space-y-4 rounded-xl border bg-card p-5">
      {/* Heading */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Needs Attention</h2>

          <p className="text-sm text-muted-foreground">
            Students requiring manual intervention.
          </p>
        </div>

        <Badge
          variant="outline"
          className="border-red-200 bg-red-50 text-red-700"
        >
          {items.length}
        </Badge>
      </div>

      {/* Attention List */}
      {items.length > 0 ? (
        <div className="divide-y">
          {items.map((item) => {
            const config = issueConfig[item.issueType];

            const Icon = config.Icon;

            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                {/* Issue Information */}
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 rounded-full bg-red-50 p-2">
                    <Icon className="size-4 text-red-600" />
                  </div>

                  <div className="min-w-0 space-y-1">
                    <p className="font-medium">{item.studentName}</p>

                    <p className="text-sm text-muted-foreground">
                      {item.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{item.studentId}</span>

                      <span>•</span>

                      <span>{config.label}</span>

                      {item.channel && (
                        <>
                          <span>•</span>
                          <span className="uppercase">{item.channel}</span>
                        </>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground">
                      <Clock className="mr-1 inline size-3" />
                      {formatDate(item.detectedAt)}
                    </p>
                  </div>
                </div>

                {/* Priority */}
                <div className="shrink-0 sm:pt-1">
                  <Badge
                    variant="outline"
                    className={
                      item.priority === "high"
                        ? "border-red-200 bg-red-50 text-red-700"
                        : "border-amber-200 bg-amber-50 text-amber-700"
                    }
                  >
                    {item.priority === "high" ? "High" : "Medium"}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex min-h-32 flex-col items-center justify-center gap-2 text-center">
          <div className="rounded-full bg-emerald-50 p-3">
            <AlertCircle className="size-5 text-emerald-600" />
          </div>

          <p className="font-medium">All caught up!</p>

          <p className="text-sm text-muted-foreground">
            No students currently require attention.
          </p>
        </div>
      )}
    </div>
  );
}
